"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/browser";

function useLogout() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleLogout() {
    startTransition(async () => {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();

      if (error) {
        toast.error("Nao foi possivel sair. Tente novamente.");
        return;
      }

      router.replace("/login");
      router.refresh();
    });
  }

  return {
    handleLogout,
    isPending,
  };
}

export function LogoutMenuItem() {
  const { handleLogout, isPending } = useLogout();

  return (
    <DropdownMenuItem
      variant="destructive"
      disabled={isPending}
      onSelect={(event) => {
        event.preventDefault();
        handleLogout();
      }}
    >
      <LogOut />
      {isPending ? "Saindo..." : "Sair"}
    </DropdownMenuItem>
  );
}

export function LogoutIconButton() {
  const { handleLogout, isPending } = useLogout();

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="lg:hidden"
      disabled={isPending}
      aria-label="Sair"
      onClick={handleLogout}
    >
      <LogOut />
    </Button>
  );
}

export function LogoutSidebarButton() {
  const { handleLogout, isPending } = useLogout();

  return (
    <Button
      type="button"
      variant="ghost"
      className="w-full justify-start px-3 text-destructive hover:text-destructive"
      disabled={isPending}
      onClick={handleLogout}
    >
      <LogOut />
      {isPending ? "Saindo..." : "Sair"}
    </Button>
  );
}
