import { useCallback, useEffect, useRef, useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { supabase } from "@/integrations/supabase/client";
import { isProfileComplete } from "@/lib/gitam";
import { fetchMyProfile, type SellerProfile } from "@/lib/profile";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FlaticonIcon } from "@/components/flaticon-icon";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { SelectContent } from "@/components/ui/select";
import { SelectItem } from "@/components/ui/select";
import { SelectTrigger } from "@/components/ui/select";
import { SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Product } from "@/components/product-card";
import { CAMPUSES, DEFAULT_CAMPUS, type Campus } from "@/lib/campuses";
import { optimizeProductImage } from "@/lib/image-optimization";
import { removeOwnedStorageFiles, uploadStorageFile } from "@/lib/storage-upload";
import { ArrowDown, ArrowUp, X } from "lucide-react";

const listingSchema = z.object({
  title: z.string().min(2, "Title must be at least 2 characters."),
  price: z.coerce.number().min(0, "Price cannot be negative."),
  location: z.string().min(1, "Location is required."),
  category: z.string().min(1, "Select a category."),
  description: z.string().optional(),
  // Seller name / email / phone / roll number are NOT collected here any
  // more — they come automatically from the signed-in user's GITAM profile
  // (see the profile check in onSubmit). Asking for them again would let a
  // user publish listings under someone else's details.
  purchaseMonth: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Select a purchase month and year."),
  originalPrice: z
    .string()
    .min(1, "Enter the original price.")
    .refine(
      (value) =>
        Number.isFinite(Number(value)) && Number(value) >= 0 && Number(value) <= 99_999_999.99,
      "Enter a valid original price.",
    ),
});

type ListingFormValues = z.infer<typeof listingSchema>;
const IMAGE_BUCKET = "marketplace-listing-images";
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_IMAGES = 2;

type SelectedImage = {
  file: File;
  previewUrl: string;
};

type ListingDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultLocation: Campus;
  categories: readonly { label: string }[];
  onListingCreated: (listing: Product) => void;
};

const DEFAULTS: ListingFormValues = {
  title: "",
  price: 0,
  location: DEFAULT_CAMPUS,
  category: "",
  description: "",
  purchaseMonth: "",
  originalPrice: "",
};

