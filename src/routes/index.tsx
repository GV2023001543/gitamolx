import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { CategoryItem } from "@/components/category-item";
import { ListingDialog } from "@/components/listing-dialog";
import { BrandLogo } from "@/components/brand-logo";
import { Product, ProductCard } from "@/components/product-card";
import { ProductDetailsDialog } from "@/components/product-details-dialog";
import { StorageManagementDialog } from "@/components/storage-management-dialog";
import { ProductSkeleton } from "@/components/product-skeleton";
import { Sidebar } from "@/components/sidebar";
import { ChatRoom } from "@/components/chat-room";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  ArrowUp,
  Bike,
  ChevronDown,
  Dumbbell,
  LayoutGrid,
  LogIn,
  LogOut,
  Menu,
  ShieldCheck,
  ShoppingBag,
  Sofa,
  Trash2,
  UserCircle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { FlaticonIcon, type FlaticonIconName } from "@/components/flaticon-icon";
import { cn } from "@/lib/utils";
import { isGitamEmail, isProfileComplete, type ListingStatus } from "@/lib/gitam";
import { ensureMyProfile, fetchMyProfile, type SellerProfile } from "@/lib/profile";
import type { User } from "@supabase/supabase-js";
import { CAMPUSES, DEFAULT_CAMPUS, type Campus } from "@/lib/campuses";
import { LandingPage } from "@/components/landing-page";
import {
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  buildPageHead,
  buildWebSiteSchema,
} from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () =>
    buildPageHead({
      title: "OLXBazaar.store – GITAM Student Marketplace | Buy & Sell",
      description:
        "Buy and sell pre-owned books, laptops, phones, cycles and more with OLXBazaar.store, the student marketplace connecting buyers and sellers around GITAM campuses.",
      path: "/",
      jsonLd: [
        buildOrganizationSchema(),
        buildWebSiteSchema(),
        buildBreadcrumbSchema([{ name: "Home", path: "/" }]),
      ],
    }),
  component: LandingPage,
});

type ProductView = {
  id: string | number;
  image: string;
  thumbnail?: string;
  images?: string[];
  thumbnails?: string[];
  title: string;
  price: string;
  location: string;
  time: string;
  category: string;
  description?: string;
  ownerId?: string;
  sellerId?: string;
  status?: import("@/lib/gitam").ListingStatus | string;
  originalPrice?: number | null;
  purchaseMonth?: string | null;
};

const CATEGORIES: { label: string; flaticon?: FlaticonIconName; Icon?: LucideIcon }[] = [
  { label: "Laptops & Computers", flaticon: "laptop" },
  { label: "Books & Notes", flaticon: "book" },
  { label: "Mobiles & Accessories", flaticon: "phone" },
  // No in-family Flaticon headphones icon exists (the Commerce "Headset" is a
  // headset with a prohibition slash), so Electronics uses a speaker icon.
  { label: "Electronics", flaticon: "music" },
  // No attributable Flaticon sofa or bicycle icon could be found, and the
  // only dumbbell icon found has an unverified author, so these three tiles
  // keep their Lucide icons (see public/icons/flaticon/ATTRIBUTION.md).
  { label: "Furniture & Home", Icon: Sofa },
  { label: "Cycles & Bikes", Icon: Bike },
  { label: "Fashion & Clothing", flaticon: "fashion" },
  { label: "Sports & Fitness", Icon: Dumbbell },
  { label: "Others", flaticon: "grid-layers" },
];

const PRODUCTS: ProductView[] = [
  {
    id: 1,
    image: "/images/laptop.jpg",
    title: "HP Pavilion 15 (i5, 8GB, 512GB)",
    price: "₹32,000",
    location: "GITAM VSP",
    time: "2 hours ago",
    category: "Laptops & Computers",
  },
  {
    id: 2,
    image: "/images/books.jpg",
    title: "CSE 3rd Yr Books (All Subjects)",
    price: "₹1,500",
    location: "GITAM VSP",
    time: "5 hours ago",
    category: "Books & Notes",
  },
  {
    id: 3,
    image: "/images/chair.jpg",
    title: "Ergonomic Study Chair",
    price: "₹3,000",
    location: "GITAM VSP",
    time: "8 hours ago",
    category: "Furniture & Home",
  },
  {
    id: 4,
    image: "/images/badminton.jpg",
    title: "Yonex Badminton Racket (Pair)",
    price: "₹2,200",
    location: "GITAM VSP",
    time: "12 hours ago",
    category: "Sports & Fitness",
  },
];

const DEBOUNCE_MS = 300;

type SidebarView = "Home" | "Browse" | "My Listings" | "My Purchases" | "Saved" | "Chats";
type ItemAgeFilter = "any" | "under-1" | "1-3" | "over-3";
type SortBy = "latest" | "price-asc" | "price-desc";

function getItemAgeInMonths(purchaseMonth: string | null | undefined) {
  if (!purchaseMonth) return null;
  const [year, month] = purchaseMonth.slice(0, 7).split("-").map(Number);
  if (!year || !month || month > 12) return null;

  const now = new Date();
  return (now.getFullYear() - year) * 12 + now.getMonth() + 1 - month;
}

function priceValue(product: ProductView) {
  const value = Number(product.price.replace(/[^\d.]/g, ""));
  return Number.isFinite(value) ? value : 0;
}

/** Genuine empty state: there is no notifications system yet, so nothing is faked. */
function NotificationsButton() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Notifications"
          className="flex size-10 shrink-0 items-center justify-center rounded-full border border-input bg-card text-foreground transition-colors hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <FlaticonIcon name="bell" size={20} />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72">
        <h3 className="font-semibold text-foreground">Notifications</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          No notifications yet. Messages from buyers and sellers will appear here.
        </p>
      </PopoverContent>
    </Popover>
  );
}

