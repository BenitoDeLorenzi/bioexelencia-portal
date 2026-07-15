"use client";

import { type ReactNode, useMemo, useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { CalendarDays, ContactRound, Loader2, MapPin, Plus } from "lucide-react";
import { toast } from "sonner";

import { ResponsiveFormOverlay } from "@/components/admin/responsive-form-overlay";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

import { createClientRecord } from "./actions";
import type { ClientRecord } from "./clients-table";

type ClientFormValues = {
  fullName: string;
  document: string;
  phone: string;
  email: string;
  birthDate: string;
  zipCode: string;
  street: string;
  addressNumber: string;
  neighborhood: string;
  city: string;
  state: string;
};

type ViaCepResponse = {
  erro?: boolean;
  logradouro?: string;
  bairro?: string;
  localidade?: string;
  uf?: string;
};

export function ClientFormDialog({
  client,
  trigger,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
}: {
  client?: ClientRecord;
  trigger?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const isEditing = !!client;
  const isControlled = controlledOpen !== undefined;
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = controlledOnOpenChange ?? setInternalOpen;
  const [isPending, startTransition] = useTransition();
  const [isCepLoading, setIsCepLoading] = useState(false);
  const [isBirthDateCalendarOpen, setIsBirthDateCalendarOpen] = useState(false);
  const [lastZipCode, setLastZipCode] = useState("");
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    formState: { errors },
  } = useForm<ClientFormValues>({
    defaultValues: getClientFormDefaults(client),
  });
  const selectedState = useWatch({ control, name: "state" });
  const selectedBirthDate = useWatch({ control, name: "birthDate" });
  const selectedBirthDateAsDate = useMemo(
    () => parseBrazilianDateToDate(selectedBirthDate),
    [selectedBirthDate],
  );

  function onSubmit(values: ClientFormValues) {
    const formData = new FormData();

    if (client?.id) {
      formData.set("clientId", client.id);
    }

    Object.entries(values).forEach(([key, value]) => {
      formData.set(key, value);
    });

    startTransition(async () => {
      const result = await createClientRecord({}, formData);

      if (result.error) {
        toast.error(result.error);
      }

      if (result.success) {
        toast.success(result.success);
        reset();
        setOpen(false);
      }
    });
  }

  async function handleZipCodeChange(value: string) {
    const zipCode = onlyDigits(value);

    if (zipCode.length !== 8 || zipCode === lastZipCode) {
      return;
    }

    setLastZipCode(zipCode);
    setIsCepLoading(true);

    try {
      const response = await fetch(`https://viacep.com.br/ws/${zipCode}/json/`);
      const data = (await response.json()) as ViaCepResponse;

      if (!data.erro) {
        setValue("street", data.logradouro ?? "", { shouldDirty: true });
        setValue("neighborhood", data.bairro ?? "", { shouldDirty: true });
        setValue("city", data.localidade ?? "", { shouldDirty: true });
        setValue("state", data.uf ?? "", { shouldDirty: true });
      }
    } finally {
      setIsCepLoading(false);
    }
  }

  return (
    <ResponsiveFormOverlay
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (nextOpen && client) {
          reset(getClientFormDefaults(client));
        } else {
          reset(getClientFormDefaults(client));
          setLastZipCode("");
          setIsBirthDateCalendarOpen(false);
        }
      }}
      trigger={trigger}
      fallbackTrigger={
        !isControlled ? (
          <Button>
            <Plus />
            Novo cliente
          </Button>
        ) : undefined
      }
      title={isEditing ? "Editar cliente" : "Novo cliente"}
      icon={
        <span className="flex size-10 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <ContactRound className="size-5" />
        </span>
      }
      formId="client-form"
      isPending={isPending}
      submitLabel={isEditing ? "Salvar alteracoes" : "Salvar cliente"}
      contentClassName="max-w-5xl"
    >
        <form
          id="client-form"
          onSubmit={handleSubmit(onSubmit)}
          className="grid gap-4 px-3 py-4 sm:gap-5 sm:px-7 sm:py-2"
        >
          <div className="grid gap-4 lg:grid-cols-12">
            <FormField
              label="Nome"
              htmlFor="fullName"
              error={errors.fullName?.message}
              className="lg:col-span-5"
            >
              <Input
                id="fullName"
                placeholder="Nome completo"
                aria-invalid={!!errors.fullName}
                className={cn(errors.fullName && "border-destructive")}
                {...register("fullName", {
                  required: "Informe o nome do cliente.",
                })}
              />
            </FormField>

            <FormField
              label="CPF"
              htmlFor="document"
              error={errors.document?.message}
              className="lg:col-span-4"
            >
              <Input
                id="document"
                maxLength={14}
                placeholder="000.000.000-00"
                aria-invalid={!!errors.document}
                className={cn(errors.document && "border-destructive")}
                {...register("document", {
                  required: "Informe o CPF.",
                  validate: (value) =>
                    onlyDigits(value).length === 11 || "Informe um CPF valido.",
                  onChange: (event) => {
                    event.target.value = maskCpf(event.target.value);
                  },
                })}
              />
            </FormField>

            <FormField
              label="Data nascimento"
              htmlFor="birthDate"
              error={errors.birthDate?.message}
              className="lg:col-span-3"
            >
              <div className="flex gap-2">
                <Input
                  id="birthDate"
                  maxLength={10}
                  placeholder="dd/mm/aaaa"
                  aria-invalid={!!errors.birthDate}
                  className={cn(errors.birthDate && "border-destructive")}
                  {...register("birthDate", {
                    required: "Informe a data de nascimento.",
                    validate: (value) =>
                      isValidBrazilianDate(value) || "Informe uma data valida.",
                    onChange: (event) => {
                      event.target.value = maskDate(event.target.value);
                    },
                  })}
                />
                <Popover
                  open={isBirthDateCalendarOpen}
                  onOpenChange={setIsBirthDateCalendarOpen}
                >
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="shrink-0"
                      aria-label="Selecionar data de nascimento"
                    >
                      <CalendarDays />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="end" className="w-auto overflow-hidden p-0">
                    <Calendar
                      mode="single"
                      selected={selectedBirthDateAsDate}
                      defaultMonth={selectedBirthDateAsDate}
                      captionLayout="dropdown"
                      startMonth={new Date(1900, 0)}
                      endMonth={new Date()}
                      disabled={(date) => date > new Date()}
                      onSelect={(date) => {
                        if (date) {
                          setValue("birthDate", formatDateToBrazilian(date), {
                            shouldDirty: true,
                            shouldValidate: true,
                          });
                          setIsBirthDateCalendarOpen(false);
                        }
                      }}
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </FormField>
          </div>

          <div className="grid gap-4 lg:grid-cols-12">
            <FormField
              label="Telefone"
              htmlFor="phone"
              error={errors.phone?.message}
              className="lg:col-span-5"
            >
              <Input
                id="phone"
                maxLength={15}
                placeholder="(00) 00000-0000"
                aria-invalid={!!errors.phone}
                className={cn(errors.phone && "border-destructive")}
                {...register("phone", {
                  required: "Informe o telefone.",
                  validate: (value) =>
                    onlyDigits(value).length >= 10 || "Informe um telefone valido.",
                  onChange: (event) => {
                    event.target.value = maskPhone(event.target.value);
                  },
                })}
              />
            </FormField>

            <FormField
              label="E-mail"
              htmlFor="email"
              error={errors.email?.message}
              className="lg:col-span-7"
            >
              <Input
                id="email"
                type="email"
                placeholder="email@exemplo.com"
                aria-invalid={!!errors.email}
                className={cn(errors.email && "border-destructive")}
                {...register("email", {
                  pattern: {
                    value: /\S+@\S+\.\S+/,
                    message: "Informe um e-mail valido.",
                  },
                })}
              />
            </FormField>
          </div>

          <div className="grid gap-4 lg:grid-cols-12">
            <FormField label="CEP" htmlFor="zipCode" className="lg:col-span-4">
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="zipCode"
                  maxLength={9}
                  placeholder="00000-000"
                  className="pl-10"
                  {...register("zipCode", {
                    onChange: (event) => {
                      event.target.value = maskZipCode(event.target.value);
                      void handleZipCodeChange(event.target.value);
                    },
                  })}
                />
                {isCepLoading ? (
                  <Loader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
                ) : null}
              </div>
            </FormField>

            <FormField label="UF" htmlFor="state" className="lg:col-span-4">
              <Select
                value={selectedState || undefined}
                onValueChange={(value) =>
                  setValue("state", value, { shouldDirty: true })
                }
              >
                <SelectTrigger id="state">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {brazilianStates.map((state) => (
                    <SelectItem key={state.value} value={state.value}>
                      {state.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField label="Cidade" htmlFor="city" className="lg:col-span-4">
              <Input id="city" placeholder="Cidade" {...register("city")} />
            </FormField>
          </div>

          <div className="grid gap-4 lg:grid-cols-12">
            <FormField label="Bairro" htmlFor="neighborhood" className="lg:col-span-3">
              <Input id="neighborhood" placeholder="Bairro" {...register("neighborhood")} />
            </FormField>

            <FormField label="Endereco" htmlFor="street" className="lg:col-span-6">
              <Input id="street" placeholder="Rua, avenida ou logradouro" {...register("street")} />
            </FormField>

            <FormField label="Numero" htmlFor="addressNumber" className="lg:col-span-3">
              <Input id="addressNumber" placeholder="Numero" {...register("addressNumber")} />
            </FormField>
          </div>
        </form>
    </ResponsiveFormOverlay>
  );
}

function FormField({
  label,
  htmlFor,
  error,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("grid gap-2", className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}
    </div>
  );
}

function onlyDigits(value: string) {
  return value.replace(/\D/g, "");
}

function maskCpf(value: string) {
  return onlyDigits(value)
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

function maskPhone(value: string) {
  const digits = onlyDigits(value).slice(0, 11);

  if (digits.length <= 10) {
    return digits.replace(/(\d{2})(\d)/, "($1) $2").replace(/(\d{4})(\d)/, "$1-$2");
  }

  return digits.replace(/(\d{2})(\d)/, "($1) $2").replace(/(\d{5})(\d)/, "$1-$2");
}

function maskZipCode(value: string) {
  return onlyDigits(value).slice(0, 8).replace(/(\d{5})(\d)/, "$1-$2");
}

function maskDate(value: string) {
  return onlyDigits(value)
    .slice(0, 8)
    .replace(/(\d{2})(\d)/, "$1/$2")
    .replace(/(\d{2})(\d)/, "$1/$2");
}

function isValidBrazilianDate(value: string) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);

  if (!match) {
    return false;
  }

  const [, day, month, year] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));

  return (
    date.getFullYear() === Number(year) &&
    date.getMonth() === Number(month) - 1 &&
    date.getDate() === Number(day)
  );
}

