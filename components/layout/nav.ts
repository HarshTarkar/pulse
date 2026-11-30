import { LayoutDashboardIcon, ShoppingBagIcon, UsersIcon } from "lucide-react";

export const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: LayoutDashboardIcon },
  { href: "/orders", label: "Orders", icon: ShoppingBagIcon },
  { href: "/customers", label: "Customers", icon: UsersIcon },
] as const;
