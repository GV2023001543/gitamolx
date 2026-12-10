import "./lib/error-capture";

import { authenticateCronRequest } from "./integrations/supabase/cron-auth";
import { resetPublicChat, type ChatResetMode } from "./lib/chat-cleanup.server";
import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { MARKETPLACE_CATEGORIES, SITE_URL } from "./lib/seo";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

async function buildSitemapXml(): Promise<string> {
  const staticUrls: Array<{ loc: string; changefreq: string; priority: string; lastmod?: string }> =
    [
      { loc: `${SITE_URL}/`, changefreq: "daily", priority: "1.0" },
      { loc: `${SITE_URL}/about`, changefreq: "weekly", priority: "0.8" },
      { loc: `${SITE_URL}/privacy-policy`, changefreq: "monthly", priority: "0.5" },
      { loc: `${SITE_URL}/terms`, changefreq: "monthly", priority: "0.5" },
      { loc: `${SITE_URL}/contact`, changefreq: "monthly", priority: "0.5" },
      { loc: `${SITE_URL}/dashboard`, changefreq: "daily", priority: "0.9" },
      ...MARKETPLACE_CATEGORIES.map((category) => ({
        loc: `${SITE_URL}/category/${category.slug}`,
        changefreq: "daily",
        priority: "0.8",
      })),
    ];

  const dynamicUrls: Array<{
    loc: string;
    changefreq: string;
    priority: string;
    lastmod?: string;
  }> = [];

  try {
    const supabaseUrl = process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"];
    const serviceRoleKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
    if (supabaseUrl && serviceRoleKey) {
      const { supabaseAdmin } = await import("./integrations/supabase/client.server");
      const { data: listings } = await supabaseAdmin
        .from("marketplace_listings")
        .select("id,created_at")
        .order("created_at", { ascending: false })
        .limit(500);

      for (const listing of listings ?? []) {
        const lastmodDate = listing.created_at
          ? new Date(listing.created_at).toISOString().split("T")[0]
          : undefined;
        dynamicUrls.push({
          loc: `${SITE_URL}/listings/${listing.id}`,
          changefreq: "weekly",
          priority: "0.7",
          ...(lastmodDate ? { lastmod: lastmodDate } : {}),
        });
      }
    }
  } catch (error) {
    console.warn("Could not load dynamic listings for sitemap.xml:", error);
  }

  const entries = [...staticUrls, ...dynamicUrls]
    .map((entry) => {
      const lastmodTag = entry.lastmod ? `<lastmod>${escapeXml(entry.lastmod)}</lastmod>` : "";
      return `  <url><loc>${escapeXml(entry.loc)}</loc>${lastmodTag}<changefreq>${entry.changefreq}</changefreq><priority>${entry.priority}</priority></url>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

// Hosting compresses every response at the edge. Never compress a body (gzip, brotli,
// CompressionStream) or set content-encoding here or in a server route: the body gets encoded
// twice and renders garbled.
export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const url = new URL(request.url);

      if (url.hostname === "www.olxbazaar.store") {
        return Response.redirect(`${SITE_URL}${url.pathname}${url.search}`, 301);
      }

      if (url.pathname === "/api/cron/reset-public-chat") {
        if (request.method !== "POST") {
          return new Response("Method not allowed", { status: 405 });
        }
        const authError = await authenticateCronRequest(request);
        if (authError) return authError;

        const modeParam = url.searchParams.get("mode");
        const mode: ChatResetMode = modeParam === "all" ? "all" : "older-than-7d";
        const result = await resetPublicChat({ mode });
        return new Response(JSON.stringify(result), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }

      if (url.pathname === "/sitemap.xml") {
        const xml = await buildSitemapXml();
        return new Response(xml, {
          status: 200,
          headers: {
            "content-type": "application/xml; charset=utf-8",
            "cache-control": "public, max-age=3600",
          },
        });
      }

      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