export function ListingDialog({
  open,
  onOpenChange,
  defaultLocation,
  categories,
  onListingCreated,
}: ListingDialogProps) {
  const [images, setImages] = useState<SelectedImage[]>([]);
  const [uploadProgress, setUploadProgress] = useState<number[]>([]);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [sellerProfile, setSellerProfile] = useState<SellerProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const previewUrls = useRef(new Set<string>());

  const form = useForm<ListingFormValues>({
    resolver: zodResolver(listingSchema) as Resolver<ListingFormValues, unknown, ListingFormValues>,
    defaultValues: { ...DEFAULTS, location: defaultLocation },
  });
  const { reset } = form;

  useEffect(() => {
    if (open) reset({ ...DEFAULTS, location: defaultLocation });
  }, [defaultLocation, open, reset]);

  // Load the seller's GITAM profile when the dialog opens. Listing is
  // blocked until the profile is complete — the seller's details are then
  // attached automatically, never typed in by hand.
  useEffect(() => {
    if (!open) return;
    let active = true;
    setProfileLoading(true);
    setProfileError(null);
    void fetchMyProfile()
      .then((profile) => {
        if (!active) return;
        setSellerProfile(profile);
        if (!isProfileComplete(profile)) {
          setProfileError(
            "Complete your GITAM profile (full name, Indian phone number and roll number) before listing an item.",
          );
        }
      })
      .catch(() => {
        if (active) setProfileError("Could not load your profile. Please try again.");
      })
      .finally(() => {
        if (active) setProfileLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open]);

  const releasePreview = (previewUrl: string) => {
    URL.revokeObjectURL(previewUrl);
    previewUrls.current.delete(previewUrl);
  };

  const clearImages = useCallback(() => {
    for (const image of images) releasePreview(image.previewUrl);
    setImages([]);
    setUploadProgress([]);
  }, [images]);

  useEffect(() => {
    const activePreviewUrls = previewUrls.current;
    return () => {
      for (const previewUrl of activePreviewUrls) URL.revokeObjectURL(previewUrl);
      activePreviewUrls.clear();
    };
  }, []);

  useEffect(() => {
    if (open || images.length === 0) return;
    for (const image of images) releasePreview(image.previewUrl);
    setImages([]);
    setUploadProgress([]);
  }, [images, open]);

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (!selectedFiles.length) return;

    const next = [...images];
    let validationError: string | null = null;
    for (const file of selectedFiles) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        validationError = "Choose JPG, PNG, or WebP images.";
        continue;
      }
      if (file.size > MAX_IMAGE_SIZE) {
        validationError = "Each image must be 5 MB or smaller.";
        continue;
      }
      if (
        next.some(
          (image) =>
            image.file.name === file.name &&
            image.file.size === file.size &&
            image.file.lastModified === file.lastModified,
        )
      ) {
        continue;
      }
      if (next.length >= MAX_IMAGES) {
        validationError = "You can add up to 2 item photos.";
        break;
      }
      const previewUrl = URL.createObjectURL(file);
      previewUrls.current.add(previewUrl);
      next.push({ file, previewUrl });
    }
    setImages(next);
    setPhotoError(validationError);
  };

  const onSubmit = async (values: ListingFormValues) => {
    if (!images.length) {
      setPhotoError("Add at least one item photo before publishing.");
      return;
    }

    const uploadedPaths: string[] = [];
    let createdListingId: string | null = null;
    try {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      const user = userData.user;
      if (!user) {
        toast.error("Sign in before listing an item.");
        onOpenChange(false);
        return;
      }

      // Seller details come from the profile, not the form. Re-check here
      // (not just when the dialog opened) so a stale dialog cannot publish
      // with an incomplete profile.
      const profile = await fetchMyProfile();
      if (!isProfileComplete(profile)) {
        toast.error(
          "Complete your GITAM profile (full name, Indian phone number and roll number) before listing an item.",
        );
        return;
      }

      const optimizedImages = await Promise.all(
        images.map(({ file }) => optimizeProductImage(file)),
      );
      setUploadProgress(images.map(() => 0));
      const uploadedImages: Array<{ imagePath: string; thumbnailPath: string }> = [];
      for (const [index, optimized] of optimizedImages.entries()) {
        const imagePath = `${user.id}/${crypto.randomUUID()}.webp`;
        const thumbnailPath = `${user.id}/${crypto.randomUUID()}-thumb.webp`;
        try {
          await uploadStorageFile({
            bucket: IMAGE_BUCKET,
            file: optimized.original,
            path: imagePath,
            onProgress: (progress) =>
              setUploadProgress((current) =>
                current.map((value, progressIndex) =>
                  progressIndex === index ? Math.round(progress / 2) : value,
                ),
              ),
          });
        } catch (uploadError) {
          const { error: recordError } = await supabase.rpc("record_storage_upload_failure", {
            p_bucket_id: IMAGE_BUCKET,
          });
          if (recordError) console.error("Could not record listing upload failure:", recordError);
          throw uploadError;
        }
        uploadedPaths.push(imagePath);
        try {
          await uploadStorageFile({
            bucket: IMAGE_BUCKET,
            file: optimized.thumbnail,
            path: thumbnailPath,
            onProgress: (progress) =>
              setUploadProgress((current) =>
                current.map((value, progressIndex) =>
                  progressIndex === index ? 50 + Math.round(progress / 2) : value,
                ),
              ),
          });
        } catch (uploadError) {
          const { error: recordError } = await supabase.rpc("record_storage_upload_failure", {
            p_bucket_id: IMAGE_BUCKET,
          });
          if (recordError) console.error("Could not record listing upload failure:", recordError);
          throw uploadError;
        }
        uploadedPaths.push(thumbnailPath);
        uploadedImages.push({ imagePath, thumbnailPath });
      }

      const firstUploadedImage = uploadedImages[0];
      if (!firstUploadedImage) throw new Error("No optimized listing images were uploaded.");
      const imageUrl = supabase.storage
        .from(IMAGE_BUCKET)
        .getPublicUrl(firstUploadedImage.imagePath).data.publicUrl;
      const insertPayload = {
        owner_id: user.id,
        seller_id: user.id,
        status: "available",
        title: values.title,
        category: values.category,
        price: values.price,
        image_url: imageUrl,
        location: values.location,
        ...(values.description ? { description: values.description } : {}),
        original_price: Number(values.originalPrice),
        purchase_month: `${values.purchaseMonth}-01`,
      };

      const { data, error } = await supabase
        .from("marketplace_listings")
        .insert(insertPayload)
        .select()
        .single();

      if (error) throw error;
      if (data) {
        createdListingId = data.id;
        const { error: mediaError } = await supabase.from("marketplace_listing_images").insert(
          uploadedImages.map((image, position) => ({
            listing_id: data.id,
            owner_id: user.id,
            position,
            storage_path: image.imagePath,
            thumbnail_path: image.thumbnailPath,
          })),
        );
        if (mediaError) throw mediaError;
        const imageUrls = uploadedImages.map(
          ({ imagePath }) =>
            supabase.storage.from(IMAGE_BUCKET).getPublicUrl(imagePath).data.publicUrl,
        );
        const thumbnailUrls = uploadedImages.map(
          ({ thumbnailPath }) =>
            supabase.storage.from(IMAGE_BUCKET).getPublicUrl(thumbnailPath).data.publicUrl,
        );
        onListingCreated({
          id: data.id,
          image: imageUrls[0] ?? imageUrl,
          thumbnail: thumbnailUrls[0] ?? imageUrl,
          images: imageUrls,
          thumbnails: thumbnailUrls,
          title: data.title,
          price: `₹${Number(data.price).toLocaleString("en-IN")}`,
          location: data.location,
          time: "Just now",
          category: data.category,
          description: data.description,
          ownerId: data.owner_id,
          sellerId: data.seller_id ?? data.owner_id,
          status: (data.status ?? "available") as "available",
          originalPrice: data.original_price,
          purchaseMonth: data.purchase_month,
        });
      }
      toast.success("Listing published.");

      form.reset(DEFAULTS);
      clearImages();
      setPhotoError(null);
      onOpenChange(false);
    } catch (error) {
      console.error("Could not publish marketplace listing:", error);
      if (createdListingId) {
        const { error: deleteError } = await supabase
          .from("marketplace_listings")
          .delete()
          .eq("id", createdListingId);
        if (deleteError) {
          console.error("Could not roll back a listing whose image records failed:", deleteError);
        }
      }
      const { data: userData } = await supabase.auth.getUser();
      if (userData.user && uploadedPaths.length) {
        try {
          await removeOwnedStorageFiles(IMAGE_BUCKET, uploadedPaths, userData.user.id);
        } catch (cleanupError) {
          console.error("Could not clean up unused listing images:", cleanupError);
        }
      }
      toast.error("Could not publish the listing. Please try again.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto p-0">
        <div className="flex flex-col gap-4 p-6">
          <DialogHeader>
            <DialogTitle>List an item</DialogTitle>
            <DialogDescription>Add an item for GITAM students to browse.</DialogDescription>
          </DialogHeader>

          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
            <Label className="grid gap-1 text-sm font-medium">
              Title
              <Input
                {...form.register("title")}
                placeholder="Item title"
                className="h-10 rounded-md border border-input bg-background px-3 text-sm font-normal"
              />
              {form.formState.errors.title && (
                <span className="text-xs text-destructive">
                  {form.formState.errors.title.message}
                </span>
              )}
            </Label>

            <div className="grid gap-4 sm:grid-cols-2">
              <Label className="grid gap-1 text-sm font-medium">
                Price (₹)
                <Input
                  {...form.register("price")}
                  type="number"
                  min="0"
                  step="1"
                  placeholder="2500"
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm font-normal"
                />
                {form.formState.errors.price && (
                  <span className="text-xs text-destructive">
                    {form.formState.errors.price.message}
                  </span>
                )}
              </Label>
              <Label className="grid gap-1 text-sm font-medium">
                Location
                <Select
                  value={form.watch("location")}
                  onValueChange={(value) =>
                    form.setValue("location", value, { shouldDirty: true, shouldValidate: true })
                  }
                >
                  <SelectTrigger className="h-10 rounded-md border border-input bg-background px-3 text-sm font-normal">
                    <SelectValue placeholder="Select a campus" />
                  </SelectTrigger>
                  <SelectContent>
                    {CAMPUSES.map((campus) => (
                      <SelectItem key={campus.value} value={campus.value}>
                        {campus.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.formState.errors.location && (
                  <span className="text-xs text-destructive">
                    {form.formState.errors.location.message}
                  </span>
                )}
              </Label>
            </div>

            <Label className="grid gap-1 text-sm font-medium">
              Category
              <Select
                value={form.watch("category")}
                onValueChange={(value) =>
                  form.setValue("category", value, { shouldDirty: true, shouldValidate: true })
                }
              >
                <SelectTrigger className="h-10 rounded-md border border-input bg-background px-3 text-sm font-normal">
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category.label} value={category.label}>
                      {category.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.formState.errors.category && (
                <span className="text-xs text-destructive">
                  {form.formState.errors.category.message}
                </span>
              )}
            </Label>

            <div className="rounded-xl border border-input bg-muted/40 p-4">
              <p className="flex items-center gap-1.5 text-sm font-semibold">
                <FlaticonIcon name="check" size={16} tone="primary" />
                Seller information — from your profile
              </p>
              {profileLoading ? (
                <p className="mt-2 text-sm text-muted-foreground">Loading your profile…</p>
              ) : sellerProfile && isProfileComplete(sellerProfile) ? (
                <div className="mt-2 space-y-1 text-sm text-muted-foreground">
                  <p>
                    <span className="font-medium text-foreground">
                      {sellerProfile.full_name || sellerProfile.display_name}
                    </span>
                    {sellerProfile.email ? ` · ${sellerProfile.email}` : ""}
                  </p>
                  <p>
                    {sellerProfile.phone_number} · Roll no. {sellerProfile.roll_number}
                  </p>
                  <p className="text-xs">
                    These details are attached to your listing automatically and shown to signed-in
                    buyers. Update them on your profile page, not here.
                  </p>
                </div>
              ) : (
                <p className="mt-2 text-sm text-destructive">
                  {profileError ??
                    "Your profile is incomplete. Complete it on your profile page before listing."}{" "}
                  <a href="/profile" className="font-semibold underline">
                    Go to My Profile
                  </a>
                </p>
              )}
            </div>

            <Label className="grid gap-1 text-sm font-medium">
              <span className="flex items-center gap-1.5">
                <FlaticonIcon name="image" size={16} />
                Item photo (required)
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleImageChange}
                aria-invalid={Boolean(photoError)}
                aria-required="true"
                className="block w-full text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90 cursor-pointer"
              />
              {photoError && <span className="text-xs text-destructive">{photoError}</span>}
              <div className="mt-3 grid grid-cols-2 gap-3">
                {images.map((image, index) => (
                  <div key={`${image.file.name}-${image.file.lastModified}`} className="relative">
                    <img
                      src={image.previewUrl}
                      alt={`Item photo ${index + 1} preview`}
                      className="aspect-square w-full rounded-lg border border-input object-cover"
                    />
                    <div className="absolute right-2 top-2 flex gap-1">
                      <button
                        type="button"
                        aria-label={`Move photo ${index + 1} earlier`}
                        disabled={index === 0 || form.formState.isSubmitting}
                        onClick={() =>
                          setImages((current) => {
                            const next = [...current];
                            const previous = next[index - 1];
                            const currentImage = next[index];
                            if (!previous || !currentImage) return current;
                            next[index - 1] = currentImage;
                            next[index] = previous;
                            return next;
                          })
                        }
                        className="rounded-full bg-background/90 p-1.5 text-foreground shadow disabled:opacity-40"
                      >
                        <ArrowUp className="size-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move photo ${index + 1} later`}
                        disabled={index === images.length - 1 || form.formState.isSubmitting}
                        onClick={() =>
                          setImages((current) => {
                            const next = [...current];
                            const currentImage = next[index];
                            const following = next[index + 1];
                            if (!currentImage || !following) return current;
                            next[index] = following;
                            next[index + 1] = currentImage;
                            return next;
                          })
                        }
                        className="rounded-full bg-background/90 p-1.5 text-foreground shadow disabled:opacity-40"
                      >
                        <ArrowDown className="size-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove photo ${index + 1}`}
                        disabled={form.formState.isSubmitting}
                        onClick={() => {
                          releasePreview(image.previewUrl);
                          setImages((current) =>
                            current.filter((_, itemIndex) => itemIndex !== index),
                          );
                          setUploadProgress([]);
                        }}
                        className="rounded-full bg-background/90 p-1.5 text-destructive shadow"
                      >
                        <X className="size-4" />
                      </button>
                    </div>
                    {uploadProgress[index] !== undefined && (
                      <div className="mt-2">
                        <div
                          role="progressbar"
                          aria-label={`Uploading photo ${index + 1}`}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={uploadProgress[index]}
                          className="h-1.5 overflow-hidden rounded-full bg-muted"
                        >
                          <div
                            className="h-full bg-primary transition-[width]"
                            style={{ width: `${uploadProgress[index]}%` }}
                          />
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Uploading {uploadProgress[index]}%
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                JPG, PNG, or WebP · up to 5 MB each · maximum 2 photos
              </p>
            </Label>

            <div className="grid gap-4 sm:grid-cols-2">
              <Label className="grid gap-1 text-sm font-medium">
                When did you buy it? (month and year)
                <Input
                  {...form.register("purchaseMonth")}
                  type="month"
                  aria-required="true"
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm font-normal"
                />
                {form.formState.errors.purchaseMonth && (
                  <span className="text-xs text-destructive">
                    {form.formState.errors.purchaseMonth.message}
                  </span>
                )}
              </Label>
              <Label className="grid gap-1 text-sm font-medium">
                Original purchase price (₹)
                <Input
                  {...form.register("originalPrice")}
                  type="number"
                  min="0"
                  max="99999999.99"
                  step="0.01"
                  aria-required="true"
                  placeholder="e.g. 12000"
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm font-normal"
                />
                {form.formState.errors.originalPrice && (
                  <span className="text-xs text-destructive">
                    {form.formState.errors.originalPrice.message}
                  </span>
                )}
              </Label>
            </div>

            <Label className="grid gap-1 text-sm font-medium">
              Description (optional)
              <Textarea
                {...form.register("description")}
                rows={3}
                placeholder="Condition, accessories, and other details"
                className="rounded-md border border-input bg-background px-3 py-2 text-sm font-normal"
              />
            </Label>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  form.formState.isSubmitting || profileLoading || !isProfileComplete(sellerProfile)
                }
                title={
                  isProfileComplete(sellerProfile)
                    ? undefined
                    : "Complete your GITAM profile before listing an item."
                }
              >
                {form.formState.isSubmitting
                  ? uploadProgress.some((progress) => progress < 100)
                    ? "Uploading photos..."
                    : "Posting..."
                  : "Post listing"}
              </Button>
            </DialogFooter>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
