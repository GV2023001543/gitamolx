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
        "w-full flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors rounded-lg border border-transparent",
        active
          ? "bg-primary/10 text-primary border-primary/20"
          : "text-foreground/60 hover:bg-accent hover:text-primary",
      )}
    >
      <Icon className="size-5 shrink-0" />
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
      <div className="flex items-center gap-3 px-5 py-5">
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

      <nav className="flex-1 py-4 overflow-y-auto">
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

      <div className="p-5">
        <Button className="w-full" onClick={onListItem}>
          <Plus className="size-4 mr-2" />
          List an Item
        </Button>
      </div>

      <div className="px-5 py-4 border-t border-input">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-full bg-accent flex items-center justify-center">
            <UserCircle className="size-5 text-foreground" />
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
            className="p-2 text-muted-foreground hover:text-foreground transition-colors"
          >
            {userEmail ? <LogOut className="size-4" /> : <LogIn className="size-4" />}
          </button>
        </div>
        <div className="mt-4 flex items-center justify-between pt-4 border-t border-input">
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
