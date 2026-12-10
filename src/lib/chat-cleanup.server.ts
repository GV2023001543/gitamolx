import { supabaseAdmin } from "@/integrations/supabase/client.server";

const CHAT_BUCKET = "community-chat-images";
const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export type ChatCleanupOptions = {
  dryRun?: boolean;
  mode?: ChatResetMode;
};

// Pre-existing missing export: src/server.ts imports this type.
export type ChatResetMode = "all" | "older-than-7d";

export type ChatCleanupResult = {
  dryRun: boolean;
  cutoff: string;
  qualifyingMessages: number;
  qualifyingImages: number;
  deletedMessages: number;
  deletedImages: number;
};

export async function resetPublicChat(
  options: ChatCleanupOptions = {},
): Promise<ChatCleanupResult> {
  const dryRun = options.dryRun === true;
  // "all" clears every message; the default clears only messages older than a week.
  const cutoff =
    options.mode === "all"
      ? new Date().toISOString()
      : new Date(Date.now() - ONE_WEEK_MS).toISOString();

  const { data: rows, error: selectError } = await supabaseAdmin
    .from("community_messages")
    .select("id,image_url")
    .lt("created_at", cutoff);

  if (selectError) {
    throw new Error(`Could not query community_messages: ${selectError.message}`);
  }

  if (!rows?.length) {
    return {
      dryRun,
      cutoff,
      qualifyingMessages: 0,
      qualifyingImages: 0,
      deletedMessages: 0,
      deletedImages: 0,
    };
  }

  const imagePaths = [...new Set(rows.flatMap((row) => (row.image_url ? [row.image_url] : [])))];
  const messageIds = rows.map((row) => row.id);

  if (dryRun) {
    return {
      dryRun: true,
      cutoff,
      qualifyingMessages: messageIds.length,
      qualifyingImages: imagePaths.length,
      deletedMessages: 0,
      deletedImages: 0,
    };
  }

  let deletedImages = 0;

  for (let i = 0; i < imagePaths.length; i += 100) {
    const batch = imagePaths.slice(i, i + 100);
    const { data: removed, error: storageError } = await supabaseAdmin.storage
      .from(CHAT_BUCKET)
      .remove(batch);
    if (storageError) {
      throw new Error(`Could not remove chat images: ${storageError.message}`);
    }
    deletedImages += removed?.length ?? batch.length;
  }

  for (let i = 0; i < messageIds.length; i += 200) {
    const idBatch = messageIds.slice(i, i + 200);
    const { error: deleteError } = await supabaseAdmin
      .from("community_messages")
      .delete()
      .in("id", idBatch);
    if (deleteError) {
      throw new Error(`Could not delete community_messages: ${deleteError.message}`);
    }
  }

  return {
    dryRun: false,
    cutoff,
    qualifyingMessages: messageIds.length,
    qualifyingImages: imagePaths.length,
    deletedMessages: messageIds.length,
    deletedImages,
  };
}
