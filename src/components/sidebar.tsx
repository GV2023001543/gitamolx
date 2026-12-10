import { Link } from "@tanstack/react-router";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Heart,
  Home,
  LayoutGrid,
  List,
  Mail,
  Plus,
  LogIn,
  LogOut,
  UserCircle,
  X,
} from "lucide-react";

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
};

function SidebarItem({
  active = false,
  Icon,
  label,
  onClick,
}: {
  active?: boolean;
  Icon: React.ElementType;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "relative w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all",
        active
          ? "bg-primary/15 font-semibold text-primary ring-1 ring-primary/20"
          : "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground",
      )}
    >
      {active && (
        <span
          aria-hidden="true"
          className="absolute left-0 top-1/2 h-7 w-1.5 -translate-y-1/2 rounded-r-full bg-primary"
        />
      )}
      <span
        className={cn(
          "grid size-8 shrink-0 place-items-center rounded-lg transition-colors",
          active
            ? "bg-primary text-primary-foreground shadow-sm shadow-primary/30"
            : "text-muted-foreground",
        )}
      >
        <Icon className="size-4.5 shrink-0" />
      </span>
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
          <BrandLogo size="sm" tagline />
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
        <p className="px-4 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/70">
          Menu
        </p>
        <SidebarItem
          active={sidebarView === "Home"}
          Icon={Home}
          label="Home"
          onClick={() => onViewChange("Home")}
        />
        <SidebarItem
          active={sidebarView === "Browse"}
          Icon={LayoutGrid}
          label="Browse"
          onClick={() => onViewChange("Browse")}
        />
        <SidebarItem
          active={sidebarView === "My Listings"}
          Icon={List}
          label="My Listings"
          onClick={() => onViewChange("My Listings")}
        />
        <SidebarItem
          active={sidebarView === "Saved"}
          Icon={Heart}
          label="Saved"
          onClick={() => onViewChange("Saved")}
        />
        <SidebarItem
          active={sidebarView === "Chats"}
          Icon={Mail}
          label="Chats"
          onClick={() => onViewChange("Chats")}
        />
      </nav>

      <div className="px-4 pb-3">
        <Button
          className="h-12 w-full rounded-2xl bg-[linear-gradient(90deg,#6B20EA,#8B35FF)] font-bold shadow-lg shadow-primary/30 hover:opacity-95"
          onClick={onListItem}
        >
          <Plus className="size-5 mr-2" />
          List an Item
        </Button>
      </div>

      <div className="border-t border-sidebar-border px-4 py-4">
        <div className="flex items-center gap-3 rounded-2xl bg-primary/[0.04] p-3 ring-1 ring-primary/10">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#6B20EA] to-[#8B35FF] text-white shadow-sm shadow-primary/30">
            <UserCircle className="size-5" />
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
      </div>
    </aside>
  );
}
