"use server";

import { revalidatePath } from "next/cache";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

export type UserFormState = {
  error?: string;
  success?: string;
};

type UserRole = "admin" | "staff";
type UserStatus = "active" | "inactive";

export async function createSystemUser(
  _previousState: UserFormState,
  formData: FormData,
): Promise<UserFormState> {
  const fullName = String(formData.get("fullName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "").trim();
  const role = String(formData.get("role") ?? "staff").trim();

  if (!fullName || !email || !password || !isValidRole(role)) {
    return {
      error: "Preencha nome, e-mail, senha e perfil.",
    };
  }

  if (password.length < 8) {
    return {
      error: "A senha precisa ter pelo menos 8 caracteres.",
    };
  }

  const adminClient = createAdminClient();

  if (!adminClient) {
    return {
      error:
        "Configure SUPABASE_SERVICE_ROLE_KEY no .env.local para criar usuarios.",
    };
  }

  const { data: authData, error: authError } =
    await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
      },
    });

  if (authError || !authData.user) {
    return {
      error:
        authError?.message === "User already registered"
          ? "Ja existe um usuario com este e-mail."
          : "Nao foi possivel criar o usuario.",
    };
  }

  const { error: profileError } = await adminClient.from("profiles").upsert({
    id: authData.user.id,
    email,
    full_name: fullName,
    role,
    status: "active",
    updated_at: new Date().toISOString(),
  });

  if (profileError) {
    return {
      error: "Usuario criado, mas nao foi possivel salvar o perfil.",
    };
  }

  revalidatePath("/admin/users");

  return {
    success: "Usuario criado com sucesso.",
  };
}

export async function updateSystemUser(
  _previousState: UserFormState,
  formData: FormData,
): Promise<UserFormState> {
  const userId = String(formData.get("userId") ?? "").trim();
  const fullName = String(formData.get("fullName") ?? "").trim();
  const role = String(formData.get("role") ?? "").trim();
  const status = String(formData.get("status") ?? "").trim();

  if (!userId || !fullName || !isValidRole(role) || !isValidStatus(status)) {
    return {
      error: "Preencha os dados do usuario corretamente.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: fullName,
      role,
      status,
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId);

  if (error) {
    return {
      error: "Nao foi possivel atualizar o usuario.",
    };
  }

  revalidatePath("/admin/users");

  return {
    success: "Usuario atualizado com sucesso.",
  };
}

export async function updateSystemUserStatus({
  userId,
  status,
}: {
  userId: string;
  status: UserStatus;
}): Promise<UserFormState> {
  if (!userId || !isValidStatus(status)) {
    return {
      error: "Usuario invalido.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      status,
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId);

  if (error) {
    return {
      error: "Nao foi possivel alterar o status do usuario.",
    };
  }

  revalidatePath("/admin/users");

  return {
    success:
      status === "active"
        ? "Usuario ativado com sucesso."
        : "Usuario desativado com sucesso.",
  };
}

function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    return null;
  }

  return createSupabaseClient<Database>(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

function isValidRole(value: string): value is UserRole {
  return value === "admin" || value === "staff";
}

function isValidStatus(value: string): value is UserStatus {
  return value === "active" || value === "inactive";
}
