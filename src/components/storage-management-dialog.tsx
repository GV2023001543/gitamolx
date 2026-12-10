import { useCallback, useEffect, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";

type StorageCategory = {
  bytes: number;
  count: number;
};

type StorageSummary = {
  categories: {
    productImages: StorageCategory;
    chatAttachments: StorageCategory;
    profileAvatars: StorageCategory;
  };
  failedUploadsLast30Days: number;
  pendingCleanupCount: number;
  recentlyDeleted: Array<{ bucket_id: string; object_path: string; completed_at: string }>;
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function StorageManagementDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [summary, setSummary] = useState<StorageSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [resettingChat, setResettingChat] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: requestError } = await supabase.functions.invoke<StorageSummary>(
      "storage-management",
      { body: { action: "summary" } },
    );
    if (requestError) {
      console.error("Could not load storage summary:", requestError);
      setError("Storage information could not be loaded. Check your admin access and try again.");
    } else if (!data) {
      setError("Storage information was not returned. Please try again.");
    } else {
      setSummary(data);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (open) void loadSummary();
  }, [loadSummary, open]);

  const retryCleanup = async () => {
    setRetrying(true);
    const { data, error: requestError } = await supabase.functions.invoke<{
      attempted: number;
      deleted: number;
      retained: number;
      failed: number;
      remaining: number;
    }>("storage-management", { body: { action: "retry-cleanup" } });
    if (requestError || !data) {
      console.error("Could not retry storage cleanup:", requestError);
      toast.error("Could not retry storage cleanup.");
    } else {
      const message =
        `Cleanup processed: ${data.deleted} files removed, ` +
        `${data.retained} still referenced, ${data.remaining} pending.`;
      if (data.failed > 0) toast.error(message);
      else toast.success(message);
      await loadSummary();
    }
    setRetrying(false);
  };

  const resetWeeklyChat = async () => {
    setResettingChat(true);
    const { data, error: requestError } = await supabase.functions.invoke<{
      deletedMessages: number;
      deletedImages: number;
    }>("storage-management", { body: { action: "reset-weekly-chat" } });
    if (requestError || !data) {
      console.error("Could not reset weekly chat:", requestError);
      toast.error("Could not clean up old public chat messages.");
    } else {
      toast.success(
        `Weekly chat cleanup: ${data.deletedMessages} messages and ${data.deletedImages} images removed.`,
      );
      await loadSummary();
    }
    setResettingChat(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Storage management</DialogTitle>
          <DialogDescription>
            Storage usage and cleanup status across OLX Bazaar media buckets.
          </DialogDescription>
        </DialogHeader>
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            Loading storage summary...
          </div>
        ) : error ? (
          <div role="alert" className="space-y-3 py-4 text-sm text-destructive">
            <p>{error}</p>
            <Button type="button" variant="outline" onClick={() => void loadSummary()}>
              Try again
            </Button>
          </div>
        ) : summary ? (
          <div className="space-y-5">
            <dl className="grid gap-3 sm:grid-cols-3">
              {(
                [
                  ["Product images", summary.categories.productImages],
                  ["Chat attachments", summary.categories.chatAttachments],
                  ["Profile images", summary.categories.profileAvatars],
                ] as Array<[string, StorageCategory]>
              ).map(([label, usage]) => {
                return (
                  <div key={label} className="rounded-xl border border-input p-4">
                    <dt className="text-sm font-medium">{label}</dt>
                    <dd className="mt-2 text-xl font-semibold">{usage.count}</dd>
                    <dd className="text-xs text-muted-foreground">{formatBytes(usage.bytes)}</dd>
                  </div>
                );
              })}
            </dl>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-muted/50 p-4">
                <p className="text-sm font-medium">Failed uploads · last 30 days</p>
                <p className="mt-2 text-xl font-semibold">{summary.failedUploadsLast30Days}</p>
              </div>
              <div className="rounded-xl bg-muted/50 p-4">
                <p className="text-sm font-medium">Pending file cleanup</p>
                <p className="mt-2 text-xl font-semibold">{summary.pendingCleanupCount}</p>
              </div>
            </div>
            <section>
              <h3 className="text-sm font-semibold">Recently deleted</h3>
              {summary.recentlyDeleted.length ? (
                <ul className="mt-2 space-y-2 text-sm text-muted-foreground">
                  {summary.recentlyDeleted.map((file, index) => (
                    <li
                      key={`${file.object_path}-${file.completed_at}-${index}`}
                      className="flex justify-between gap-3"
                    >
                      <span className="truncate" title={`${file.bucket_id}/${file.object_path}`}>
                        {file.object_path}
                      </span>
                      <time className="shrink-0">
                        {new Date(file.completed_at).toLocaleString()}
                      </time>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">No recently deleted files.</p>
              )}
            </section>
          </div>
        ) : null}
        <DialogFooter className="flex-wrap gap-2 sm:justify-between">
          <Button
            type="button"
            variant="outline"
            disabled={loading}
            onClick={() => void loadSummary()}
          >
            <RefreshCw className="mr-2 size-4" />
            Refresh
          </Button>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={resettingChat || retrying || loading}
              onClick={() => void resetWeeklyChat()}
            >
              {resettingChat && <Loader2 className="mr-2 size-4 animate-spin" />}
              Clear chat &gt; 7 days
            </Button>
            <Button
              type="button"
              disabled={retrying || resettingChat || loading}
              onClick={() => void retryCleanup()}
            >
              {retrying && <Loader2 className="mr-2 size-4 animate-spin" />}
              Retry file cleanup
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
