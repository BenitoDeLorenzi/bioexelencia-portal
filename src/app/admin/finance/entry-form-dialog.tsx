"use client";

import { type ReactNode, useMemo, useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { CalendarClock, ClipboardList, Plus, ReceiptText, WalletCards } from "lucide-react";
import { toast } from "sonner";

import { ResponsiveFormOverlay } from "@/components/admin/responsive-form-overlay";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

import { createFinancialEntry, updateFinancialEntry } from "./actions";

export type FinancialCategoryOption = {
  id: string;
  nome: string;
  tipo: "receita" | "despesa";
  cor: string;
};

export type FinancialEntryFormRecord = {
  id: string;
  tipo: "receita" | "despesa";
  categoria_id: string | null;
  recorrencia_id?: string | null;
  descricao: string;
  valor: number;
  data_competencia: string;
  data_vencimento: string | null;
  data_pagamento: string | null;
  valor_baixado?: number | null;
  status: "pendente" | "pago" | "recebido" | "vencido" | "cancelado";
  forma_pagamento:
    | "dinheiro"
    | "pix"
    | "cartao_credito"
    | "cartao_debito"
    | "boleto"
    | "transferencia"
    | "outro"
    | null;
  observacoes: string | null;
  observacoes_baixa?: string | null;
  competencia_recorrencia?: string | null;
};

type EntryFormValues = {
  tipo: "receita" | "despesa";
  categoriaId: string;
  descricao: string;
  valor: string;
  dataCompetencia: string;
  dataVencimento: string;
  observacoes: string;
  recorrente: "nao" | "sim";
  recorrenciaDuracao: "meses" | "ate_cancelar";
  quantidadeMeses: string;
  diaVencimento: string;
};

export function EntryFormDialog({
  categories,
  entry,
  trigger,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
}: {
  categories: FinancialCategoryOption[];
  entry?: FinancialEntryFormRecord;
  trigger?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const isEditing = !!entry;
  const isControlled = controlledOpen !== undefined;
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = controlledOnOpenChange ?? setInternalOpen;
  const [isPending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    formState: { errors },
  } = useForm<EntryFormValues>({
    defaultValues: getEntryFormDefaults(entry),
  });
  const selectedType = useWatch({ control, name: "tipo" });
  const selectedCategoryId = useWatch({ control, name: "categoriaId" });
  const selectedRecurring = useWatch({ control, name: "recorrente" });
  const selectedRecurrenceDuration = useWatch({ control, name: "recorrenciaDuracao" });
  const filteredCategories = useMemo(
    () => categories.filter((category) => category.tipo === selectedType),
    [categories, selectedType],
  );

  function closeAndReset(nextOpen: boolean) {
    setOpen(nextOpen);
    reset(getEntryFormDefaults(entry));
  }

  function onSubmit(values: EntryFormValues) {
    const formData = new FormData();

    if (entry?.id) {
      formData.set("entryId", entry.id);
    }

    Object.entries(values).forEach(([key, value]) => formData.set(key, value));

    startTransition(async () => {
      const result = isEditing
        ? await updateFinancialEntry({}, formData)
        : await createFinancialEntry({}, formData);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      if (result.success) {
        toast.success(result.success);
        closeAndReset(false);
      }
    });
  }

  return (
    <ResponsiveFormOverlay
      open={open}
      onOpenChange={closeAndReset}
      trigger={trigger}
      fallbackTrigger={
        !isControlled ? (
          <Button>
            <Plus />
            Novo lancamento
          </Button>
        ) : undefined
      }
      title={isEditing ? "Editar lancamento" : "Novo lancamento"}
      icon={
        <span className="flex size-10 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <ReceiptText className="size-5" />
        </span>
      }
      formId="entry-form"
      isPending={isPending}
      submitLabel={isEditing ? "Salvar alteracoes" : "Salvar lancamento"}
      contentClassName="max-w-3xl"
    >
      <form
        id="entry-form"
        onSubmit={handleSubmit(onSubmit)}
        className="grid gap-5 px-3 py-4 sm:px-7 sm:py-2"
      >
        <FormSection
          icon={<ClipboardList className="size-4" />}
          title="Classificacao"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Tipo" htmlFor="tipo">
              <Select
                value={selectedType}
                onValueChange={(value) => {
                  setValue("tipo", value as EntryFormValues["tipo"], {
                    shouldDirty: true,
                    shouldValidate: true,
                  });
                  setValue("categoriaId", "", { shouldDirty: true });
                }}
              >
                <SelectTrigger id="tipo">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="receita">Receita</SelectItem>
                  <SelectItem value="despesa">Despesa</SelectItem>
                </SelectContent>
              </Select>
            </FormField>

            <FormField label="Categoria" htmlFor="categoriaId">
              <Select
                value={selectedCategoryId || undefined}
                onValueChange={(value) =>
                  setValue("categoriaId", value, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
              >
                <SelectTrigger id="categoriaId">
                  <SelectValue placeholder="Selecionar categoria" />
                </SelectTrigger>
                <SelectContent>
                  {filteredCategories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </div>
        </FormSection>

        <FormSection icon={<WalletCards className="size-4" />} title="Lancamento">
          <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
            <FormField
              label="Descricao"
              htmlFor="descricao"
              error={errors.descricao?.message}
            >
              <Input
                id="descricao"
                placeholder="Ex: Recebimento de exame particular"
                aria-invalid={!!errors.descricao}
                className={cn(errors.descricao && "border-destructive")}
                {...register("descricao", {
                  required: "Informe a descricao.",
                })}
              />
            </FormField>

            <FormField label="Valor" htmlFor="valor" error={errors.valor?.message}>
              <Input
                id="valor"
                inputMode="decimal"
                placeholder="0,00"
                aria-invalid={!!errors.valor}
                className={cn(errors.valor && "border-destructive")}
                {...register("valor", {
                  required: "Informe o valor.",
                  validate: (value) =>
                    Number(value.replace(/\./g, "").replace(",", ".")) > 0 ||
                    "Informe um valor valido.",
                  onChange: (event) => {
                    event.target.value = maskMoney(event.target.value);
                  },
                })}
              />
            </FormField>
          </div>

          <FormField label="Observacoes" htmlFor="observacoes">
            <Input
              id="observacoes"
              placeholder="Informacoes adicionais"
              {...register("observacoes")}
            />
          </FormField>
        </FormSection>

        <FormSection icon={<CalendarClock className="size-4" />} title="Agenda">
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField
              label="Data lancamento"
              htmlFor="dataCompetencia"
              error={errors.dataCompetencia?.message}
            >
              <Input
                id="dataCompetencia"
                type="date"
                aria-invalid={!!errors.dataCompetencia}
                className={cn(errors.dataCompetencia && "border-destructive")}
                {...register("dataCompetencia", {
                  required: "Informe a data do lancamento.",
                })}
              />
            </FormField>

            <FormField label="Vencimento" htmlFor="dataVencimento">
              <Input id="dataVencimento" type="date" {...register("dataVencimento")} />
            </FormField>

            {!isEditing ? (
              <FormField label="Recorrencia" htmlFor="recorrente">
                <Select
                  value={selectedRecurring}
                  onValueChange={(value) =>
                    setValue("recorrente", value as EntryFormValues["recorrente"], {
                      shouldDirty: true,
                    })
                  }
                >
                  <SelectTrigger id="recorrente">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="nao">Lancamento unico</SelectItem>
                    <SelectItem value="sim">Recorrente</SelectItem>
                  </SelectContent>
                </Select>
              </FormField>
            ) : null}
          </div>

          {!isEditing && selectedRecurring === "sim" ? (
            <div className="mt-4 rounded-md border border-dashed bg-background p-3">
              <div className="grid gap-4 sm:grid-cols-3">
                <FormField label="Duracao" htmlFor="recorrenciaDuracao">
                  <Select
                    value={selectedRecurrenceDuration}
                    onValueChange={(value) =>
                      setValue(
                        "recorrenciaDuracao",
                        value as EntryFormValues["recorrenciaDuracao"],
                        { shouldDirty: true },
                      )
                    }
                  >
                    <SelectTrigger id="recorrenciaDuracao">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="meses">Por quantidade de meses</SelectItem>
                      <SelectItem value="ate_cancelar">Ate cancelar</SelectItem>
                    </SelectContent>
                  </Select>
                </FormField>

                {selectedRecurrenceDuration === "meses" ? (
                  <FormField
                    label="Quantidade de meses"
                    htmlFor="quantidadeMeses"
                    error={errors.quantidadeMeses?.message}
                  >
                    <Input
                      id="quantidadeMeses"
                      inputMode="numeric"
                      placeholder="Ex: 12"
                      aria-invalid={!!errors.quantidadeMeses}
                      className={cn(errors.quantidadeMeses && "border-destructive")}
                      {...register("quantidadeMeses", {
                        required: "Informe a quantidade.",
                        validate: (value) => {
                          const months = Number(value);

                          return (
                            (Number.isInteger(months) && months >= 1 && months <= 120) ||
                            "Informe entre 1 e 120 meses."
                          );
                        },
                      })}
                    />
                  </FormField>
                ) : null}

                <FormField
                  label="Dia de vencimento"
                  htmlFor="diaVencimento"
                  error={errors.diaVencimento?.message}
                >
                  <Input
                    id="diaVencimento"
                    inputMode="numeric"
                    placeholder="Ex: 10"
                    aria-invalid={!!errors.diaVencimento}
                    className={cn(errors.diaVencimento && "border-destructive")}
                    {...register("diaVencimento", {
                      required: "Informe o dia.",
                      validate: (value) => {
                        const day = Number(value);

                        return (
                          (Number.isInteger(day) && day >= 1 && day <= 31) ||
                          "Informe um dia valido."
                        );
                      },
                    })}
                  />
                </FormField>
              </div>

              <p className="mt-3 text-xs text-muted-foreground">
                Recorrencias ate cancelar geram os proximos 12 meses inicialmente.
              </p>
            </div>
          ) : null}
        </FormSection>

      </form>
    </ResponsiveFormOverlay>
  );
}

function getEntryFormDefaults(entry?: FinancialEntryFormRecord): EntryFormValues {
  return {
    tipo: entry?.tipo ?? "receita",
    categoriaId: entry?.categoria_id ?? "",
    descricao: entry?.descricao ?? "",
    valor: entry ? maskMoney(String(Math.round(entry.valor * 100))) : "",
    dataCompetencia: entry?.data_competencia ?? new Date().toISOString().slice(0, 10),
    dataVencimento: entry?.data_vencimento ?? "",
    observacoes: entry?.observacoes ?? "",
    recorrente: "nao",
    recorrenciaDuracao: "meses",
    quantidadeMeses: "12",
    diaVencimento: String(new Date().getDate()),
  };
}

function maskMoney(value: string) {
  const digits = value.replace(/\D/g, "");

  if (!digits) {
    return "";
  }

  const amount = Number(digits) / 100;

  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

function FormField({
  label,
  htmlFor,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}
    </div>
  );
}

function FormSection({
  icon,
  title,
  children,
}: {
  icon?: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-3">
      <div className="flex items-center gap-2 border-b pb-2">
        {icon ? (
          <span className="flex size-7 items-center justify-center rounded-md bg-muted text-muted-foreground">
            {icon}
          </span>
        ) : null}
        <h3 className="text-sm font-semibold text-card-foreground">{title}</h3>
      </div>
      <div className="grid gap-4">{children}</div>
    </section>
  );
}
