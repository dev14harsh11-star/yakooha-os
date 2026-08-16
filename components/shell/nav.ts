/** Numbered primary navigation per §12.1 — the structural signature. */
export const NAV = [
  { index: "01", label: "Overview", href: "/overview" },
  { index: "02", label: "My Day", href: "/my-day" },
  { index: "03", label: "Tasks", href: "/tasks" },
  { index: "04", label: "Clients", href: "/clients" },
  { index: "05", label: "Projects", href: "/projects" },
  { index: "06", label: "Meetings", href: "/meetings" },
  { index: "07", label: "Finance", href: "/finance" },
  { index: "08", label: "Notifications", href: "/notifications" },
  { index: "10", label: "Settings", href: "/settings" },
] as const;

/** 09 — Search opens the ⌘K command panel rather than a route. */
export const SEARCH_ITEM = { index: "09", label: "Search" } as const;

/** Workspace group — un-numbered secondary navigation (§12.1). */
export const SECONDARY_NAV = [
  { label: "Board", href: "/board" },
  { label: "Expenses", href: "/expenses" },
  { label: "Revenue", href: "/revenue" },
] as const;
