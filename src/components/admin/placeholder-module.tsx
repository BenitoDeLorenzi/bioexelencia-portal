import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function PlaceholderModule({ title }: { title: string }) {
  return (
    <div className="grid gap-6 p-5 lg:p-8">
      <section className="rounded-lg border bg-card p-5 shadow-sm">
        <Badge variant="secondary" className="mb-3">
          Modulo
        </Badge>
        <h2 className="text-2xl font-bold text-card-foreground">{title}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          Esta area esta preparada para receber as proximas funcionalidades do
          portal.
        </p>
      </section>

      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle>Em construcao</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-dashed bg-muted/40 p-8 text-center">
            <p className="font-semibold text-card-foreground">
              Vamos construir este modulo em uma proxima etapa.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
