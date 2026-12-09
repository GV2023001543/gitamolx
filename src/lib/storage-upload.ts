import { supabase } from "@/integrations/supabase/client";

const STORAGE_URL = import.meta.env["VITE_SUPABASE_URL"];
const SUPABASE_PUBLISHABLE_KEY = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
const MAX_UPLOAD_ATTEMPTS = 3;

type UploadOptions = {
  bucket: string;
  file: File;
  onProgress: (progress: number) => void;
  path: string;
};

function delay(milliseconds: number) {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

function uploadOnce({ bucket, file, onProgress, path }: UploadOptions, accessToken: string) {
  return new Promise<void>((resolve, reject) => {
    if (!STORAGE_URL || !SUPABASE_PUBLISHABLE_KEY) {
      reject(new Error("Supabase upload configuration is unavailable."));
      return;
    }

    const encodedPath = path.split("/").map(encodeURIComponent).join("/");
    const request = new XMLHttpRequest();
    request.open(
      "POST",
      `${STORAGE_URL.replace(/\/+$/, "")}/storage/v1/object/${encodeURIComponent(bucket)}/${encodedPath}`,
    );
    request.setRequestHeader("apikey", SUPABASE_PUBLISHABLE_KEY);
    request.setRequestHeader("Authorization", `Bearer ${accessToken}`);
    request.setRequestHeader("Content-Type", file.type);
    request.setRequestHeader("Cache-Control", "max-age=3600");
    request.setRequestHeader("x-upsert", "true");
    request.timeout = 120_000;

    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    request.onerror = () => reject(new Error("Network error while uploading the image."));
    request.ontimeout = () => reject(new Error("Image upload timed out. Please try again."));
    request.onabort = () => reject(new Error("Image upload was cancelled."));
    request.onload = () => {
      if (request.status >= 200 && request.status < 300) {
        onProgress(100);
        resolve();
        return;
      }

      let message = `Image upload failed (${request.status}).`;
      try {
        const response = JSON.parse(request.responseText) as { message?: string; error?: string };
        message = response.message || response.error || message;
      } catch {
        // Keep the status-based message when the Storage API response is not JSON.
      }
      const error = new Error(message) as Error & { status: number };
      error.status = request.status;
      reject(error);
    };
    request.send(file);
  });
}

export async function uploadStorageFile(options: UploadOptions) {
  let lastError: unknown;

  for (let attempt = 0; attempt < MAX_UPLOAD_ATTEMPTS; attempt += 1) {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    const accessToken = data.session?.access_token;
    if (!accessToken) throw new Error("Sign in again before uploading images.");

    try {
      await uploadOnce(options, accessToken);
      return;
    } catch (error) {
      lastError = error;
      const status =
        typeof error === "object" && error !== null && "status" in error ? Number(error.status) : 0;
      const retryable = status === 0 || status >= 500;
      if (!retryable || attempt === MAX_UPLOAD_ATTEMPTS - 1) break;
      await delay(400 * (attempt + 1));
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Image upload failed.");
}

export async function removeOwnedStorageFiles(bucket: string, paths: string[], ownerId: string) {
  if (!paths.length) return;

  const ownedPaths = [...new Set(paths)];
  if (ownedPaths.some((path) => !path.startsWith(`${ownerId}/`))) {
    throw new Error("Refusing to remove a storage file not owned by this user.");
  }

  let cleanupError: unknown;
  for (let attempt = 0; attempt < MAX_UPLOAD_ATTEMPTS; attempt += 1) {
    const { error } = await supabase.storage.from(bucket).remove(ownedPaths);
    if (!error) return;
    cleanupError = error;
    if (attempt < MAX_UPLOAD_ATTEMPTS - 1) await delay(300 * (attempt + 1));
  }

  let queueFailed = false;
  for (const path of ownedPaths) {
    const { error } = await supabase.rpc("queue_owned_storage_cleanup", {
      p_bucket_id: bucket,
      p_object_path: path,
    });
    if (error) {
      queueFailed = true;
      console.error("Could not queue an owned storage file for cleanup:", error);
    }
  }

  const { data, error } = await supabase.functions.invoke("storage-management", {
    body: { action: "cleanup-own" },
  });
  if (error || queueFailed) {
    console.error("Could not retry owned storage cleanup:", error, cleanupError);
    throw error ?? new Error("Could not queue every uploaded image for cleanup.");
  }
  if (data?.failed || data?.remaining) {
    console.error("Owned storage cleanup remains queued for retry:", cleanupError);
    throw new Error("Some uploaded images are still queued for cleanup.");
  }
}
