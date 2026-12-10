import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import type { RealtimeChannel, User } from "@supabase/supabase-js";
import {
  Camera,
  ImagePlus,
  Info,
  Loader2,
  MessageCircle,
  MessagesSquare,
  Paperclip,
  Send,
  ShieldCheck,
  Smile,
  UsersRound,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { optimizeChatImage } from "@/lib/image-optimization";
import { removeOwnedStorageFiles, uploadStorageFile } from "@/lib/storage-upload";

type MessageRow = Tables<"community_messages">;
type Profile = Tables<"profiles">;
type ChatMessage = MessageRow & {
  profile: Pick<Profile, "id" | "display_name" | "avatar_url" | "updated_at"> | null;
  image_signed_url: string | null;
};
type PresenceMember = {
  user_id: string;
  display_name: string;
  avatar_url: string | null;
};

type ChatRoomProps = {
  user: User | null;
  onSignIn: () => void;
};

const PAGE_SIZE = 30;
const MAX_MESSAGE_LENGTH = 1000;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const IMAGE_BUCKET = "community-chat-images";
const EMOJIS = ["😀", "😂", "🥰", "😍", "👍", "❤️", "🎉", "🙏", "🔥", "😅", "✨", "👋"];

function metadataString(user: User, key: string) {
  const value = user.user_metadata[key];
  return typeof value === "string" ? value.trim() : "";
}

function displayNameFor(user: User) {
  const candidate =
    metadataString(user, "full_name") ||
    metadataString(user, "name") ||
    user.email?.split("@")[0] ||
    "Campus member";
  return Array.from(candidate).slice(0, 80).join("") || "Campus member";
}

function avatarUrlFor(user: User) {
  return metadataString(user, "avatar_url") || metadataString(user, "picture") || null;
}

function messageTime(timestamp: string) {
  return new Date(timestamp).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function initials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join("")
      .toUpperCase() || "O"
  );
}

function chatErrorMessage(code?: string) {
  switch (code) {
    case "PGRST205":
    case "42P01":
      return "The community chat database isn't set up yet. Apply the latest chat migration in Supabase.";
    case "PGRST204":
      return "The chat database schema is out of date. Refresh the Supabase API schema and try again.";
    case "42501":
      return "Supabase denied this chat action. Check the authenticated chat permissions and policies.";
    case "23514":
      return "The message or profile details don't meet the chat's length or image requirements.";
    case "23503":
      return "Your sign-in session couldn't be verified. Sign out and sign back in.";
    default:
      return "Couldn't complete that chat action. Check your connection and try again.";
  }
}

