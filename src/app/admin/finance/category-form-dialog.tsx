"use client";

import { type ReactNode, useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Plus, Tags } from "lucide-react";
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

import { createFinancialCategory } from "./actions";

type CategoryFormValues = {
  nome: string;
  tipo: "receita" | "despesa";
  cor: string;
  ativo: "true" | "false";
};

const colorSuggestions = [
  "#3f5838",
  "#4f6f46",
  "#2f6f5e",
  "#28745f",
  "#2563eb",
  "#3f5f8a",
  "#5f4f8a",
  "#7a3d7a",
  "#8a7a3f",
  "#a16207",
  "#9f4b2f",
  "#ba3d3d",
];

export function CategoryFormDialog({
  trigger,
}: {
  trigger?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    formState: { errors },
  } = useForm<CategoryFormValues>({
    defaultValues: {
      nome: "",
      tipo: "receita",
      cor: "#3f5838",
      ativo: "true",
    },
  });
  const selectedType = useWatch({ control, name: "tipo" });
  const selectedColor = useWatch({ control, name: "cor" });
  const selectedActive = useWatch({ control, name: "ativo" });

  function closeAndReset(nextOpen: boolean) {
    setOpen(nextOpen);

    if (!nextOpen) {
      reset();
    }
  }

  function onSubmit(values: CategoryFormValues) {
    const formData = new FormData();
    formData.set("nome", values.nome);
    formData.set("tipo", values.tipo);
    formData.set("cor", values.cor);
    formData.set("ativo", values.ativo);

    startTransition(async () => {
      const result = await createFinancialCategory({}, formData);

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
        <Button>
          <Plus />
          Nova categoria
        </Button>
      }
      title="Nova categoria"
      icon={
        <span className="flex size-10 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <Tags className="size-5" />
        </span>
      }
      formId="category-form"
      isPending={isPending}
      submitLabel="Salvar categoria"
      contentClassName="max-w-xl"
    >
      <form
        id="category-form"
        onSubmit={handleSubmit(onSubmit)}
        className="grid gap-4 px-3 py-4 sm:px-7 sm:py-2"
      >
        <FormField label="Nome" htmlFor="nome" error={errors.nome?.message}>
          <Input
            id="nome"
            placeholder="Exames particulares"
            aria-invalid={!!errors.nome}
            className={cn(errors.nome && "border-destructive")}
            {...register("nome", {
              required: "Informe o nome da categoria.",
              minLength: {
                value: 3,
                message: "Informe pelo menos 3 caracteres.",
              },
            })}
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Tipo" htmlFor="tipo">
            <Select
              value={selectedType}
              onValueChange={(value) =>
                setValue("tipo", value as CategoryFormValues["tipo"], {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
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

          <FormField label="Status" htmlFor="ativo">
            <Select
              value={selectedActive}
              onValueChange={(value) =>
                setValue("ativo", value as CategoryFormValues["ativo"], {
                  shouldDirty: true,
                })
              }
            >
              <SelectTrigger id="ativo">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="true">Ativa</SelectItem>
                <SelectItem value="false">Inativa</SelectItem>
              </SelectContent>
            </Select>
          </FormField>
        </div>

        <FormField label="Cor" htmlFor="cor" error={errors.cor?.message}>
          <div className="flex gap-2">
            <Input
              id="cor"
              type="color"
              className="w-14 shrink-0 cursor-pointer p-1"
              aria-invalid={!!errors.cor}
              {...register("cor", {
                required: "Informe uma cor.",
                pattern: {
                  value: /^#[0-9a-fA-F]{6}$/,
                  message: "Informe uma cor valida.",
                },
              })}
            />
            <Input
              value={selectedColor}
              onChange={(event) =>
                setValue("cor", event.target.value, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              placeholder="#3f5838"
              className="font-mono"
            />
          </div>
          <div className="grid grid-cols-8 gap-2 sm:grid-cols-12">
            {colorSuggestions.map((color) => (
              <button
                key={color}
                type="button"
                className={cn(
                  "aspect-square w-full rounded-md border shadow-xs ring-offset-background transition hover:scale-105 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
                  selectedColor?.toLowerCase() === color.toLowerCase() &&
                    "ring-2 ring-ring ring-offset-2",
                )}
                style={{ backgroundColor: color }}
                aria-label={`Selecionar cor ${color}`}
                onClick={() =>
                  setValue("cor", color, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
              />
            ))}
          </div>
        </FormField>
      </form>
    </ResponsiveFormOverlay>
  );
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
