"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";

export type ClientFormState = {
  error?: string;
  success?: string;
};

export async function createClientRecord(
  _previousState: ClientFormState,
  formData: FormData,
): Promise<ClientFormState> {
  const fullName = String(formData.get("fullName") ?? "").trim();
  const clientId = optionalString(formData.get("clientId"));
  const document = onlyDigits(formData.get("document"));
  const phone = onlyDigits(formData.get("phone"));
  const email = optionalString(formData.get("email"));
  const birthDate = parseBrazilianDate(formData.get("birthDate"));
  const zipCode = onlyDigits(formData.get("zipCode"));
  const street = optionalString(formData.get("street"));
  const addressNumber = optionalString(formData.get("addressNumber"));
  const neighborhood = optionalString(formData.get("neighborhood"));
  const city = optionalString(formData.get("city"));
  const state = optionalString(formData.get("state"));

  if (!fullName || document.length !== 11 || phone.length < 10 || !birthDate) {
    return {
      error: "Preencha nome, CPF, telefone e data de nascimento.",
    };
  }

  const supabase = await createClient();

  const { data: existingClient, error: existingClientError } = await supabase
    .from("clients")
    .select("id")
    .eq("document", document)
    .maybeSingle();

  if (existingClientError) {
    return {
      error: "Nao foi possivel verificar se o CPF ja esta cadastrado.",
    };
  }

  if (existingClient && existingClient.id !== clientId) {
    return {
      error: "Ja existe um cliente cadastrado com este CPF.",
    };
  }

  const payload = {
    full_name: fullName,
    document,
    phone,
    email,
    birth_date: birthDate,
    zip_code: zipCode || null,
    street,
    address_number: addressNumber,
    complement: null,
    neighborhood,
    city,
    state,
  };

  if (clientId) {
    const { error } = await supabase
      .from("clients")
      .update(payload)
      .eq("id", clientId);

    if (error) {
      return {
        error:
          error.code === "23505"
            ? "Ja existe outro cliente cadastrado com este CPF."
            : "Nao foi possivel atualizar o cliente.",
      };
    }

    revalidatePath("/admin/clients");

    return {
      success: "Cliente atualizado com sucesso.",
    };
  }

  const { error } = await supabase.from("clients").insert(payload);

  if (error) {
    return {
      error:
        error.code === "23505"
          ? "Ja existe um cliente cadastrado com este CPF."
          : "Nao foi possivel cadastrar o cliente.",
    };
  }

  revalidatePath("/admin/clients");

  return {
    success: "Cliente cadastrado com sucesso.",
  };
}

export async function deleteClientRecord(clientId: string): Promise<ClientFormState> {
  if (!clientId) {
    return {
      error: "Cliente invalido.",
    };
  }

  const supabase = await createClient();

  const { count, error: countError } = await supabase
    .from("exam_results")
    .select("id", { count: "exact", head: true })
    .eq("client_id", clientId);

  if (countError) {
    return {
      error: "Nao foi possivel verificar os resultados vinculados.",
    };
  }

  if ((count ?? 0) > 0) {
    return {
      error: "Este cliente possui resultados vinculados e nao pode ser excluido.",
    };
  }

  const { error } = await supabase.from("clients").delete().eq("id", clientId);

  if (error) {
    return {
      error: "Nao foi possivel excluir o cliente.",
    };
  }

  revalidatePath("/admin/clients");

  return {
    success: "Cliente excluido com sucesso.",
  };
}

function optionalString(value: FormDataEntryValue | null) {
  const text = String(value ?? "").trim();

  return text || null;
}

function onlyDigits(value: FormDataEntryValue | null) {
  return String(value ?? "").replace(/\D/g, "");
}

function parseBrazilianDate(value: FormDataEntryValue | null) {
  const text = String(value ?? "").trim();
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);

  if (!match) {
    return "";
  }

  const [, day, month, year] = match;

  return `${year}-${month}-${day}`;
}
