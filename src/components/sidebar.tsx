import { Link } from "@tanstack/react-router";
import { BrandLogo } from "@/components/brand-logo";
import { FlaticonIcon } from "@/components/flaticon-icon";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ArrowRight, LogIn, LogOut, X } from "lucide-react";

type SidebarView = "Home" | "Browse" | "My Listings" | "My Purchases" | "Saved" | "Chats";

type SidebarProps = {
  sidebarOpen: boolean;
  sidebarView: SidebarView;
  onViewChange: (view: SidebarView) => void;
  onListItem: () => void;
  onClose: () => void;
  userName: string | null;
  userEmail: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  /** Signed-in user's real roll number; the verified card is hidden without it. */
  verifiedRoll?: string | null;
  onProfile: () => void;
};

function SidebarItem({
  active = false,
  icon,
  label,
  onClick,
}: {
  active?: boolean;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "relative w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
        active
          ? "bg-primary/10 font-semibold text-primary"
          : "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground",
      )}
    >
      {active && (
        <span
          aria-hidden="true"
          className="absolute -left-3 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-primary"
        />
      )}
      {icon}
      {label}
    </button>
  );
}

export function Sidebar({
  sidebarOpen,
  sidebarView,
  onViewChange,
  onListItem,
  onClose,
  userName,
  userEmail,
  onSignIn,
  onSignOut,
  verifiedRoll,
  onProfile,
}: SidebarProps) {
  return (
    <aside
      aria-label="Primary navigation"
      className={cn(
        "fixed inset-y-0 left-0 z-40 flex h-dvh w-64 flex-col border-r border-input bg-sidebar transition-transform duration-300 lg:translate-x-0",
        sidebarOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full",
      )}
    >
      <div className="flex items-center gap-3 border-b border-sidebar-border px-5 py-5">
        <Link to="/" className="min-w-0 flex-1" aria-label="OLX Bazaar home">
          <BrandLogo size="sm" tagline taglineText="GITAM Campus Marketplace" />
        </Link>
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className="ml-auto p-2 text-muted-foreground hover:text-foreground lg:hidden"
        >
          <X className="size-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        <SidebarItem
          active={sidebarView === "Home"}
          icon={
            <FlaticonIcon
              name="building"
              size={20}
              tone={sidebarView === "Home" ? "primary" : "default"}
            />
          }
          label="Home"
          onClick={() => onViewChange("Home")}
        />
        <SidebarItem
          active={sidebarView === "Browse"}
          icon={
            <FlaticonIcon
              name="grid-layers"
              size={20}
              tone={sidebarView === "Browse" ? "primary" : "default"}
            />
          }
          label="Browse"
          onClick={() => onViewChange("Browse")}
        />
        <SidebarItem
          active={sidebarView === "My Listings"}
          icon={
            <FlaticonIcon
              name="list"
              size={20}
              tone={sidebarView === "My Listings" ? "primary" : "default"}
            />
          }
          label="My Listings"
          onClick={() => onViewChange("My Listings")}
        />
        <SidebarItem
          active={sidebarView === "Chats"}
          icon={
            <FlaticonIcon
              name="chat"
              size={20}
              tone={sidebarView === "Chats" ? "primary" : "default"}
            />
          }
          label="Orders & Chats"
          onClick={() => onViewChange("Chats")}
        />
        <SidebarItem
          active={sidebarView === "Saved"}
          icon={
            <FlaticonIcon
              name="love"
              size={20}
              tone={sidebarView === "Saved" ? "primary" : "default"}
            />
          }
          label="Saved"
          onClick={() => onViewChange("Saved")}
        />
        <SidebarItem
          active={false}
          icon={<FlaticonIcon name="people" size={20} />}
          label="Profile"
          onClick={onProfile}
        />
      </nav>

      <div className="px-4 pb-3">
        <Button className="h-11 w-full rounded-full font-semibold" onClick={onListItem}>
          <FlaticonIcon name="plus" size={20} tone="white" className="mr-2" />
          List an Item
        </Button>
      </div>

      {verifiedRoll && (
        <div className="px-4 pb-3">
          <button
            type="button"
            onClick={onProfile}
            className="flex w-full items-center gap-3 rounded-xl border border-input bg-card px-3.5 py-3 text-left transition-colors hover:border-primary/40"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
              <FlaticonIcon name="check" size={20} tone="white" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-foreground">GITAM Verified</span>
              <span className="block truncate text-xs text-muted-foreground">{verifiedRoll}</span>
            </span>
            <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
          </button>
        </div>
      )}

      <div className="border-t border-sidebar-border px-4 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <FlaticonIcon name="people" size={20} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold text-foreground truncate">
              {userName || "Guest"}
            </div>
            <div className="text-xs text-muted-foreground truncate">
              {userEmail || "Sign in to continue"}
            </div>
          </div>
          <button
            type="button"
            aria-label={userEmail ? "Sign out" : "Sign in"}
            onClick={userEmail ? onSignOut : onSignIn}
            className="shrink-0 rounded-full p-2 text-muted-foreground transition-colors hover:bg-background hover:text-primary"
          >
            {userEmail ? <LogOut className="size-4" /> : <LogIn className="size-4" />}
          </button>
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-sidebar-border pt-4">
          <Link
            to="/about"
            className="text-xs font-medium text-muted-foreground hover:text-primary"
          >
            About OLXBazaar
          </Link>
          <ThemeToggle />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-muted-foreground">
          <Link to="/contact" className="hover:text-primary">
            Contact Us
          </Link>
          <Link to="/privacy-policy" className="hover:text-primary">
            Privacy Policy
          </Link>
          <Link to="/terms" className="hover:text-primary">
            Terms of Service
          </Link>
        </div>
        <p className="mt-3 border-t border-sidebar-border pt-3 text-[11px] leading-relaxed text-muted-foreground">
          Icons by Md. Nuruddin from{" "}
          <a
            href="https://www.flaticon.com"
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-primary"
          >
            Flaticon
          </a>
        </p>
      </div>
    </aside>
  );
}
