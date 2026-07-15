import { FileText, Plus } from "lucide-react";

import { ModuleHeader } from "@/components/admin/module-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

import { ResultFormDialog } from "./result-form-dialog";
import { ResultsTable, type ResultWithClient } from "./results-table";

export default async function ResultsAdminPage() {
  const supabase = await createClient();
  const [{ data: resultsData }, { data: clientsData }] = await Promise.all([
    supabase
      .from("exam_results")
      .select(
        `
          id,
          client_id,
          protocol,
          access_password,
          exam_name,
          status,
          collected_at,
          released_at,
          created_at,
          clients (
            full_name,
            document,
            email,
            phone
          ),
          result_files (
            id,
            file_name,
            file_path,
            created_at
          )
        `,
      )
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("clients")
      .select("id, full_name, document, email, phone")
      .order("full_name", { ascending: true }),
  ]);

  const results = (resultsData ?? []) as ResultWithClient[];
  const clients = clientsData ?? [];

  return (
    <div className="grid gap-4 p-3 sm:p-5 lg:gap-6 lg:p-8">
      <ModuleHeader
        title="Resultados"
        icon={FileText}
        action={
          <ResultFormDialog
            clients={clients}
            trigger={
              <Button
                className="size-10 px-0 sm:w-auto sm:px-4"
                disabled={!clients.length}
                aria-label="Novo resultado"
              >
                <Plus />
                <span className="sr-only sm:not-sr-only">Novo resultado</span>
              </Button>
            }
          />
        }
      />

      <Card className="gap-0 py-0 shadow-sm">
        <CardContent className="p-0">
          <ResultsTable results={results} clients={clients} />
        </CardContent>
      </Card>
    </div>
  );
}