export function Index() {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);
  const [storageManagementOpen, setStorageManagementOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [listingToDelete, setListingToDelete] = useState<ProductView | null>(null);
  const [deletingListing, setDeletingListing] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState<"all" | ListingStatus>("all");
  const [sortBy, setSortBy] = useState<SortBy>("latest");
  const [myProfile, setMyProfile] = useState<SellerProfile | null>(null);
  const [pendingStatusChange, setPendingStatusChange] = useState<{
    product: ProductView;
    status: ListingStatus;
  } | null>(null);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [minimumPrice, setMinimumPrice] = useState("");
  const [maximumPrice, setMaximumPrice] = useState("");
  const [itemAgeFilter, setItemAgeFilter] = useState<ItemAgeFilter>("any");
  const [sidebarView, setSidebarView] = useState<SidebarView>("Home");
  const [selectedCampus, setSelectedCampus] = useState<Campus | "All">(DEFAULT_CAMPUS);
  const [favorites, setFavorites] = useState<Set<string | number>>(new Set());
  const [favoriteUpdates, setFavoriteUpdates] = useState<Set<string>>(new Set());
  const [products, setProducts] = useState<ProductView[]>(PRODUCTS);
  const [loading, setLoading] = useState(true);
  const [listingDialogOpen, setListingDialogOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<ProductView | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const listingsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchTerm), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    let isMounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (isMounted) setUser(data.session?.user ?? null);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      if (isMounted) setUser(session?.user ?? null);
      // First sign-in after email verification: create the GITAM profile
      // from the signup metadata (server-validated RPC).
      if (session?.user) void ensureMyProfile();
    });

    return () => {
      isMounted = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  // Signed-in user's own profile, for the sidebar "GITAM Verified" card.
  useEffect(() => {
    if (!user?.id) {
      setMyProfile(null);
      return;
    }
    let isMounted = true;
    void fetchMyProfile().then((profile) => {
      if (isMounted) setMyProfile(profile);
    });
    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  useEffect(() => {
    let isMounted = true;
    const userId = user?.id;

    setFavorites(new Set());
    if (!userId) return;

    void supabase
      .from("marketplace_favorites")
      .select("listing_id")
      .eq("user_id", userId)
      .then(({ data, error }) => {
        if (!isMounted) return;
        if (error) {
          console.error("Could not load saved listings:", error);
          toast.error("Could not load your saved items.");
          return;
        }
        setFavorites(new Set(data.map((favorite) => favorite.listing_id)));
      });

    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  useEffect(() => {
    let isMounted = true;

    void (async () => {
      const { data, error } = await supabase
        .from("marketplace_listings")
        .select("*")
        .order("created_at", { ascending: false });

      if (!isMounted) return;
      setLoading(false);
      if (error) {
        console.warn("Could not load marketplace listings:", error.message);
        return;
      }
      if (!data?.length) {
        setProducts([]);
        return;
      }

      const { data: media, error: mediaError } = await supabase
        .from("marketplace_listing_images")
        .select("listing_id,storage_path,thumbnail_path,position")
        .in(
          "listing_id",
          data.map((listing) => listing.id),
        )
        .order("position", { ascending: true });
      if (!isMounted) return;
      if (mediaError) console.error("Could not load listing image thumbnails:", mediaError);

      const mediaByListing = new Map<string, typeof media>();
      for (const image of media ?? []) {
        mediaByListing.set(image.listing_id, [
          ...(mediaByListing.get(image.listing_id) ?? []),
          image,
        ]);
      }

      setProducts(
        data.map((listing) => {
          const listingMedia = mediaByListing.get(listing.id) ?? [];
          const urls = listingMedia.map(
            (image) =>
              supabase.storage.from("marketplace-listing-images").getPublicUrl(image.storage_path)
                .data.publicUrl,
          );
          const thumbnails = listingMedia.map(
            (image) =>
              supabase.storage.from("marketplace-listing-images").getPublicUrl(image.thumbnail_path)
                .data.publicUrl,
          );
          const fallbackImage = listing.image_url || "/images/laptop.jpg";
          return {
            id: listing.id,
            image: urls[0] ?? fallbackImage,
            thumbnail: thumbnails[0] ?? fallbackImage,
            images: urls.length ? urls : [fallbackImage],
            thumbnails: thumbnails.length ? thumbnails : [fallbackImage],
            title: listing.title,
            price: `₹${Number(listing.price).toLocaleString("en-IN")}`,
            location: listing.location,
            time: "Recently listed",
            category: listing.category,
            description: listing.description,
            ownerId: listing.owner_id,
            sellerId: listing.seller_id ?? listing.owner_id,
            status: (listing.status ?? "available") as ListingStatus,
            originalPrice: listing.original_price,
            purchaseMonth: listing.purchase_month,
          };
        }),
      );
    })().catch((loadError: unknown) => {
      console.error("Could not load marketplace listings:", loadError);
      if (isMounted) setLoading(false);
    });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 300);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!sidebarOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSidebarOpen(false);
    };
    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const handleDesktopChange = (event: MediaQueryListEvent) => {
      if (event.matches) setSidebarOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    desktopQuery.addEventListener("change", handleDesktopChange);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      desktopQuery.removeEventListener("change", handleDesktopChange);
    };
  }, [sidebarOpen]);

  const scrollToListings = () => {
    listingsRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const toggleFavorite = async (id: string | number) => {
    if (!user) {
      void navigate({ to: "/signin" });
      return;
    }
    if (typeof id !== "string") {
      toast.error("This listing cannot be saved right now.");
      return;
    }
    if (favoriteUpdates.has(id)) return;

    const isFavorite = favorites.has(id);
    setFavoriteUpdates((current) => new Set(current).add(id));
    try {
      const result = isFavorite
        ? await supabase
            .from("marketplace_favorites")
            .delete()
            .eq("user_id", user.id)
            .eq("listing_id", id)
        : await supabase.from("marketplace_favorites").insert({
            user_id: user.id,
            listing_id: id,
          });
      if (result.error) throw result.error;

      setFavorites((current) => {
        const next = new Set(current);
        if (isFavorite) next.delete(id);
        else next.add(id);
        return next;
      });
      toast.success(isFavorite ? "Removed from saved items" : "Saved item");
    } catch (error) {
      console.error("Could not update saved listing:", error);
      toast.error("Could not update your saved items. Please try again.");
    } finally {
      setFavoriteUpdates((current) => {
        const next = new Set(current);
        next.delete(id);
        return next;
      });
    }
  };

  const handleSidebarView = (view: SidebarView) => {
    if (view === "My Listings" && !user) {
      setSidebarOpen(false);
      void navigate({ to: "/signin" });
      return;
    }
    if (view === "Chats" && !user) {
      setSidebarOpen(false);
      void navigate({ to: "/signin" });
      return;
    }
    setSidebarView(view);
    setSidebarOpen(false);
    if (view === "My Listings" || view === "My Purchases") {
      setSelectedFilter("All");
      setSearchTerm("");
    }
    if (view === "Browse" || view === "Saved" || view === "My Listings") {
      window.requestAnimationFrame(scrollToListings);
    }
  };

  const handleListingCreated = (listing: ProductView) => {
    setProducts((current) => [listing, ...current]);
    setSelectedFilter("All");
    setSidebarView("Home");
    scrollToListings();
  };

  const handleDeleteListing = async () => {
    const listing = listingToDelete;
    if (!listing || !user) {
      toast.error("Sign in to delete your listing.");
      return;
    }
    if (typeof listing.id !== "string" || listing.ownerId !== user.id) {
      toast.error("You can only delete your own listings.");
      return;
    }

    setDeletingListing(true);
    try {
      const { data, error } = await supabase
        .from("marketplace_listings")
        .delete()
        .eq("id", listing.id)
        .eq("owner_id", user.id)
        .select("id")
        .maybeSingle();

      if (error) throw error;
      if (!data) throw new Error("The listing no longer exists or cannot be deleted.");

      setProducts((current) => current.filter((product) => product.id !== listing.id));
      setFavorites((current) => {
        const next = new Set(current);
        next.delete(listing.id);
        return next;
      });
      if (selectedProduct?.id === listing.id) setSelectedProduct(null);
      setListingToDelete(null);

      const { data: cleanup, error: cleanupError } = await supabase.functions.invoke(
        "storage-management",
        { body: { action: "cleanup-own" } },
      );
      if (cleanupError) {
        console.error("Listing deleted, but image cleanup remains queued:", cleanupError);
        toast.warning("Listing deleted. Image cleanup is queued for retry.");
      } else if (cleanup?.failed) {
        toast.warning("Listing deleted. Image cleanup is queued for retry.");
      } else {
        toast.success("Listing deleted.");
      }
    } catch (error) {
      console.error("Could not delete marketplace listing:", error);
      toast.error("Could not delete the listing. Please try again.");
    } finally {
      setDeletingListing(false);
    }
  };

  const applyStatusChange = async (product: ProductView, status: ListingStatus) => {
    if (!user || typeof product.id !== "string" || product.ownerId !== user.id) {
      toast.error("Only the seller can change a listing's status.");
      return;
    }
    setStatusUpdating(true);
    try {
      // Server-validated RPC (migration 0006): only the owner can change
      // status, and only to a valid status value.
      const { error } = await supabase.rpc("update_listing_status", {
        p_listing_id: product.id,
        p_status: status,
      });
      if (error) {
        // Fallback for a deployment where the RPC is not yet applied:
        // direct update is still owner-only under RLS.
        console.warn("update_listing_status RPC failed, trying direct update:", error);
        const { error: directError } = await supabase
          .from("marketplace_listings")
          .update({ status })
          .eq("id", product.id)
          .eq("owner_id", user.id);
        if (directError) throw directError;
      }
      // Update immediately — no page refresh needed.
      setProducts((current) =>
        current.map((item) => (item.id === product.id ? { ...item, status } : item)),
      );
      if (selectedProduct?.id === product.id) {
        setSelectedProduct({ ...selectedProduct, status });
      }
      toast.success(
        `Listing marked as ${status === "in_progress" ? "In Progress" : status === "available" ? "Available" : status === "sold" ? "Sold" : "Unavailable"}.`,
      );
    } catch (error) {
      console.error("Could not update listing status:", error);
      toast.error("Could not update the listing status. Please try again.");
    } finally {
      setStatusUpdating(false);
      setPendingStatusChange(null);
    }
  };

  const handleStatusChange = (product: ProductView, status: ListingStatus) => {
    if (product.status === status) return;
    // Confirmation before marking a product as Sold.
    if (status === "sold") {
      setPendingStatusChange({ product, status });
      return;
    }
    void applyStatusChange(product, status);
  };

  const openListingDialog = async () => {
    if (!user) {
      void navigate({ to: "/signin" });
      return;
    }
    // Block listing creation until the GITAM profile is complete.
    const profile = await fetchMyProfile();
    if (!isProfileComplete(profile)) {
      toast.error("Complete your GITAM profile before listing an item.");
      await navigate({ to: "/profile" });
      return;
    }
    setListingDialogOpen(true);
  };

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("Could not sign out. Please try again.");
      return;
    }
    setSidebarView("Home");
    setFavorites(new Set());
    await navigate({ to: "/" });
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    try {
      const { error } = await supabase.functions.invoke("delete-account");
      if (error) throw error;

      const { error: signOutError } = await supabase.auth.signOut({ scope: "local" });
      if (signOutError) {
        console.error(
          "Account was deleted, but the local session could not be cleared:",
          signOutError,
        );
        toast.error("Your account was deleted. Please sign out and clear this browser session.");
      } else {
        toast.success("Your account and marketplace data have been deleted.");
      }

      setDeleteAccountOpen(false);
      setSidebarView("Home");
      setFavorites(new Set());
    } catch (error) {
      console.error("Could not delete account:", error);
      toast.error("Could not delete your account. Please try again or contact support.");
    } finally {
      setDeletingAccount(false);
    }
  };

  const userName: string | null =
    String(user?.user_metadata?.["full_name"] ?? "").trim() ||
    (user?.email ? user.email.split("@")[0] : null) ||
    null;

  // Real roll number for the sidebar "GITAM Verified" card — shown only
  // when the signed-in user has a saved roll number and a GITAM email.
  const verifiedRollNumber =
    user && myProfile?.roll_number && isGitamEmail(user.email ?? "") ? myProfile.roll_number : null;

  // Listings matching every filter except the status filter — the base
  // for both the status-pill counts and the visible list.
  const baseFilteredProducts = useMemo(() => {
    const normalizedSearch = debouncedSearch.trim().toLowerCase();
    const minPrice = minimumPrice === "" ? null : Number(minimumPrice);
    const maxPrice = maximumPrice === "" ? null : Number(maximumPrice);
    const hasInvalidPriceRange = minPrice !== null && maxPrice !== null && minPrice > maxPrice;

    return products.filter((product) => {
      const matchesSearch =
        !normalizedSearch ||
        product.title.toLowerCase().includes(normalizedSearch) ||
        product.category.toLowerCase().includes(normalizedSearch) ||
        product.location.toLowerCase().includes(normalizedSearch);
      const matchesFilter =
        selectedFilter === "All" ||
        (selectedFilter === "Laptops" && product.category === "Laptops & Computers") ||
        (selectedFilter === "Books" && product.category === "Books & Notes") ||
        (selectedFilter === "Mobiles" && product.category === "Mobiles & Accessories") ||
        (selectedFilter === "Furniture" && product.category === "Furniture & Home");
      const productPrice = Number(product.price.replace(/[^\d.]/g, ""));
      const matchesPrice =
        !hasInvalidPriceRange &&
        Number.isFinite(productPrice) &&
        (minPrice === null || productPrice >= minPrice) &&
        (maxPrice === null || productPrice <= maxPrice);
      const ageInMonths = getItemAgeInMonths(product.purchaseMonth);
      const matchesAge =
        itemAgeFilter === "any" ||
        (ageInMonths !== null &&
          ((itemAgeFilter === "under-1" && ageInMonths >= 0 && ageInMonths < 12) ||
            (itemAgeFilter === "1-3" && ageInMonths >= 12 && ageInMonths < 36) ||
            (itemAgeFilter === "over-3" && ageInMonths >= 36)));
      const matchesCampus = selectedCampus === "All" || product.location === selectedCampus;
      const matchesSidebar = sidebarView !== "Saved" || favorites.has(product.id);
      const matchesMyListings =
        sidebarView !== "My Listings" || (user && product.ownerId === user.id);

      return (
        matchesSearch &&
        matchesFilter &&
        matchesPrice &&
        matchesAge &&
        matchesCampus &&
        matchesSidebar &&
        matchesMyListings
      );
    });
  }, [
    favorites,
    products,
    debouncedSearch,
    selectedFilter,
    minimumPrice,
    maximumPrice,
    itemAgeFilter,
    selectedCampus,
    sidebarView,
    user,
  ]);

  // Real status counts for the filter pills, given the other active filters.
  // "All" follows the same rule as the list: unavailable items are hidden
  // from the default view, but sellers see their own in My Listings.
  const statusCounts = useMemo(() => {
    const counts = { all: 0, available: 0, in_progress: 0, sold: 0 };
    for (const product of baseFilteredProducts) {
      if (sidebarView === "My Listings" || product.status !== "unavailable") counts.all += 1;
      if (product.status === "available") counts.available += 1;
      else if (product.status === "in_progress") counts.in_progress += 1;
      else if (product.status === "sold") counts.sold += 1;
    }
    return counts;
  }, [baseFilteredProducts, sidebarView]);

  const activeListingsCount = useMemo(
    () => products.filter((product) => product.status === "available").length,
    [products],
  );

  const visibleProducts = useMemo(() => {
    // Unavailable listings are hidden from default browse/search results;
    // sellers still see their own in My Listings. An explicit status
    // filter overrides the default exclusion.
    const filtered = baseFilteredProducts.filter((product) =>
      statusFilter !== "all"
        ? product.status === statusFilter
        : sidebarView === "My Listings" || product.status !== "unavailable",
    );
    const sorted = [...filtered];
    if (sortBy === "price-asc") sorted.sort((a, b) => priceValue(a) - priceValue(b));
    else if (sortBy === "price-desc") sorted.sort((a, b) => priceValue(b) - priceValue(a));
    return sorted;
  }, [baseFilteredProducts, statusFilter, sidebarView, sortBy]);

  const activeFilterCount =
    Number(minimumPrice !== "") +
    Number(maximumPrice !== "") +
    Number(itemAgeFilter !== "any") +
    Number(selectedCampus !== "All") +
    Number(selectedFilter !== "All") +
    Number(statusFilter !== "all") +
    Number(searchTerm.trim() !== "");
  const hasInvalidPriceRange =
    minimumPrice !== "" && maximumPrice !== "" && Number(minimumPrice) > Number(maximumPrice);

  const clearFilters = () => {
    setMinimumPrice("");
    setMaximumPrice("");
    setItemAgeFilter("any");
    setSelectedCampus("All");
    setSelectedFilter("All");
    setStatusFilter("all");
    setSearchTerm("");
  };

  return (
    <div className="flex min-h-screen bg-background">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <Sidebar
        sidebarOpen={sidebarOpen}
        sidebarView={sidebarView}
        onViewChange={handleSidebarView}
        onListItem={openListingDialog}
        onClose={() => setSidebarOpen(false)}
        userName={userName}
        userEmail={user?.email ?? null}
        onSignIn={() => void navigate({ to: "/signin" })}
        onSignOut={handleSignOut}
        verifiedRoll={verifiedRollNumber}
        onProfile={() => {
          setSidebarOpen(false);
          void navigate({ to: "/profile" });
        }}
      />

      <div className="relative flex min-w-0 flex-1 flex-col lg:ml-64">
        {/* Top navbar */}
        <div className="sticky top-0 z-20 bg-background lg:static lg:flex lg:items-center lg:justify-between lg:gap-4 lg:px-8 lg:py-4">
          <div className="flex items-center justify-between gap-3 px-4 py-2.5 lg:hidden">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                aria-label="Open navigation"
                onClick={() => setSidebarOpen(true)}
                className="-ml-2 rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <Menu className="size-5" />
              </button>
              <Link to="/" className="min-w-0" aria-label="OLX Bazaar home">
                <BrandLogo size="sm" />
              </Link>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <NotificationsButton />
              <button
                type="button"
                aria-label="Open chats"
                onClick={() => handleSidebarView("Chats")}
                className="flex size-10 shrink-0 items-center justify-center rounded-full border border-input bg-card text-foreground transition-colors hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <FlaticonIcon name="chat" size={20} />
              </button>
              <ThemeToggle />
              {!user && (
                <Button asChild size="sm" variant="outline" className="h-8 px-2.5 text-xs">
                  <Link to="/signin">Sign in</Link>
                </Button>
              )}
            </div>
          </div>

          <div className="flex flex-1 items-center gap-2 px-4 pb-3 lg:max-w-3xl lg:gap-3 lg:px-0 lg:pb-0">
            <div className="relative min-w-0 flex-1 rounded-full border border-input bg-card transition-colors focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/25">
              <FlaticonIcon
                name="search"
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2"
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    setSidebarView("Browse");
                    scrollToListings();
                  }
                }}
                placeholder="Search for laptops, books, cycles, furniture..."
                className="h-11 w-full rounded-full bg-transparent pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Choose campus"
                  className="flex h-11 shrink-0 items-center gap-1.5 rounded-full border border-input bg-card px-3.5 text-sm transition-colors hover:border-primary/40 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <FlaticonIcon name="pin" size={16} />
                  <span className="max-w-28 truncate font-medium text-foreground sm:max-w-36">
                    <span className="lg:hidden">
                      {selectedCampus === "All"
                        ? "All"
                        : CAMPUSES.find((campus) => campus.value === selectedCampus)?.shortLabel}
                    </span>
                    <span className="hidden lg:inline">
                      {selectedCampus === "All"
                        ? "All campuses"
                        : CAMPUSES.find((campus) => campus.value === selectedCampus)?.label}
                    </span>
                  </span>
                  <ChevronDown className="size-3 shrink-0 text-muted-foreground" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>Choose your campus</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuRadioGroup
                  value={selectedCampus}
                  onValueChange={(value) => {
                    if (value === "All") {
                      setSelectedCampus("All");
                      return;
                    }
                    const campus = CAMPUSES.find((option) => option.value === value);
                    if (campus) setSelectedCampus(campus.value);
                  }}
                >
                  <DropdownMenuRadioItem value="All">All campuses</DropdownMenuRadioItem>
                  <DropdownMenuSeparator />
                  {CAMPUSES.map((campus) => (
                    <DropdownMenuRadioItem key={campus.value} value={campus.value}>
                      {campus.label}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="hidden shrink-0 items-center gap-3 lg:flex">
            <NotificationsButton />
            <button
              type="button"
              aria-label="Open chats"
              onClick={() => handleSidebarView("Chats")}
              className="flex size-10 shrink-0 items-center justify-center rounded-full border border-input bg-card text-foreground transition-colors hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <FlaticonIcon name="chat" size={20} />
            </button>
            <ThemeToggle />
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label="Open profile menu"
                    className="flex size-10 items-center justify-center rounded-full bg-accent ring-1 ring-border transition-colors hover:bg-accent/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    <Avatar className="size-9">
                      <AvatarImage
                        src={
                          typeof user.user_metadata["avatar_url"] === "string"
                            ? user.user_metadata["avatar_url"]
                            : undefined
                        }
                        alt=""
                      />
                      <AvatarFallback className="bg-primary/10 text-primary">
                        <FlaticonIcon name="people" size={20} tone="primary" />
                      </AvatarFallback>
                    </Avatar>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60">
                  <DropdownMenuLabel className="font-normal">
                    <div className="truncate text-sm font-semibold">{userName}</div>
                    <div className="truncate text-xs text-muted-foreground">{user.email}</div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => void navigate({ to: "/profile" })}>
                    <UserCircle />
                    My Profile
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleSidebarView("My Listings")}>
                    <LayoutGrid />
                    My Listings
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleSidebarView("My Purchases")}>
                    <ShoppingBag />
                    My Purchases
                  </DropdownMenuItem>
                  {user.app_metadata["role"] === "admin" && (
                    <DropdownMenuItem onClick={() => setStorageManagementOpen(true)}>
                      <ShieldCheck />
                      Storage management
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleSignOut}>
                    <LogOut />
                    Log out
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    onSelect={(event) => {
                      event.preventDefault();
                      setDeleteAccountOpen(true);
                    }}
                  >
                    <Trash2 />
                    Delete profile
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button asChild size="sm" variant="outline" className="shrink-0">
                <Link to="/signin">
                  <LogIn className="size-4" />
                  Sign in
                </Link>
              </Button>
            )}
          </div>
        </div>

        {sidebarView === "Chats" ? (
          <ChatRoom user={user} onSignIn={() => void navigate({ to: "/signin" })} />
        ) : sidebarView === "My Purchases" ? (
          <section className="flex flex-1 items-center justify-center px-6 py-16 lg:px-8">
            <div className="w-full max-w-md rounded-xl border border-input bg-card px-6 py-12 text-center">
              <FlaticonIcon name="basket" size={40} className="mx-auto" />
              <h1 className="mt-4 text-xl font-semibold text-foreground">My Purchases</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Purchase history isn’t tracked yet. Items you buy will appear here once purchases
                are supported.
              </p>
              <Button
                className="mt-6"
                onClick={() => {
                  setSidebarView("Browse");
                  window.requestAnimationFrame(scrollToListings);
                }}
              >
                Browse marketplace
              </Button>
            </div>
          </section>
        ) : (
          <>
            {/* Hero — solid violet panel, no gradients */}
            <section className="px-4 pt-5 sm:px-6 lg:px-8">
              <div className="mx-auto w-full max-w-7xl overflow-hidden rounded-2xl bg-[#6B20EA]">
                <div className="grid lg:grid-cols-[1.05fr_1fr]">
                  <div className="px-6 py-10 sm:px-10 sm:py-12">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#4C0BD5] px-3.5 py-1.5 text-xs font-semibold text-white">
                      <FlaticonIcon name="book" size={16} tone="white" />
                      Campus Marketplace • GITAM Only
                    </span>
                    <h1 className="mt-5 text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl">
                      Buy &amp; Sell within GITAM
                    </h1>
                    <p className="mt-4 max-w-md text-base leading-relaxed text-violet-100 sm:text-lg">
                      Laptops, books, bikes, furniture and more from verified GITAM students.
                    </p>
                    <div className="mt-7 flex flex-wrap gap-3">
                      <Button
                        className="h-12 rounded-full bg-white px-6 text-base font-semibold text-[#6B20EA] hover:bg-violet-50"
                        onClick={openListingDialog}
                      >
                        <FlaticonIcon name="plus" size={20} tone="primary" className="mr-2" />
                        List Your Item
                      </Button>
                      <Button
                        className="h-12 rounded-full bg-[#4C0BD5] px-6 text-base font-semibold text-white hover:bg-[#3E0AB8]"
                        onClick={scrollToListings}
                      >
                        <FlaticonIcon name="search" size={20} tone="white" className="mr-2" />
                        Browse Items
                      </Button>
                    </div>
                    <div className="mt-8 flex flex-wrap gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#4C0BD5] px-3.5 py-1.5 text-sm font-medium text-white">
                        <FlaticonIcon name="box" size={16} tone="white" />
                        {activeListingsCount} active listings
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#4C0BD5] px-3.5 py-1.5 text-sm font-medium text-white">
                        <FlaticonIcon name="pin" size={16} tone="white" />3 GITAM campuses
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#4C0BD5] px-3.5 py-1.5 text-sm font-medium text-white">
                        <FlaticonIcon name="check" size={16} tone="white" />
                        GITAM Verified Only
                      </span>
                    </div>
                  </div>
                  <div className="relative min-h-60 lg:min-h-full">
                    <img
                      src="/images/campus.jpg"
                      alt="GITAM campus"
                      className="absolute inset-0 h-full w-full object-cover lg:rounded-l-[3.5rem]"
                      loading="lazy"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Browse by category — 9 tiles, one row on desktop, scrolls on small screens */}
            <section className="mx-auto w-full max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
              <div className="flex gap-3 overflow-x-auto pb-1">
                {CATEGORIES.map((cat) => {
                  const mappedFilter =
                    cat.label === "Laptops & Computers"
                      ? "Laptops"
                      : cat.label === "Books & Notes"
                        ? "Books"
                        : cat.label === "Mobiles & Accessories"
                          ? "Mobiles"
                          : cat.label === "Furniture & Home"
                            ? "Furniture"
                            : "All";
                  const isActive =
                    mappedFilter !== "All" &&
                    selectedFilter === mappedFilter &&
                    sidebarView === "Browse";
                  const TileIcon = cat.Icon;
                  return (
                    <CategoryItem
                      key={cat.label}
                      icon={
                        cat.flaticon ? (
                          <FlaticonIcon
                            name={cat.flaticon}
                            size={20}
                            tone={isActive ? "white" : "primary"}
                          />
                        ) : TileIcon ? (
                          <TileIcon className="size-5 shrink-0" />
                        ) : null
                      }
                      label={cat.label}
                      active={isActive}
                      onClick={() => {
                        // Tapping the active tile clears the category filter.
                        setSelectedFilter(isActive ? "All" : mappedFilter);
                        setSidebarView("Browse");
                        scrollToListings();
                      }}
                    />
                  );
                })}
              </div>
            </section>

            {/* Recently listed */}
            <section
              ref={listingsRef}
              id="recent-listings"
              className="mx-auto w-full max-w-7xl px-4 py-6 pb-20 sm:px-6 lg:px-8 scroll-mt-24"
            >
              <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-foreground">
                  <FlaticonIcon name="clock" size={20} tone="primary" />
                  {sidebarView === "My Listings" ? "My Listings" : "Recently Listed"}
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { key: "all", label: "All", count: statusCounts.all, dot: null },
                      {
                        key: "available",
                        label: "Available",
                        count: statusCounts.available,
                        dot: "bg-emerald-500",
                      },
                      {
                        key: "in_progress",
                        label: "In Progress",
                        count: statusCounts.in_progress,
                        dot: "bg-amber-500",
                      },
                      { key: "sold", label: "Sold", count: statusCounts.sold, dot: "bg-red-500" },
                    ] as const
                  ).map((pill) => {
                    const active = statusFilter === pill.key;
                    return (
                      <button
                        key={pill.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setStatusFilter(pill.key)}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-input bg-card text-foreground hover:border-primary/40 hover:text-primary",
                        )}
                      >
                        {pill.dot && (
                          <span
                            className={cn("size-2 rounded-full", active ? "bg-white" : pill.dot)}
                          />
                        )}
                        {pill.label} ({pill.count})
                      </button>
                    );
                  })}
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-label="Filter listings"
                        className="gap-2 rounded-full"
                      >
                        <FlaticonIcon name="filter" size={16} />
                        Filters
                        {activeFilterCount > 0 && (
                          <span className="flex size-5 items-center justify-center rounded-full bg-primary text-[11px] text-primary-foreground">
                            {activeFilterCount}
                          </span>
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent
                      align="end"
                      className="w-[min(22rem,calc(100vw-2rem))] space-y-4"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold text-foreground">Filter listings</h3>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={clearFilters}
                          disabled={activeFilterCount === 0}
                        >
                          Clear all
                        </Button>
                      </div>
                      <div className="space-y-2">
                        <span className="text-sm font-medium text-foreground">Price range</span>
                        <div className="grid grid-cols-2 gap-3">
                          <label className="space-y-1 text-xs text-muted-foreground">
                            Minimum
                            <input
                              aria-label="Minimum price"
                              type="number"
                              min="0"
                              inputMode="numeric"
                              value={minimumPrice}
                              onChange={(event) => setMinimumPrice(event.target.value)}
                              placeholder="₹0"
                              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                            />
                          </label>
                          <label className="space-y-1 text-xs text-muted-foreground">
                            Maximum
                            <input
                              aria-label="Maximum price"
                              type="number"
                              min="0"
                              inputMode="numeric"
                              value={maximumPrice}
                              onChange={(event) => setMaximumPrice(event.target.value)}
                              placeholder="No limit"
                              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                            />
                          </label>
                        </div>
                        {hasInvalidPriceRange && (
                          <p role="alert" className="text-xs text-destructive">
                            Minimum price must not exceed maximum price.
                          </p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-foreground" htmlFor="item-age">
                          Item age
                        </label>
                        <Select
                          value={itemAgeFilter}
                          onValueChange={(value) => {
                            if (
                              value === "any" ||
                              value === "under-1" ||
                              value === "1-3" ||
                              value === "over-3"
                            ) {
                              setItemAgeFilter(value);
                            }
                          }}
                        >
                          <SelectTrigger id="item-age" className="h-10">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="any">Any age</SelectItem>
                            <SelectItem value="under-1">Under 1 year</SelectItem>
                            <SelectItem value="1-3">1–3 years</SelectItem>
                            <SelectItem value="over-3">Over 3 years</SelectItem>
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-muted-foreground">
                          Based on when the item was bought.
                        </p>
                      </div>
                      <div className="space-y-2">
                        <label
                          className="text-sm font-medium text-foreground"
                          htmlFor="status-filter"
                        >
                          Availability status
                        </label>
                        <Select
                          value={statusFilter}
                          onValueChange={(value) => {
                            if (
                              value === "all" ||
                              value === "available" ||
                              value === "in_progress" ||
                              value === "sold" ||
                              value === "unavailable"
                            ) {
                              setStatusFilter(value);
                            }
                          }}
                        >
                          <SelectTrigger id="status-filter" className="h-10">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All statuses</SelectItem>
                            <SelectItem value="available">Available</SelectItem>
                            <SelectItem value="in_progress">In Progress</SelectItem>
                            <SelectItem value="sold">Sold</SelectItem>
                            <SelectItem value="unavailable">Unavailable</SelectItem>
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-muted-foreground">
                          Unavailable items are hidden from the default view.
                        </p>
                      </div>
                      <div className="space-y-2">
                        <label
                          className="text-sm font-medium text-foreground"
                          htmlFor="campus-filter"
                        >
                          Campus
                        </label>
                        <Select
                          value={selectedCampus}
                          onValueChange={(value) => {
                            if (value === "All") {
                              setSelectedCampus("All");
                              return;
                            }
                            const campus = CAMPUSES.find((option) => option.value === value);
                            if (campus) setSelectedCampus(campus.value);
                          }}
                        >
                          <SelectTrigger id="campus-filter" className="h-10">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="All">All campuses</SelectItem>
                            {CAMPUSES.map((campus) => (
                              <SelectItem key={campus.value} value={campus.value}>
                                {campus.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </PopoverContent>
                  </Popover>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        aria-label="Sort listings"
                        className="inline-flex items-center gap-1.5 rounded-full border border-input bg-card px-3.5 py-1.5 text-sm font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        Sort:{" "}
                        {sortBy === "latest"
                          ? "Latest"
                          : sortBy === "price-asc"
                            ? "Price: Low to High"
                            : "Price: High to Low"}
                        <ChevronDown className="size-3.5 text-muted-foreground" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                      <DropdownMenuLabel>Sort by</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuRadioGroup
                        value={sortBy}
                        onValueChange={(value) => {
                          if (
                            value === "latest" ||
                            value === "price-asc" ||
                            value === "price-desc"
                          ) {
                            setSortBy(value);
                          }
                        }}
                      >
                        <DropdownMenuRadioItem value="latest">Latest</DropdownMenuRadioItem>
                        <DropdownMenuRadioItem value="price-asc">
                          Price: Low to High
                        </DropdownMenuRadioItem>
                        <DropdownMenuRadioItem value="price-desc">
                          Price: High to Low
                        </DropdownMenuRadioItem>
                      </DropdownMenuRadioGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {loading
                  ? Array.from({ length: 8 }).map((_, i) => <ProductSkeleton key={i} />)
                  : visibleProducts.map((item) => (
                      <ProductCard
                        key={item.id}
                        item={item}
                        isFavorite={favorites.has(item.id)}
                        onFavorite={() => toggleFavorite(item.id)}
                        onOpenDetails={() => setSelectedProduct(item)}
                        {...(sidebarView === "My Listings" && item.ownerId === user?.id
                          ? {
                              onDelete: () => setListingToDelete(item),
                              onStatusChange: (status: ListingStatus) =>
                                handleStatusChange(item, status),
                            }
                          : {})}
                      />
                    ))}
              </div>
              {visibleProducts.length === 0 && !loading && (
                <div className="mx-auto max-w-lg rounded-xl border border-input bg-card px-6 py-14 text-center">
                  <div className="mx-auto grid size-14 place-items-center rounded-full bg-muted text-muted-foreground">
                    {sidebarView === "Saved" ? (
                      <FlaticonIcon name="love" size={24} />
                    ) : (
                      <FlaticonIcon name="basket" size={24} />
                    )}
                  </div>
                  {sidebarView === "Saved" ? (
                    <>
                      <h3 className="mt-5 text-lg font-bold tracking-tight text-foreground">
                        No saved items yet
                      </h3>
                      <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">
                        Favorite listings will appear here.
                      </p>
                    </>
                  ) : sidebarView === "My Listings" ? (
                    <>
                      <h3 className="mt-5 text-lg font-bold tracking-tight text-foreground">
                        You haven’t listed anything yet
                      </h3>
                      <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">
                        Your marketplace listings will appear here.
                      </p>
                      <Button className="mt-6 h-11 px-5 font-semibold" onClick={openListingDialog}>
                        <FlaticonIcon name="plus" size={16} tone="white" className="mr-2" />
                        List an item
                      </Button>
                    </>
                  ) : (
                    <>
                      <h3 className="mt-5 text-lg font-bold tracking-tight text-foreground">
                        No listings found
                      </h3>
                      <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">
                        Try another search or category — or be the first to list an item.
                      </p>
                      <Button
                        className="mt-6 h-11 px-5 font-semibold"
                        onClick={() => {
                          setSidebarView("Home");
                          openListingDialog();
                        }}
                      >
                        <FlaticonIcon name="plus" size={16} tone="white" className="mr-2" />
                        List your first item
                      </Button>
                    </>
                  )}
                </div>
              )}
            </section>
          </>
        )}

        <footer className="border-t border-input bg-card px-6 py-6 lg:px-8">
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-sm text-muted-foreground">
              OLXBazaar.store — the student marketplace for GITAM
            </span>
            <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-muted-foreground">
              <Link to="/" className="hover:text-primary">
                Home
              </Link>
              <Link to="/about" className="hover:text-primary">
                About OLXBazaar
              </Link>
              <Link to="/contact" className="hover:text-primary">
                Contact Us
              </Link>
              <Link to="/privacy-policy" className="hover:text-primary">
                Privacy Policy
              </Link>
              <Link to="/terms" className="hover:text-primary">
                Terms of Service
              </Link>
              <a href="/about#teamdino" className="hover:text-primary">
                TeamDino
              </a>
            </div>
          </div>
          <p className="mx-auto mt-4 w-full max-w-7xl text-xs text-muted-foreground">
            Icons by Md. Nuruddin from{" "}
            <a
              href="https://www.flaticon.com"
              target="_blank"
              rel="noreferrer"
              className="font-medium underline hover:text-primary"
            >
              Flaticon
            </a>
          </p>
        </footer>

        {scrolled && (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label="Scroll to top"
            className="fixed bottom-6 right-6 z-50 rounded-full bg-primary p-3 text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <ArrowUp className="size-5" />
          </button>
        )}

        <ListingDialog
          open={listingDialogOpen}
          onOpenChange={setListingDialogOpen}
          defaultLocation={selectedCampus === "All" ? DEFAULT_CAMPUS : selectedCampus}
          categories={CATEGORIES}
          onListingCreated={handleListingCreated}
        />
        <ProductDetailsDialog
          item={selectedProduct}
          open={selectedProduct !== null}
          onOpenChange={(open) => {
            if (!open) setSelectedProduct(null);
          }}
          userId={user?.id ?? null}
          onSignIn={() => {
            setSelectedProduct(null);
            void navigate({ to: "/signin" });
          }}
        />
        <StorageManagementDialog
          open={storageManagementOpen}
          onOpenChange={setStorageManagementOpen}
        />
        <AlertDialog
          open={listingToDelete !== null}
          onOpenChange={(open) => {
            if (!open && !deletingListing) setListingToDelete(null);
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this listing?</AlertDialogTitle>
              <AlertDialogDescription>
                This permanently removes “{listingToDelete?.title}” and its uploaded photo. This
                cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deletingListing}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                disabled={deletingListing}
                onClick={(event) => {
                  event.preventDefault();
                  void handleDeleteListing();
                }}
              >
                {deletingListing ? "Deleting..." : "Delete listing"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <AlertDialog
          open={pendingStatusChange !== null}
          onOpenChange={(open) => {
            if (!open && !statusUpdating) setPendingStatusChange(null);
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Mark this item as Sold?</AlertDialogTitle>
              <AlertDialogDescription>
                “{pendingStatusChange?.product.title}” will show a SOLD label and buyers will no
                longer be able to purchase it. You can mark it as Available again later if needed.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={statusUpdating}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                disabled={statusUpdating}
                onClick={(event) => {
                  event.preventDefault();
                  if (pendingStatusChange) {
                    void applyStatusChange(pendingStatusChange.product, pendingStatusChange.status);
                  }
                }}
              >
                {statusUpdating ? "Updating..." : "Mark as Sold"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <AlertDialog open={deleteAccountOpen} onOpenChange={setDeleteAccountOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your account?</AlertDialogTitle>
              <AlertDialogDescription>
                This permanently deletes your account, profile, listings, saved items, chat
                messages, and uploaded images. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deletingAccount}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                disabled={deletingAccount}
                onClick={(event) => {
                  event.preventDefault();
                  void handleDeleteAccount();
                }}
              >
                {deletingAccount ? "Deleting..." : "Delete account"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <Toaster />
      </div>
    </div>
  );
}
