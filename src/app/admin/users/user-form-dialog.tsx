"use client";

import { type ReactNode, useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Plus, UserRound } from "lucide-react";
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

import { createSystemUser, updateSystemUser } from "./actions";

export type UserRecord = {
  id: string;
  email: string | null;
  full_name: string;
  role: "admin" | "staff";
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
};

type UserFormValues = {
  fullName: string;
  email: string;
  password: string;
  role: "admin" | "staff";
  status: "active" | "inactive";
};

export function UserFormDialog({
  user,
  trigger,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
}: {
  user?: UserRecord;
  trigger?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const isEditing = !!user;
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
  } = useForm<UserFormValues>({
    defaultValues: getUserFormDefaults(user),
  });
  const selectedRole = useWatch({ control, name: "role" });
  const selectedStatus = useWatch({ control, name: "status" });

  function closeAndReset(nextOpen: boolean) {
    setOpen(nextOpen);
    reset(getUserFormDefaults(user));
  }

  function onSubmit(values: UserFormValues) {
    const formData = new FormData();

    if (user?.id) {
      formData.set("userId", user.id);
    }

    Object.entries(values).forEach(([key, value]) => formData.set(key, value));

    startTransition(async () => {
      const result = isEditing
        ? await updateSystemUser({}, formData)
        : await createSystemUser({}, formData);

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
            Novo usuario
          </Button>
        ) : undefined
      }
      title={isEditing ? "Editar usuario" : "Novo usuario"}
      icon={
        <span className="flex size-10 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <UserRound className="size-5" />
        </span>
      }
      formId="user-form"
      isPending={isPending}
      submitLabel={isEditing ? "Salvar alteracoes" : "Criar usuario"}
      pendingLabel={isEditing ? "Salvando..." : "Criando..."}
      contentClassName="max-w-2xl"
    >
      <form
        id="user-form"
        onSubmit={handleSubmit(onSubmit)}
        className="grid gap-4 px-3 py-4 sm:px-7 sm:py-2"
      >
        <FormField label="Nome" htmlFor="fullName" error={errors.fullName?.message}>
          <Input
            id="fullName"
            aria-invalid={!!errors.fullName}
            className={cn(errors.fullName && "border-destructive")}
            {...register("fullName", {
              required: "Informe o nome.",
            })}
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="E-mail" htmlFor="email" error={errors.email?.message}>
            <Input
              id="email"
              type="email"
              disabled={isEditing}
              aria-invalid={!!errors.email}
              className={cn(errors.email && "border-destructive")}
              {...register("email", {
                required: !isEditing ? "Informe o e-mail." : false,
              })}
            />
          </FormField>

          {!isEditing ? (
            <FormField label="Senha temporaria" htmlFor="password" error={errors.password?.message}>
              <Input
                id="password"
                type="text"
                aria-invalid={!!errors.password}
                className={cn(errors.password && "border-destructive")}
                {...register("password", {
                  required: "Informe a senha temporaria.",
                  minLength: {
                    value: 8,
                    message: "Use pelo menos 8 caracteres.",
                  },
                })}
              />
            </FormField>
          ) : (
            <FormField label="Status" htmlFor="status">
              <Select
                value={selectedStatus}
                onValueChange={(value) =>
                  setValue("status", value as UserFormValues["status"], {
                    shouldDirty: true,
                  })
                }
              >
                <SelectTrigger id="status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Ativo</SelectItem>
                  <SelectItem value="inactive">Inativo</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
          )}
        </div>

        <FormField label="Perfil" htmlFor="role">
          <Select
            value={selectedRole}
            onValueChange={(value) =>
              setValue("role", value as UserFormValues["role"], {
                shouldDirty: true,
              })
            }
          >
            <SelectTrigger id="role">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="admin">Administrador</SelectItem>
              <SelectItem value="staff">Atendimento</SelectItem>
            </SelectContent>
          </Select>
        </FormField>
      </form>
    </ResponsiveFormOverlay>
  );
}

function getUserFormDefaults(user?: UserRecord): UserFormValues {
  return {
    fullName: user?.full_name ?? "",
    email: user?.email ?? "",
    password: "",
    role: user?.role ?? "staff",
    status: user?.status ?? "active",
  };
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
