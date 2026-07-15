import { Plus, UsersRound } from "lucide-react";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

import { ModuleHeader } from "@/components/admin/module-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

import { UserFormDialog, type UserRecord } from "./user-form-dialog";
import { UsersTable } from "./users-table";

export default async function UsersPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, status, created_at, updated_at")
    .order("created_at", { ascending: false });
  const users = (data ?? []) as UserRecord[];
  const resolvedUsers = users.length ? users : await getAuthUsersFallback();

  return (
    <div className="grid gap-4 p-3 sm:p-5 lg:gap-6 lg:p-8">
      <ModuleHeader
        title="Usuarios"
        icon={UsersRound}
        action={
          <UserFormDialog
            trigger={
              <Button className="size-10 px-0 sm:w-auto sm:px-4" aria-label="Novo usuario">
                <Plus />
                <span className="sr-only sm:not-sr-only">Novo usuario</span>
              </Button>
            }
          />
        }
      />

      <Card className="gap-0 py-0 shadow-sm">
        <CardContent className="p-0">
          <UsersTable users={resolvedUsers} />
        </CardContent>
      </Card>
    </div>
  );
}

async function getAuthUsersFallback(): Promise<UserRecord[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    return [];
  }

  const supabase = createSupabaseClient<Database>(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
  const { data } = await supabase.auth.admin.listUsers();

  return (data.users ?? []).map((user) => ({
    id: user.id,
    email: user.email ?? null,
    full_name:
      typeof user.user_metadata.full_name === "string"
        ? user.user_metadata.full_name
        : user.email?.split("@")[0] ?? "Usuario",
    role: "admin",
    status: "active",
    created_at: user.created_at,
    updated_at: user.updated_at ?? user.created_at,
  }));
}
