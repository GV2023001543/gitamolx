import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const BUCKETS = {
  productImages: "marketplace-listing-images",
  chatAttachments: "community-chat-images",
  profileAvatars: "profile-avatars",
} as const;

type CleanupRow = {
  attempts: number;
  bucket_id: string;
  id: string;
  object_path: string;
};

function isRequestBody(value: unknown): value is { action?: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    (!("action" in value) || typeof value.action === "string")
  );
}

function respond(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function listBucketFiles(bucket: string, prefix = "") {
  let count = 0;
  let bytes = 0;
  let offset = 0;
  const pageSize = 1000;

  while (true) {
    const { data, error } = await admin.storage.from(bucket).list(prefix, {
      limit: pageSize,
      offset,
      sortBy: { column: "name", order: "asc" },
    });
    if (error) throw error;

    for (const entry of data ?? []) {
      const path = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.id === null) {
        const nested = await listBucketFiles(bucket, path);
        count += nested.count;
        bytes += nested.bytes;
      } else {
        count += 1;
        const size = Number(entry.metadata?.["size"]);
        if (Number.isFinite(size) && size >= 0) bytes += size;
      }
    }

    if (!data || data.length < pageSize) break;
    offset += pageSize;
  }

  return { count, bytes };
}

async function processCleanup(ownerId?: string) {
  let query = admin
    .from("marketplace_storage_cleanup_queue")
    .select("id,bucket_id,object_path,attempts")
    .is("completed_at", null)
    .order("created_at", { ascending: true })
    .limit(100);
  if (ownerId) query = query.eq("owner_id", ownerId);

  const { data, error } = await query;
  if (error) throw error;

  const rows = (data ?? []) as CleanupRow[];
  let deleted = 0;
  let retained = 0;
  let failed = 0;

  for (const bucketId of [...new Set(rows.map((row) => row.bucket_id))]) {
    const bucketRows = rows.filter((row) => row.bucket_id === bucketId);
    let rowsToDelete = bucketRows;
    const retainedPaths = new Set<string>();

    if (bucketId === BUCKETS.productImages) {
      const publicStorageBase = supabaseUrl.replace(/\/+$/, "");
      const objectPaths = bucketRows.map((row) => row.object_path);
      const publicUrls = objectPaths.map(
        (path) => `${publicStorageBase}/storage/v1/object/public/${BUCKETS.productImages}/${path}`,
      );
      const [originalReferences, thumbnailReferences, legacyReferences] = await Promise.all([
        admin
          .from("marketplace_listing_images")
          .select("storage_path")
          .in("storage_path", objectPaths),
        admin
          .from("marketplace_listing_images")
          .select("thumbnail_path")
          .in("thumbnail_path", objectPaths),
        admin.from("marketplace_listings").select("image_url").in("image_url", publicUrls),
      ]);
      if (originalReferences.error) throw originalReferences.error;
      if (thumbnailReferences.error) throw thumbnailReferences.error;
      if (legacyReferences.error) throw legacyReferences.error;

      for (const reference of originalReferences.data ?? []) {
        retainedPaths.add(reference.storage_path);
      }
      for (const reference of thumbnailReferences.data ?? []) {
        retainedPaths.add(reference.thumbnail_path);
      }
      for (const reference of legacyReferences.data ?? []) {
        const path = objectPaths.find(
          (candidate) =>
            `${publicStorageBase}/storage/v1/object/public/${BUCKETS.productImages}/${candidate}` ===
            reference.image_url,
        );
        if (path) retainedPaths.add(path);
      }

      rowsToDelete = bucketRows.filter((row) => !retainedPaths.has(row.object_path));
    } else if (bucketId === BUCKETS.chatAttachments) {
      const objectPaths = bucketRows.map((row) => row.object_path);
      const { data: messageReferences, error: referenceError } = await admin
        .from("community_messages")
        .select("image_url")
        .in("image_url", objectPaths);
      if (referenceError) throw referenceError;
      for (const reference of messageReferences ?? []) {
        if (reference.image_url) retainedPaths.add(reference.image_url);
      }
      rowsToDelete = bucketRows.filter((row) => !retainedPaths.has(row.object_path));
    }

    const { error: removeError } = rowsToDelete.length
      ? await admin.storage.from(bucketId).remove(rowsToDelete.map((row) => row.object_path))
      : { error: null };
    const completedAt = removeError ? null : new Date().toISOString();

    for (const row of bucketRows) {
      const isRetained = retainedPaths.has(row.object_path);
      const { error: updateError } = await admin
        .from("marketplace_storage_cleanup_queue")
        .update({
          attempts: row.attempts + 1,
          completed_at: completedAt,
          last_error: removeError?.message ?? null,
          outcome: isRetained ? "retained" : removeError ? "pending" : "deleted",
        })
        .eq("id", row.id);
      if (updateError) {
        console.error("Could not update storage cleanup queue status:", updateError);
        failed += 1;
      } else if (isRetained) {
        retained += 1;
      } else if (removeError) {
        failed += 1;
      } else {
        deleted += 1;
      }
    }
  }

  let pendingQuery = admin
    .from("marketplace_storage_cleanup_queue")
    .select("id", { count: "exact", head: true })
    .is("completed_at", null);
  if (ownerId) pendingQuery = pendingQuery.eq("owner_id", ownerId);
  const { count: remaining, error: pendingError } = await pendingQuery;
  if (pendingError) throw pendingError;

  return { attempted: rows.length, deleted, retained, failed, remaining: remaining ?? 0 };
}