async function hydrateMessages(rows: MessageRow[]): Promise<ChatMessage[]> {
  if (!rows.length) return [];

  const senderIds = [...new Set(rows.map((message) => message.sender_id))];
  const imagePaths = [
    ...new Set(rows.flatMap((message) => (message.image_url ? [message.image_url] : []))),
  ];
  const [profilesResult, imagesResult] = await Promise.all([
    supabase.from("profiles").select("id,display_name,avatar_url,updated_at").in("id", senderIds),
    imagePaths.length
      ? supabase.storage.from(IMAGE_BUCKET).createSignedUrls(imagePaths, 60 * 60)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (profilesResult.error)
    console.error("Could not load chat sender profiles:", profilesResult.error);
  if (imagesResult.error) console.error("Could not create chat image links:", imagesResult.error);

  const profilesById = new Map((profilesResult.data ?? []).map((profile) => [profile.id, profile]));
  const imageUrlsByPath = new Map(
    (imagesResult.data ?? [])
      .filter((image): image is typeof image & { path: string; signedUrl: string } =>
        Boolean(image.path && image.signedUrl),
      )
      .map((image) => [image.path, image.signedUrl]),
  );

  return rows.map((message) => ({
    ...message,
    profile: profilesById.get(message.sender_id) ?? null,
    image_signed_url: message.image_url ? (imageUrlsByPath.get(message.image_url) ?? null) : null,
  }));
}

function presenceMembers(channel: RealtimeChannel): PresenceMember[] {
  const allMembers = Object.values(channel.presenceState<PresenceMember>()).flat();
  const uniqueMembers = new Map<string, PresenceMember>();
  for (const member of allMembers) {
    if (member.user_id && !uniqueMembers.has(member.user_id)) {
      uniqueMembers.set(member.user_id, member);
    }
  }
  return [...uniqueMembers.values()].sort((left, right) =>
    left.display_name.localeCompare(right.display_name),
  );
}

export function ChatRoom({ user, onSignIn }: ChatRoomProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [onlineMembers, setOnlineMembers] = useState<PresenceMember[]>([]);
  const [draft, setDraft] = useState("");
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [sending, setSending] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);
  const [showAllMembers, setShowAllMembers] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const shouldScrollToBottom = useRef(true);

  useEffect(() => {
    if (!selectedImage) {
      setImagePreview(null);
      return;
    }
    const previewUrl = URL.createObjectURL(selectedImage);
    setImagePreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [selectedImage]);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      setMessages([]);
      setOnlineMembers([]);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);
    setOnlineMembers([]);

    const channel = supabase
      .channel("marketplace-global-chat", {
        config: { presence: { key: user.id } },
      })
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "community_messages" },
        (payload) => {
          const incoming = payload.new as MessageRow;
          if (!incoming.id) return;
          void hydrateMessages([incoming])
            .then(([message]) => {
              if (!active || !message) return;
              setMessages((current) => {
                const existingIndex = current.findIndex((entry) => entry.id === message.id);
                if (existingIndex >= 0) {
                  const updated = [...current];
                  updated[existingIndex] = message;
                  return updated;
                }
                return [...current, message].sort(
                  (left, right) =>
                    new Date(left.created_at).getTime() - new Date(right.created_at).getTime(),
                );
              });
            })
            .catch((messageError: unknown) => {
              console.error("Could not hydrate new community chat message:", messageError);
              if (active) setError(chatErrorMessage());
            });
        },
      )
      .on("presence", { event: "sync" }, () => {
        if (active) setOnlineMembers(presenceMembers(channel));
      })
      .on("presence", { event: "join" }, () => {
        if (active) setOnlineMembers(presenceMembers(channel));
      })
      .on("presence", { event: "leave" }, () => {
        if (active) setOnlineMembers(presenceMembers(channel));
      })
      .subscribe(async (status) => {
        if (!active) return;
        if (status === "SUBSCRIBED") {
          try {
            const profile = {
              id: user.id,
              display_name: displayNameFor(user),
              avatar_url: avatarUrlFor(user),
            };
            const { error: profileError } = await supabase
              .from("profiles")
              .upsert(profile, { onConflict: "id" });
            if (profileError) console.error("Could not sync own chat profile:", profileError);
            const presenceStatus = await channel.track({
              user_id: user.id,
              display_name: profile.display_name,
              avatar_url: profile.avatar_url,
            });
            if (presenceStatus !== "ok") {
              console.error("Could not publish community chat presence:", presenceStatus);
              setError("Your online status couldn't be shared. Messages are still available.");
            }
            if (active) setOnlineMembers(presenceMembers(channel));
          } catch (presenceError) {
            console.error("Could not publish community chat presence:", presenceError);
            if (active) {
              setError("Your online status couldn't be shared. Messages are still available.");
            }
          }
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("Community chat realtime subscription failed:", status);
          setError("Live chat updates are unavailable. Reload the page to reconnect.");
        }
      });

    void (async () => {
      try {
        const { data, error: loadError } = await supabase
          .from("community_messages")
          .select("*")
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .limit(PAGE_SIZE);

        if (!active) return;
        if (loadError) {
          console.error("Could not load community chat:", loadError);
          setError(chatErrorMessage(loadError.code));
          setMessages([]);
          return;
        }

        const hydrated = await hydrateMessages(data ?? []);
        if (!active) return;
        setMessages((current) => {
          const messagesById = new Map(hydrated.map((message) => [message.id, message]));
          for (const message of current) {
            if (!messagesById.has(message.id)) messagesById.set(message.id, message);
          }
          return [...messagesById.values()].sort(
            (left, right) =>
              new Date(left.created_at).getTime() - new Date(right.created_at).getTime(),
          );
        });
        setHasMore(data.length === PAGE_SIZE);
        shouldScrollToBottom.current = true;
      } catch (loadError) {
        console.error("Could not load community chat:", loadError);
        if (active) {
          setError(chatErrorMessage());
          setMessages([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [user]);

  useEffect(() => {
    if (shouldScrollToBottom.current) {
      messagesRef.current?.scrollTo({ top: messagesRef.current.scrollHeight });
      shouldScrollToBottom.current = false;
    }
  }, [messages]);

  const loadOlderMessages = async () => {
    const oldest = messages[0];
    if (!oldest || loadingOlder) return;

    setLoadingOlder(true);
    const container = messagesRef.current;
    const previousHeight = container?.scrollHeight ?? 0;
    const previousTop = container?.scrollTop ?? 0;
    try {
      const { data, error: loadError } = await supabase
        .from("community_messages")
        .select("*")
        .or(
          `created_at.lt.${oldest.created_at},and(created_at.eq.${oldest.created_at},id.lt.${oldest.id})`,
        )
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(PAGE_SIZE);

      if (loadError) {
        console.error("Could not load earlier community messages:", loadError);
        setError(chatErrorMessage(loadError.code));
      } else {
        const older = await hydrateMessages(data ?? []);
        setMessages((current) => {
          const existingIds = new Set(current.map((message) => message.id));
          return [...older.filter((message) => !existingIds.has(message.id)), ...current].sort(
            (left, right) =>
              new Date(left.created_at).getTime() - new Date(right.created_at).getTime(),
          );
        });
        setHasMore(data.length === PAGE_SIZE);
        requestAnimationFrame(() => {
          if (container) {
            container.scrollTop = previousTop + container.scrollHeight - previousHeight;
          }
        });
      }
    } catch (loadError) {
      console.error("Could not load earlier community messages:", loadError);
      setError(chatErrorMessage());
    } finally {
      setLoadingOlder(false);
    }
  };

  const sendMessage = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    const content = draft.trim();
    if (!user || (!content && !selectedImage) || sending) return;
    if (Array.from(content).length > MAX_MESSAGE_LENGTH) {
      toast.error(`Messages must be ${MAX_MESSAGE_LENGTH} characters or fewer.`);
      return;
    }

    setSending(true);
    setError(null);
    let uploadedPath: string | null = null;
    try {
      if (selectedImage) {
        const optimizedImage = await optimizeChatImage(selectedImage);
        uploadedPath = `${user.id}/${crypto.randomUUID()}.webp`;
        setUploadProgress(0);
        try {
          await uploadStorageFile({
            bucket: IMAGE_BUCKET,
            file: optimizedImage,
            path: uploadedPath,
            onProgress: setUploadProgress,
          });
        } catch (uploadError) {
          console.error("Could not upload community chat image:", uploadError);
          const { error: recordError } = await supabase.rpc("record_storage_upload_failure", {
            p_bucket_id: IMAGE_BUCKET,
          });
          if (recordError) console.error("Could not record chat upload failure:", recordError);
          const message =
            "Couldn't upload that image. Check the file type, size, and your connection.";
          setError(message);
          toast.error(message);
          return;
        }
      }

      const { data, error: sendError } = await supabase
        .from("community_messages")
        .insert({
          sender_id: user.id,
          display_name: displayNameFor(user),
          message: content,
          image_url: uploadedPath,
        })
        .select("*")
        .single();

      if (sendError) {
        console.error("Could not send community chat message:", sendError);
        const friendlyMessage = chatErrorMessage(sendError.code);
        setError(friendlyMessage);
        toast.error(friendlyMessage);
        if (uploadedPath) {
          try {
            await removeOwnedStorageFiles(IMAGE_BUCKET, [uploadedPath], user.id);
          } catch (cleanupError) {
            console.error("Could not queue unused chat image for cleanup:", cleanupError);
          }
        }
        return;
      }

      const [message] = await hydrateMessages([data]);
      if (!message) throw new Error("The inserted chat message could not be loaded.");
      setDraft("");
      setSelectedImage(null);
      if (imageInputRef.current) imageInputRef.current.value = "";
      setEmojiPickerOpen(false);
      shouldScrollToBottom.current = true;
      setMessages((current) =>
        current.some((entry) => entry.id === message.id)
          ? current.map((entry) => (entry.id === message.id ? message : entry))
          : [...current, message].sort(
              (left, right) =>
                new Date(left.created_at).getTime() - new Date(right.created_at).getTime(),
            ),
      );
    } catch (sendError) {
      console.error("Could not send community chat message:", sendError);
      const friendlyMessage = chatErrorMessage();
      setError(friendlyMessage);
      toast.error(friendlyMessage);
      if (uploadedPath) {
        try {
          await removeOwnedStorageFiles(IMAGE_BUCKET, [uploadedPath], user.id);
        } catch (cleanupError) {
          console.error("Could not queue unused chat image for cleanup:", cleanupError);
        }
      }
    } finally {
      setSending(false);
      setUploadProgress(null);
    }
  };

  const handleComposerKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void sendMessage();
    }
  };

  const insertEmoji = (emoji: string) => {
    const input = inputRef.current;
    const start = input?.selectionStart ?? draft.length;
    const end = input?.selectionEnd ?? draft.length;
    const nextDraft = `${draft.slice(0, start)}${emoji}${draft.slice(end)}`;
    setDraft(nextDraft);
    requestAnimationFrame(() => {
      input?.focus();
      input?.setSelectionRange(start + emoji.length, start + emoji.length);
    });
  };

  const selectImage = (file?: File) => {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      toast.error("Images must be 5 MB or smaller.");
      return;
    }
    setSelectedImage(file);
  };

  if (!user) {
    return (
      <section className="flex flex-1 items-center justify-center bg-[#f7f6fb] px-5 py-12">
        <div className="w-full max-w-lg rounded-3xl border border-slate-200/80 bg-white p-8 text-center shadow-xl shadow-violet-950/5 sm:p-10">
          <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
            <MessagesSquare className="size-8" />
          </div>
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.18em] text-violet-700">
            OLX Bazaar · Community
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
            The community conversation starts here.
          </h1>
          <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-slate-500">
            Sign in to join the shared room, catch up on updates, and say hello.
          </p>
          <Button
            className="mt-7 h-11 rounded-xl bg-violet-700 px-6 text-white hover:bg-violet-800"
            onClick={onSignIn}
          >
            Sign in to chat
          </Button>
        </div>
      </section>
    );
  }

  const displayedMembers = showAllMembers ? onlineMembers : onlineMembers.slice(0, 6);

  return (
    <section className="flex min-h-0 flex-1 bg-[#f7f6fb] px-3 py-4 sm:px-5 sm:py-6 lg:px-8">
      <div className="mx-auto grid min-h-[72vh] w-full max-w-7xl grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_290px]">
        <main className="relative flex min-h-[72vh] min-w-0 flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm shadow-slate-900/5">
          <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-7 sm:py-5">
            <div className="flex min-w-0 items-center gap-3 sm:gap-4">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-violet-700 text-white shadow-sm sm:size-12">
                <MessageCircle className="size-5 sm:size-6" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-violet-700 sm:text-[11px]">
                    OLX Bazaar community
                  </p>
                  <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[9px] font-semibold tracking-wide text-violet-700">
                    ONE PUBLIC ROOM
                  </span>
                </div>
                <h1 className="mt-1 truncate text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                  Community Chat
                </h1>
                <p className="mt-1 hidden text-sm text-slate-500 sm:block">
                  A public room for all OLX Bazaar users · Buy, Sell, Discuss, Help · Resets every 7
                  days
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <div className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-800 sm:px-3">
                <span className="size-2 rounded-full bg-emerald-500" />
                <span>{onlineMembers.length} online</span>
              </div>
              <button
                type="button"
                aria-label="Community information"
                aria-expanded={infoOpen}
                onClick={() => setInfoOpen((open) => !open)}
                className="flex size-9 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
              >
                <Info className="size-5" />
              </button>
            </div>
          </header>

          {infoOpen && (
            <>
              <button
                type="button"
                aria-label="Close community information"
                className="fixed inset-0 z-20 cursor-default bg-slate-950/20"
                onClick={() => setInfoOpen(false)}
              />
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="community-info-title"
                className="absolute right-4 top-20 z-30 w-[min(20rem,calc(100%-2rem))] rounded-2xl border border-slate-200 bg-white p-5 shadow-xl"
              >
                <div className="flex items-center justify-between gap-3">
                  <h2 id="community-info-title" className="font-semibold text-slate-900">
                    Community guidelines
                  </h2>
                  <button
                    type="button"
                    aria-label="Close"
                    onClick={() => setInfoOpen(false)}
                    className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
                  >
                    <X className="size-4" />
                  </button>
                </div>
                <p className="mt-3 text-sm leading-6 text-slate-600">
                  Keep the room helpful and respectful. Share marketplace questions, deals, and
                  updates that are useful to the OLX Bazaar community.
                </p>
              </div>
            </>
          )}

          <div className="border-b border-violet-100 bg-violet-50/80 px-4 py-3 sm:px-7">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 rounded-full bg-white px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-violet-700 shadow-sm">
                Pinned
              </span>
              <p className="text-xs leading-5 text-violet-950 sm:text-sm">
                Post only relevant marketplace queries, deals, and updates. Be respectful to
                everyone.
              </p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 border-b border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-800 sm:px-7"
            >
              <span>{error}</span>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="shrink-0 font-semibold underline underline-offset-2"
              >
                Reload
              </button>
            </div>
          )}

          <div
            ref={messagesRef}
            onScroll={(event) => {
              const element = event.currentTarget;
              shouldScrollToBottom.current =
                element.scrollHeight - element.scrollTop - element.clientHeight < 100;
            }}
            aria-live="polite"
            aria-label="Community chat messages"
            className="min-h-0 flex-1 overflow-y-auto bg-white px-4 py-5 sm:px-7 sm:py-6"
          >
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
              {hasMore && (
                <div className="text-center">
                  <Button
                    type="button"
                    variant="ghost"
                    className="rounded-full text-xs text-slate-500 hover:text-violet-700"
                    disabled={loadingOlder}
                    onClick={() => void loadOlderMessages()}
                  >
                    {loadingOlder ? (
                      <>
                        <Loader2 className="mr-2 size-4 animate-spin" />
                        Loading older messages
                      </>
                    ) : (
                      "Load older messages"
                    )}
                  </Button>
                </div>
              )}
              {loading ? (
                <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
                  <Loader2 className="size-4 animate-spin text-violet-700" />
                  Loading community messages...
                </div>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center px-5 py-14 text-center">
                  <div className="flex size-16 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
                    <MessagesSquare className="size-7" />
                  </div>
                  <p className="mt-5 text-xs font-semibold uppercase tracking-[0.16em] text-violet-700">
                    One room for everyone
                  </p>
                  <h2 className="mt-2 text-xl font-semibold tracking-tight text-slate-900">
                    Start with a hello.
                  </h2>
                  <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                    No messages yet. Send the first note or share an image with the community.
                  </p>
                </div>
              ) : (
                messages.map((message) => {
                  const isOwnMessage = message.sender_id === user.id;
                  const senderName = message.profile?.display_name || message.display_name;
                  const senderAvatar =
                    message.profile?.avatar_url ||
                    (isOwnMessage ? avatarUrlFor(user) : null) ||
                    undefined;
                  return (
                    <article
                      key={message.id}
                      className={`flex items-end gap-2.5 sm:gap-3 ${
                        isOwnMessage ? "justify-end" : "justify-start"
                      }`}
                    >
                      {!isOwnMessage && (
                        <Avatar className="mb-1 size-9 shrink-0 border border-slate-100">
                          <AvatarImage src={senderAvatar} alt="" />
                          <AvatarFallback className="bg-violet-100 text-xs font-semibold text-violet-800">
                            {initials(senderName)}
                          </AvatarFallback>
                        </Avatar>
                      )}
                      <div
                        className={`flex max-w-[88%] flex-col gap-1.5 sm:max-w-[76%] ${
                          isOwnMessage ? "items-end" : "items-start"
                        }`}
                      >
                        <div
                          className={`flex flex-wrap items-baseline gap-x-2 px-1 text-xs ${
                            isOwnMessage ? "justify-end" : "justify-start"
                          }`}
                        >
                          <span className="font-semibold text-slate-800">
                            {isOwnMessage ? "You" : senderName}
                          </span>
                          <time dateTime={message.created_at} className="text-slate-400">
                            {messageTime(message.created_at)}
                          </time>
                        </div>
                        <div
                          className={`min-w-20 rounded-2xl px-3.5 py-3 shadow-sm sm:px-4 ${
                            isOwnMessage
                              ? "rounded-br-md bg-violet-700 text-white"
                              : "rounded-bl-md border border-slate-100 bg-slate-50 text-slate-800"
                          }`}
                        >
                          {message.message && (
                            <p className="whitespace-pre-wrap break-words text-sm leading-6">
                              {message.message}
                            </p>
                          )}
                          {message.image_url &&
                            (message.image_signed_url ? (
                              <a
                                href={message.image_signed_url}
                                target="_blank"
                                rel="noreferrer"
                                className={message.message ? "mt-2 block" : "block"}
                                aria-label={`Open image shared by ${senderName}`}
                              >
                                <img
                                  src={message.image_signed_url}
                                  alt={`Shared by ${senderName}`}
                                  loading="lazy"
                                  className="max-h-80 max-w-full rounded-xl object-contain"
                                />
                              </a>
                            ) : (
                              <p className="text-xs opacity-80">Image unavailable</p>
                            ))}
                        </div>
                      </div>
                      {isOwnMessage && (
                        <Avatar className="mb-1 size-9 shrink-0 border border-violet-100">
                          <AvatarImage src={senderAvatar} alt="" />
                          <AvatarFallback className="bg-violet-100 text-xs font-semibold text-violet-800">
                            {initials(senderName)}
                          </AvatarFallback>
                        </Avatar>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          </div>

          <form
            onSubmit={(event) => void sendMessage(event)}
            className="border-t border-slate-100 bg-white p-3 sm:px-6 sm:py-4"
          >
            {imagePreview && selectedImage && (
              <div className="mb-3 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                <img
                  src={imagePreview}
                  alt="Selected image preview"
                  className="size-14 rounded-lg object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-800">
                    {selectedImage.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {(selectedImage.size / (1024 * 1024)).toFixed(1)} MB before compression ·
                    private image
                  </p>
                  {uploadProgress !== null && (
                    <div className="mt-2">
                      <div
                        role="progressbar"
                        aria-label="Uploading chat image"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={uploadProgress}
                        className="h-1.5 overflow-hidden rounded-full bg-slate-200"
                      >
                        <div
                          className="h-full bg-violet-700 transition-[width]"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                      <p className="mt-1 text-xs text-slate-500">Uploading {uploadProgress}%</p>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Remove selected image"
                  disabled={sending}
                  onClick={() => {
                    setSelectedImage(null);
                    if (imageInputRef.current) imageInputRef.current.value = "";
                  }}
                  className="rounded-lg p-2 text-slate-500 hover:bg-white hover:text-slate-900"
                >
                  <X className="size-4" />
                </button>
              </div>
            )}
            {emojiPickerOpen && (
              <div
                role="group"
                aria-label="Emoji picker"
                className="mb-3 flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-2"
              >
                {EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    aria-label={`Insert ${emoji}`}
                    onClick={() => insertEmoji(emoji)}
                    className="rounded-lg p-2 text-lg transition-colors hover:bg-violet-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
            <input
              ref={imageInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              aria-label="Choose image"
              onChange={(event) => selectImage(event.currentTarget.files?.[0])}
            />
            <div className="rounded-2xl border border-slate-200 bg-white p-2.5 shadow-sm transition-shadow focus-within:border-violet-300 focus-within:ring-2 focus-within:ring-violet-100 sm:p-3">
              <textarea
                ref={inputRef}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={handleComposerKeyDown}
                maxLength={MAX_MESSAGE_LENGTH}
                rows={2}
                placeholder="Write a message to everyone..."
                aria-label="Message"
                className="max-h-32 min-h-12 w-full resize-y border-0 bg-transparent px-1 py-1 text-sm leading-6 text-slate-800 outline-none placeholder:text-slate-400 focus:ring-0"
              />
              <div className="mt-2 flex items-center justify-between gap-3 border-t border-slate-100 pt-2.5">
                <div className="flex min-w-0 items-center gap-1">
                  <button
                    type="button"
                    aria-label="Attach an image"
                    onClick={() => imageInputRef.current?.click()}
                    disabled={sending}
                    className="flex size-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-violet-50 hover:text-violet-700 disabled:opacity-50"
                  >
                    <Paperclip className="size-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Upload an image"
                    onClick={() => imageInputRef.current?.click()}
                    disabled={sending}
                    className="flex size-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-violet-50 hover:text-violet-700 disabled:opacity-50"
                  >
                    <ImagePlus className="size-5" />
                  </button>
                  <button
                    type="button"
                    aria-label={emojiPickerOpen ? "Close emoji picker" : "Open emoji picker"}
                    aria-expanded={emojiPickerOpen}
                    onClick={() => setEmojiPickerOpen((open) => !open)}
                    className="flex size-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-violet-50 hover:text-violet-700"
                  >
                    <Smile className="size-5" />
                  </button>
                  <span className="hidden truncate pl-1 text-[11px] text-slate-400 md:block">
                    Enter to send · Shift + Enter for a new line
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                  <span className="hidden text-xs tabular-nums text-slate-400 sm:block">
                    {Array.from(draft).length}/{MAX_MESSAGE_LENGTH}
                  </span>
                  <Button
                    type="submit"
                    disabled={(!draft.trim() && !selectedImage) || sending}
                    className="h-10 rounded-xl bg-violet-700 px-3 text-white hover:bg-violet-800 sm:px-4"
                    aria-label="Send message"
                  >
                    {sending ? (
                      <Loader2 className="size-4 animate-spin sm:mr-2" />
                    ) : (
                      <Send className="size-4 sm:mr-2" />
                    )}
                    <span className="hidden sm:inline">{sending ? "Sending..." : "Send"}</span>
                  </Button>
                </div>
              </div>
            </div>
            <p className="mt-2 px-1 text-[11px] text-slate-400 sm:hidden">
              JPG, PNG, WebP up to 5 MB · compressed to WebP up to 1 MB · Enter to send
            </p>
          </form>
        </main>

        <aside className="hidden flex-col gap-4 xl:flex">
          <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <UsersRound className="size-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Online now</h2>
                  <p className="text-xs text-slate-500">
                    {onlineMembers.length} {onlineMembers.length === 1 ? "member" : "members"}
                  </p>
                </div>
              </div>
              <span className="size-2 rounded-full bg-emerald-500" />
            </div>
            <div className="mt-5 space-y-3">
              {displayedMembers.map((member) => (
                <div key={member.user_id} className="flex items-center gap-3">
                  <div className="relative">
                    <Avatar className="size-9 border border-slate-100">
                      <AvatarImage src={member.avatar_url ?? undefined} alt="" />
                      <AvatarFallback className="bg-violet-100 text-xs font-semibold text-violet-800">
                        {initials(member.display_name)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="absolute bottom-0 right-0 size-2.5 rounded-full border-2 border-white bg-emerald-500" />
                  </div>
                  <p className="truncate text-sm font-medium text-slate-700">
                    {member.user_id === user.id ? "You" : member.display_name}
                  </p>
                </div>
              ))}
              {onlineMembers.length === 0 && (
                <p className="text-sm text-slate-500">Connecting to the community...</p>
              )}
              {onlineMembers.length > 6 && (
                <button
                  type="button"
                  onClick={() => setShowAllMembers((show) => !show)}
                  className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-violet-700 hover:text-violet-900"
                >
                  {showAllMembers ? "Show fewer" : "View all members"}
                  <span aria-hidden="true" className="text-base leading-none">
                    {showAllMembers ? "−" : "+"}
                  </span>
                </button>
              )}
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-violet-700" />
              <h2 className="text-sm font-semibold text-slate-900">Community notes</h2>
            </div>
            <ul className="mt-4 space-y-3 text-sm leading-5 text-slate-600">
              <li className="flex gap-2.5">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-violet-500" />
                Everyone joins the same public conversation.
              </li>
              <li className="flex gap-2.5">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-violet-500" />
                Keep marketplace questions and updates respectful.
              </li>
              <li className="flex gap-2.5">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-violet-500" />
                Messages and image attachments are shared with signed-in members.
              </li>
            </ul>
          </section>

          <div className="flex items-start gap-3 rounded-2xl bg-violet-100/70 p-4 text-sm leading-5 text-violet-950">
            <Camera className="mt-0.5 size-4 shrink-0 text-violet-700" />
            <p>Share a useful find, ask a question, or help another member.</p>
          </div>
        </aside>
      </div>
    </section>
  );
}
