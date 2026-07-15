"use client";

import { type ReactNode, useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { CheckCircle2, WalletCards } from "lucide-react";
import { toast } from "sonner";

import { ResponsiveFormOverlay } from "@/components/admin/responsive-form-overlay";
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

import { settleFinancialEntry } from "./actions";

type SettleEntryValues = {
  valorBaixado: string;
  dataPagamento: string;
  formaPagamento: string;
  observacoesBaixa: string;
};

export function SettleEntryDialog({
  entryId,
  entryType,
  entryDescription,
  entryValue,
  trigger,
  open,
  onOpenChange,
}: {
  entryId: string;
  entryType: "receita" | "despesa";
  entryDescription: string;
  entryValue: number;
  trigger?: ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [isPending, startTransition] = useTransition();
  const [internalKey, setInternalKey] = useState(0);
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    formState: { errors },
  } = useForm<SettleEntryValues>({
    defaultValues: getDefaults(entryValue),
  });
  const selectedPaymentMethod = useWatch({ control, name: "formaPagamento" });
  const status = entryType === "receita" ? "recebido" : "pago";
  const title = entryType === "receita" ? "Registrar recebimento" : "Registrar pagamento";

  function closeAndReset(nextOpen: boolean) {
    onOpenChange(nextOpen);

    if (!nextOpen) {
      reset(getDefaults(entryValue));
      setInternalKey((value) => value + 1);
    }
  }

  function onSubmit(values: SettleEntryValues) {
    const formData = new FormData();
    formData.set("entryId", entryId);
    formData.set("status", status);
    formData.set("valorBaixado", values.valorBaixado);
    formData.set("dataPagamento", values.dataPagamento);
    formData.set("formaPagamento", values.formaPagamento);
    formData.set("observacoesBaixa", values.observacoesBaixa);

    startTransition(async () => {
      const result = await settleFinancialEntry({}, formData);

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
      key={internalKey}
      open={open}
      onOpenChange={closeAndReset}
      trigger={trigger}
      title={title}
      icon={
        <span className="flex size-10 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <WalletCards className="size-5" />
        </span>
      }
      formId="settle-entry-form"
      isPending={isPending}
      submitLabel={entryType === "receita" ? "Registrar recebimento" : "Registrar pagamento"}
      contentClassName="max-w-xl"
    >
      <form
        id="settle-entry-form"
        onSubmit={handleSubmit(onSubmit)}
        className="grid gap-4 px-3 py-4 sm:px-7 sm:py-2"
      >
        <div className="rounded-md border bg-muted/30 px-4 py-3 text-sm">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
            <div>
              <p className="font-medium text-card-foreground">{entryDescription}</p>
              <p className="mt-1 text-muted-foreground">
                Valor original: {formatCurrency(entryValue)}
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Valor" htmlFor="valorBaixado" error={errors.valorBaixado?.message}>
            <Input
              id="valorBaixado"
              inputMode="decimal"
              aria-invalid={!!errors.valorBaixado}
              className={cn(errors.valorBaixado && "border-destructive")}
              {...register("valorBaixado", {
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

          <FormField label="Data" htmlFor="dataPagamento" error={errors.dataPagamento?.message}>
            <Input
              id="dataPagamento"
              type="date"
              aria-invalid={!!errors.dataPagamento}
              className={cn(errors.dataPagamento && "border-destructive")}
              {...register("dataPagamento", {
                required: "Informe a data.",
              })}
            />
          </FormField>
        </div>

        <FormField label="Forma de pagamento" htmlFor="formaPagamento">
          <Select
            value={selectedPaymentMethod || undefined}
            onValueChange={(value) =>
              setValue("formaPagamento", value, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
          >
            <SelectTrigger id="formaPagamento">
              <SelectValue placeholder="Selecionar" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="dinheiro">Dinheiro</SelectItem>
              <SelectItem value="pix">Pix</SelectItem>
              <SelectItem value="cartao_credito">Cartao de credito</SelectItem>
              <SelectItem value="cartao_debito">Cartao de debito</SelectItem>
              <SelectItem value="boleto">Boleto</SelectItem>
              <SelectItem value="transferencia">Transferencia</SelectItem>
              <SelectItem value="outro">Outro</SelectItem>
            </SelectContent>
          </Select>
        </FormField>

        <FormField label="Observacao" htmlFor="observacoesBaixa">
          <Input
            id="observacoesBaixa"
            placeholder="Desconto, ajuste ou observacao da baixa"
            {...register("observacoesBaixa")}
          />
        </FormField>
      </form>
    </ResponsiveFormOverlay>
  );
}

function getDefaults(entryValue: number): SettleEntryValues {
  return {
    valorBaixado: maskMoney(String(Math.round(entryValue * 100))),
    dataPagamento: new Date().toISOString().slice(0, 10),
    formaPagamento: "",
    observacoesBaixa: "",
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

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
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
