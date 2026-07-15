import { redirect } from "next/navigation";
import {
  ChevronDown,
  SlidersHorizontal,
  UserRound,
} from "lucide-react";

import { AppSidebar } from "@/components/app-sidebar";
import { LogoutMenuItem } from "@/components/admin/logout-menu-item";
import { Button } from "@/components/ui/button";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { createClient } from "@/lib/supabase/server";

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const userEmail = user.email ?? "admin@bioexcelencia.com";
  const initials = getInitials(userEmail);

  return (
    <main className="min-h-screen text-foreground">
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset className="min-w-0">
          <header className="flex h-16 shrink-0 items-center gap-2 border-b bg-background px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator
              orientation="vertical"
              className="mr-2 data-[orientation=vertical]:h-4"
            />
            <Breadcrumb className="min-w-0 flex-1">
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbPage>Painel BioExcelencia</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            <div className="ml-auto">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="gap-3 px-3">
                    <span className="flex size-8 items-center justify-center rounded-md bg-primary text-sm font-bold text-primary-foreground">
                      {initials}
                    </span>
                    <span className="hidden text-left sm:block">
                      <span className="block text-sm font-semibold">
                        {userEmail}
                      </span>
                      <span className="block text-xs font-normal text-muted-foreground">
                        Administrador
                      </span>
                    </span>
                    <ChevronDown className="size-4 text-muted-foreground" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>Minha conta</DropdownMenuLabel>
                  <DropdownMenuItem>
                    <UserRound />
                    Perfil
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <SlidersHorizontal />
                    Preferencias
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <LogoutMenuItem />
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          {children}
        </SidebarInset>
      </SidebarProvider>
    </main>
  );
}

function getInitials(email: string) {
  return email.slice(0, 2).toUpperCase();
}