function parseBrazilianDateToDate(value: string) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);

  if (!match) {
    return undefined;
  }

  const [, day, month, year] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));

  return Number.isNaN(date.getTime()) ? undefined : date;
}

function formatDateToBrazilian(date: Date) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

function getClientFormDefaults(client?: ClientRecord): ClientFormValues {
  return {
    fullName: client?.full_name ?? "",
    document: formatCpfForInput(client?.document ?? ""),
    phone: formatPhoneForInput(client?.phone ?? ""),
    email: client?.email ?? "",
    birthDate: formatDateFromIso(client?.birth_date ?? null),
    zipCode: maskZipCode(client?.zip_code ?? ""),
    street: client?.street ?? "",
    addressNumber: client?.address_number ?? "",
    neighborhood: client?.neighborhood ?? "",
    city: client?.city ?? "",
    state: client?.state ?? "",
  };
}

function formatCpfForInput(value: string) {
  return value ? maskCpf(value) : "";
}

function formatPhoneForInput(value: string) {
  return value ? maskPhone(value) : "";
}

function formatDateFromIso(value: string | null) {
  if (!value) {
    return "";
  }

  const [year, month, day] = value.split("-");

  return `${day}/${month}/${year}`;
}

const brazilianStates = [
  { value: "AC", label: "AC - Acre" },
  { value: "AL", label: "AL - Alagoas" },
  { value: "AP", label: "AP - Amapa" },
  { value: "AM", label: "AM - Amazonas" },
  { value: "BA", label: "BA - Bahia" },
  { value: "CE", label: "CE - Ceara" },
  { value: "DF", label: "DF - Distrito Federal" },
  { value: "ES", label: "ES - Espirito Santo" },
  { value: "GO", label: "GO - Goias" },
  { value: "MA", label: "MA - Maranhao" },
  { value: "MT", label: "MT - Mato Grosso" },
  { value: "MS", label: "MS - Mato Grosso do Sul" },
  { value: "MG", label: "MG - Minas Gerais" },
  { value: "PA", label: "PA - Para" },
  { value: "PB", label: "PB - Paraiba" },
  { value: "PR", label: "PR - Parana" },
  { value: "PE", label: "PE - Pernambuco" },
  { value: "PI", label: "PI - Piaui" },
  { value: "RJ", label: "RJ - Rio de Janeiro" },
  { value: "RN", label: "RN - Rio Grande do Norte" },
  { value: "RS", label: "RS - Rio Grande do Sul" },
  { value: "RO", label: "RO - Rondonia" },
  { value: "RR", label: "RR - Roraima" },
  { value: "SC", label: "SC - Santa Catarina" },
  { value: "SP", label: "SP - Sao Paulo" },
  { value: "SE", label: "SE - Sergipe" },
  { value: "TO", label: "TO - Tocantins" },
];
