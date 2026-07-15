import { ContactRound, Plus } from "lucide-react";

import { ModuleHeader } from "@/components/admin/module-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

import { ClientFormDialog } from "./client-form-dialog";
import { ClientsTable, type ClientRecord } from "./clients-table";

export default async function ClientsPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("clients")
    .select(
      `
        id,
        full_name,
        document,
        email,
        phone,
        birth_date,
        zip_code,
        street,
        address_number,
        neighborhood,
        city,
        state,
        created_at
      `,
    )
    .order("created_at", { ascending: false })
    .limit(100);

  const clients = (data ?? []) as ClientRecord[];

  return (
    <div className="grid gap-4 p-3 sm:p-5 lg:gap-6 lg:p-8">
      <ModuleHeader
        title="Clientes"
        icon={ContactRound}
        action={
          <ClientFormDialog
            trigger={
              <Button className="size-10 px-0 sm:w-auto sm:px-4" aria-label="Novo cliente">
                <Plus />
                <span className="sr-only sm:not-sr-only">Novo cliente</span>
              </Button>
            }
          />
        }
      />

      <Card className="gap-0 py-0 shadow-sm">
        <CardContent className="p-0">
          <ClientsTable clients={clients} />
        </CardContent>
      </Card>
    </div>
  );
}
