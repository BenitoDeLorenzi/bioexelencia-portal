"use client";

import { useActionState, useEffect } from "react";
import Image from "next/image";
import {
  ArrowRight,
  CalendarDays,
  ClipboardCheck,
  Download,
  FileText,
  LockKeyhole,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { consultResult, type PublicResultState } from "./actions";

const initialState: PublicResultState = {};

export function ResultsConsultForm() {
  const [state, formAction, isPending] = useActionState(consultResult, initialState);

  useEffect(() => {
    if (state.error) {
      toast.error(state.error);
    }
  }, [state.error]);

  return (
    <Card className="w-full max-w-xl overflow-hidden border-0 bg-white shadow-none sm:border sm:border-border/80 sm:shadow-xl sm:shadow-primary/5">
      <CardHeader className="items-center bg-white px-4 pb-5 pt-8 text-center sm:px-7 sm:py-8">
        <div className="flex w-full justify-center">
          <Image
            src="/bioexcelencia-logo.png"
            alt="BioExcelencia"
            width={280}
            height={88}
            className="h-auto w-48 sm:w-64"
            priority
          />
        </div>
        <CardTitle className="pt-6 text-xl font-semibold text-primary sm:text-2xl">
          Resultados de exames
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-5 px-4 pb-6 pt-0 sm:gap-6 sm:px-7 sm:pb-7">
        <div className="h-px bg-border" />
        <form action={formAction} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="protocol">Protocolo</Label>
            <div className="relative">
              <ClipboardCheck className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="protocol"
                name="protocol"
                maxLength={10}
                placeholder="Informe o protocolo"
                className="pl-10"
                autoComplete="off"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Senha</Label>
            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="password"
                name="password"
                maxLength={6}
                placeholder="Informe a senha"
                className="pl-10"
                autoComplete="off"
              />
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? "Consultando..." : "Consultar resultados"}
            <ArrowRight />
          </Button>
        </form>

        {state.result ? (
          <div className="grid gap-4 rounded-md border bg-muted/20 p-3 sm:p-4">
            <div className="grid gap-3 sm:flex sm:items-start sm:justify-between sm:gap-4">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-card-foreground">
                  {state.result.examName}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {state.result.clientName}
                </p>
              </div>
              {state.result.releasedAt ? (
                <span className="inline-flex w-fit shrink-0 items-center gap-2 rounded-md border bg-card px-2.5 py-1.5 text-xs text-muted-foreground">
                  <CalendarDays className="size-3.5" />
                  {formatDate(state.result.releasedAt)}
                </span>
              ) : null}
            </div>

            <div className="grid gap-2">
              {state.result.files.map((file, index) => (
                <Button
                  key={`${file.id}-${file.name}-${index}`}
                  variant="outline"
                  className="justify-between bg-card"
                  asChild
                >
                  <a href={file.url} target="_blank" rel="noreferrer">
                    <span className="flex min-w-0 items-center gap-2">
                      <FileText className="size-4 shrink-0 text-primary" />
                      <span className="truncate">{file.name}</span>
                    </span>
                    <Download />
                  </a>
                </Button>
              ))}
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}