async function getStorageSummary() {
  const { data: buckets, error: bucketsError } = await admin.storage.listBuckets();
  if (bucketsError) throw bucketsError;
  const existingBuckets = new Set((buckets ?? []).map((bucket) => bucket.name));
  const failureStartDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  let failedUploads = 0;
  let failureOffset = 0;
  const failurePageSize = 1000;

  const [products, chat, avatars, pendingResult, deletedResult] = await Promise.all([
    existingBuckets.has(BUCKETS.productImages)
      ? listBucketFiles(BUCKETS.productImages)
      : Promise.resolve({ count: 0, bytes: 0 }),
    existingBuckets.has(BUCKETS.chatAttachments)
      ? listBucketFiles(BUCKETS.chatAttachments)
      : Promise.resolve({ count: 0, bytes: 0 }),
    existingBuckets.has(BUCKETS.profileAvatars)
      ? listBucketFiles(BUCKETS.profileAvatars)
      : Promise.resolve({ count: 0, bytes: 0 }),
    admin
      .from("marketplace_storage_cleanup_queue")
      .select("id", { count: "exact", head: true })
      .is("completed_at", null),
    admin
      .from("marketplace_storage_cleanup_queue")
      .select("bucket_id,object_path,completed_at")
      .eq("outcome", "deleted")
      .not("completed_at", "is", null)
      .order("completed_at", { ascending: false })
      .limit(10),
  ]);

  if (pendingResult.error) throw pendingResult.error;
  if (deletedResult.error) throw deletedResult.error;

  while (true) {
    const { data, error } = await admin
      .from("storage_upload_failures")
      .select("failure_count")
      .gte("failure_day", failureStartDate)
      .order("failure_day", { ascending: true })
      .order("user_id", { ascending: true })
      .order("bucket_id", { ascending: true })
      .range(failureOffset, failureOffset + failurePageSize - 1);
    if (error) throw error;

    failedUploads += (data ?? []).reduce((total, row) => total + Number(row.failure_count), 0);
    if (!data || data.length < failurePageSize) break;
    failureOffset += failurePageSize;
  }

  return {
    categories: {
      productImages: products,
      chatAttachments: chat,
      profileAvatars: avatars,
    },
    failedUploadsLast30Days: failedUploads,
    pendingCleanupCount: pendingResult.count ?? 0,
    recentlyDeleted: deletedResult.data ?? [],
  };
}

async function resetWeeklyChat() {
  const cutoffIso = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const { data: rows, error: selectError } = await admin
    .from("community_messages")
    .select("id,image_url")
    .lt("created_at", cutoffIso);
  if (selectError) throw selectError;
  if (!rows?.length) return { deletedMessages: 0, deletedImages: 0 };

  const imagePaths = [...new Set(rows.flatMap((row) => (row.image_url ? [row.image_url] : [])))];
  let deletedImages = 0;

  for (let i = 0; i < imagePaths.length; i += 100) {
    const batch = imagePaths.slice(i, i + 100);
    const { data: removed, error: storageError } = await admin.storage
      .from(BUCKETS.chatAttachments)
      .remove(batch);
    if (storageError) throw storageError;
    deletedImages += removed?.length ?? batch.length;
  }

  const messageIds = rows.map((row) => row.id);
  for (let i = 0; i < messageIds.length; i += 200) {
    const idBatch = messageIds.slice(i, i + 200);
    const { error: deleteError } = await admin.from("community_messages").delete().in("id", idBatch);
    if (deleteError) throw deleteError;
  }

  return { deletedMessages: messageIds.length, deletedImages };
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
  if (request.method !== "POST") return respond({ error: "Method not allowed." }, 405);

  const accessToken = request.headers.get("Authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!accessToken) return respond({ error: "Authentication is required." }, 401);

  const { data: userResult, error: userError } = await admin.auth.getUser(accessToken);
  const user = userResult.user;
  if (userError || !user) return respond({ error: "Your session is invalid or expired." }, 401);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return respond({ error: "A valid JSON request is required." }, 400);
  }
  if (!isRequestBody(body)) return respond({ error: "A valid action is required." }, 400);

  const isAdmin = user.app_metadata?.["role"] === "admin";
  if (body.action === "cleanup-own") {
    try {
      return respond(await processCleanup(user.id), 200);
    } catch (error) {
      console.error("Owned storage cleanup failed:", error);
      return respond(
        { error: "Could not finish image cleanup. It remains queued for retry." },
        500,
      );
    }
  }

  if (!isAdmin) return respond({ error: "Administrator access is required." }, 403);

  try {
    if (body.action === "summary") return respond(await getStorageSummary(), 200);
    if (body.action === "retry-cleanup") return respond(await processCleanup(), 200);
    if (body.action === "reset-weekly-chat") return respond(await resetWeeklyChat(), 200);
    return respond({ error: "Unsupported storage management action." }, 400);
  } catch (error) {
    console.error("Storage management request failed:", error);
    return respond({ error: "Could not load or update storage information." }, 500);
  }
});
