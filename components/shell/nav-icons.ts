import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  Sun,
  ListTodo,
  Users,
  Folder,
  Calendar,
  Wallet,
  Bell,
  Settings,
  SquareKanban,
  Receipt,
  TrendingUp,
  Search,
} from "lucide-react";

/** One icon per destination — replaces the numeric indexes app-wide. */
export const NAV_ICONS: Record<string, LucideIcon> = {
  "/overview": LayoutDashboard,
  "/my-day": Sun,
  "/tasks": ListTodo,
  "/clients": Users,
  "/projects": Folder,
  "/meetings": Calendar,
  "/finance": Wallet,
  "/notifications": Bell,
  "/settings": Settings,
  "/board": SquareKanban,
  "/expenses": Receipt,
  "/revenue": TrendingUp,
};

export const SearchIcon = Search;
