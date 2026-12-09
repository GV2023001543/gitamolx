import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function respond(body: Record<string, string>, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function listOwnedFiles(bucket: string, prefix: string): Promise<string[]> {
  const paths: string[] = [];
  const pageSize = 100;
  let offset = 0;

  while (true) {
    const { data, error } = await admin.storage.from(bucket).list(prefix, {
      limit: pageSize,
      offset,
      sortBy: { column: "name", order: "asc" },
    });
    if (error) throw error;

    for (const entry of data ?? []) {
      const path = `${prefix}/${entry.name}`;
      if (entry.id === null) {
        paths.push(...(await listOwnedFiles(bucket, path)));
      } else {
        paths.push(path);
      }
    }

    if (!data || data.length < pageSize) break;
    offset += pageSize;
  }

  return paths;
}

const supabaseUrl = Deno.env.get("SUPABASE_URL");
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
if (!supabaseUrl || !serviceRoleKey) {
  throw new Error("Missing required Supabase server environment configuration.");
}

const admin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") {
    return respond({ error: "Method not allowed." }, 405);
  }

  const authorization = request.headers.get("Authorization");
  const accessToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!accessToken) return respond({ error: "Authentication is required." }, 401);

  const { data: userResult, error: userError } = await admin.auth.getUser(accessToken);
  if (userError || !userResult.user) {
    return respond({ error: "Your session is invalid or expired. Sign in again." }, 401);
  }

  const userId = userResult.user.id;

  try {
    const { data: buckets, error: bucketsError } = await admin.storage.listBuckets();
    if (bucketsError) throw bucketsError;

    for (const bucket of ["community-chat-images", "marketplace-listing-images"]) {
      if (!buckets.some((entry) => entry.name === bucket)) continue;
      const paths = await listOwnedFiles(bucket, userId);
      for (let offset = 0; offset < paths.length; offset += 100) {
        const { error } = await admin.storage
          .from(bucket)
          .remove(paths.slice(offset, offset + 100));
        if (error) throw error;
      }
    }

    const { error: favoritesError } = await admin
      .from("marketplace_favorites")
      .delete()
      .eq("user_id", userId);
    if (favoritesError) throw favoritesError;

    const { error: messagesError } = await admin
      .from("community_messages")
      .delete()
      .eq("sender_id", userId);
    if (messagesError) throw messagesError;

    const { error: listingsError } = await admin
      .from("marketplace_listings")
      .delete()
      .eq("owner_id", userId);
    if (listingsError) throw listingsError;

    const { error: cleanupQueueError } = await admin
      .from("marketplace_storage_cleanup_queue")
      .update({
        completed_at: new Date().toISOString(),
        outcome: "deleted",
      })
      .eq("owner_id", userId)
      .is("completed_at", null);
    if (cleanupQueueError) throw cleanupQueueError;

    const { error: deleteUserError } = await admin.auth.admin.deleteUser(userId);
    if (deleteUserError) throw deleteUserError;

    return respond({ message: "Account deleted." }, 200);
  } catch (error) {
    console.error("Account deletion failed before Auth account removal:", error);
    return respond(
      { error: "Could not delete all account data. The account was not removed; please retry." },
      500,
    );
  }
});
