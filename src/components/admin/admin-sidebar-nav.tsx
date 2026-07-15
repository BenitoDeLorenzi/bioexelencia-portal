"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  ContactRound,
  FileText,
  Landmark,
  LayoutPanelTop,
  LayoutDashboard,
  Settings,
  UsersRound,
} from "lucide-react";

import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

const navItems = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Resultados", href: "/admin/results", icon: FileText },
  { label: "Clientes", href: "/admin/clients", icon: ContactRound },
  { label: "Financeiro", href: "/admin/finance", icon: Landmark },
  { label: "Usuarios", href: "/admin/users", icon: UsersRound },
  { label: "Landing page", href: "/admin/landing", icon: LayoutPanelTop },
  { label: "Relatorios", href: "/admin/reports", icon: BarChart3 },
  { label: "Configuracoes", href: "/admin/settings", icon: Settings },
];

export function AdminSidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();

  function handleNavigate() {
    onNavigate?.();

    if (isMobile) {
      setOpenMobile(false);
    }
  }

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Menu</SidebarGroupLabel>
      <SidebarMenu>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/admin"
              ? pathname === item.href
              : pathname.startsWith(item.href);

          return (
            <SidebarMenuItem key={item.href}>
              <SidebarMenuButton asChild isActive={isActive}>
                <Link href={item.href} onClick={handleNavigate}>
                  <Icon />
                  {item.label}
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          );
        })}
      </SidebarMenu>
    </SidebarGroup>
  );
}
