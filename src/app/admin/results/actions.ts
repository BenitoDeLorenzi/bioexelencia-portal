"use server";

import { createHash, randomUUID } from "crypto";
import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

export type ResultFormState = {
  error?: string;
  success?: string;
};

type ResultUpdate = Database["public"]["Tables"]["exam_results"]["Update"];

export async function createResult(
  _previousState: ResultFormState,
  formData: FormData,
): Promise<ResultFormState> {
  const clientId = String(formData.get("clientId") ?? "").trim();
  const examName = String(formData.get("examName") ?? "").trim();
  const protocol = normalizeCredential(formData.get("protocol"));
  const password = normalizeCredential(formData.get("password"));
  const collectedAt = optionalDate(formData.get("collectedAt"));
  const releasedAt = optionalDate(formData.get("releasedAt"));
  const files = getPdfFiles(formData);
  const hasFiles = files.length > 0;

  if (!clientId || !examName || !protocol || !password) {
    return {
      error: "Preencha cliente, exame, protocolo e senha.",
    };
  }

  if (!isAlphaNumericCredential(protocol, 10) || !isAlphaNumericCredential(password, 6)) {
    return {
      error: "Protocolo deve ter 10 caracteres e senha deve ter 6 caracteres alfanumericos.",
    };
  }

  const supabase = await createClient();

  const { data: client, error: clientError } = await supabase
    .from("clients")
    .select("id")
    .eq("id", clientId)
    .single();

  if (clientError || !client) {
    return {
      error: "Selecione um cliente cadastrado.",
    };
  }

  const { data: result, error: resultError } = await supabase
    .from("exam_results")
    .insert({
      client_id: client.id,
      protocol,
      access_password: password,
      access_password_hash: hashPassword(password),
      exam_name: examName,
      status: "pending",
      collected_at: collectedAt,
      released_at: null,
    })
    .select("id")
    .single();

  if (resultError || !result) {
    return {
      error: getResultInsertErrorMessage(resultError),
    };
  }

  if (hasFiles) {
    const uploadResult = await uploadResultFiles({
      supabase,
      resultId: result.id,
      protocol,
      files,
      releasedAt,
    });

    if (uploadResult.error) {
      revalidatePath("/admin/results");

      return {
        error: uploadResult.error,
      };
    }
  }

  revalidatePath("/admin/results");

  return {
    success: hasFiles
      ? "Resultado cadastrado e liberado com sucesso."
      : "Resultado cadastrado como pendente.",
  };
}

export async function updateResult(
  _previousState: ResultFormState,
  formData: FormData,
): Promise<ResultFormState> {
  const resultId = String(formData.get("resultId") ?? "").trim();
  const clientId = String(formData.get("clientId") ?? "").trim();
  const examName = String(formData.get("examName") ?? "").trim();
  const protocol = normalizeCredential(formData.get("protocol"));
  const password = normalizeCredential(formData.get("password"));
  const collectedAt = optionalDate(formData.get("collectedAt"));
  const releasedAt = optionalDate(formData.get("releasedAt"));
  const files = getPdfFiles(formData);
  const hasFiles = files.length > 0;

  if (!resultId || !clientId || !examName || !protocol) {
    return {
      error: "Preencha cliente, exame e protocolo.",
    };
  }

  if (!isAlphaNumericCredential(protocol, 10)) {
    return {
      error: "Protocolo deve ter 10 caracteres alfanumericos.",
    };
  }

  if (password && !isAlphaNumericCredential(password, 6)) {
    return {
      error: "Senha deve ter 6 caracteres alfanumericos.",
    };
  }

  const supabase = await createClient();

  const { data: client, error: clientError } = await supabase
    .from("clients")
    .select("id")
    .eq("id", clientId)
    .single();

  if (clientError || !client) {
    return {
      error: "Selecione um cliente cadastrado.",
    };
  }

  const payload: ResultUpdate = {
    client_id: client.id,
    exam_name: examName,
    protocol,
    collected_at: collectedAt,
  };

  if (password) {
    payload.access_password = password;
    payload.access_password_hash = hashPassword(password);
  }

  if (releasedAt) {
    payload.released_at = releasedAt;
  }

  const { error: updateError } = await supabase
    .from("exam_results")
    .update(payload)
    .eq("id", resultId);

  if (updateError) {
    return {
      error:
        updateError.code === "23505"
          ? "Ja existe um resultado cadastrado com este protocolo."
          : "Nao foi possivel atualizar o resultado.",
    };
  }

  if (hasFiles) {
    const uploadResult = await uploadResultFiles({
      supabase,
      resultId,
      protocol,
      files,
      releasedAt,
    });

    if (uploadResult.error) {
      revalidatePath("/admin/results");

      return {
        error: uploadResult.error,
      };
    }
  }

  revalidatePath("/admin/results");

  return {
    success: hasFiles
      ? "Resultado atualizado e liberado com sucesso."
      : "Resultado atualizado com sucesso.",
  };
}

export async function archiveResult(resultId: string): Promise<ResultFormState> {
  if (!resultId) {
    return {
      error: "Resultado invalido.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("exam_results")
    .update({ status: "archived" })
    .eq("id", resultId);

  if (error) {
    return {
      error: "Nao foi possivel arquivar o resultado.",
    };
  }

  revalidatePath("/admin/results");

  return {
    success: "Resultado arquivado com sucesso.",
  };
}

export async function reactivateResult(resultId: string): Promise<ResultFormState> {
  if (!resultId) {
    return {
      error: "Resultado invalido.",
    };
  }

  const supabase = await createClient();
  const { count, error: countError } = await supabase
    .from("result_files")
    .select("id", { count: "exact", head: true })
    .eq("exam_result_id", resultId);

  if (countError) {
    return {
      error: "Nao foi possivel verificar os arquivos do resultado.",
    };
  }

  const { error } = await supabase
    .from("exam_results")
    .update({ status: (count ?? 0) > 0 ? "released" : "pending" })
    .eq("id", resultId);

  if (error) {
    return {
      error: "Nao foi possivel reativar o resultado.",
    };
  }

  revalidatePath("/admin/results");

  return {
    success: "Resultado reativado com sucesso.",
  };
}

export async function attachResultFile(
  _previousState: ResultFormState,
  formData: FormData,
): Promise<ResultFormState> {
  const resultId = String(formData.get("resultId") ?? "").trim();
  const protocol = normalizeCredential(formData.get("protocol"));
  const releasedAt = optionalDate(formData.get("releasedAt"));
  const files = getPdfFiles(formData);

  if (!resultId || !protocol || !files.length) {
    return {
      error: "Selecione pelo menos um arquivo PDF para anexar.",
    };
  }

  const supabase = await createClient();
  const uploadResult = await uploadResultFiles({
    supabase,
    resultId,
    protocol,
    files,
    releasedAt,
  });

  if (uploadResult.error) {
    return {
      error: uploadResult.error,
    };
  }

  revalidatePath("/admin/results");

  return {
    success: files.length > 1
      ? "PDFs anexados e resultado liberado com sucesso."
      : "PDF anexado e resultado liberado com sucesso.",
  };
}

export async function deleteResultFile({
  resultId,
  fileId,
  filePath,
}: {
  resultId: string;
  fileId: string;
  filePath: string;
}): Promise<ResultFormState> {
  if (!resultId || !fileId || !filePath) {
    return {
      error: "Arquivo invalido.",
    };
  }

  const supabase = await createClient();
  const { error: storageError } = await supabase.storage
    .from("result-files")
    .remove([filePath]);

  if (storageError) {
    return {
      error: "Nao foi possivel remover o arquivo do storage.",
    };
  }

  const { error: deleteError } = await supabase
    .from("result_files")
    .delete()
    .eq("id", fileId);

  if (deleteError) {
    return {
      error: "Nao foi possivel remover o vinculo do arquivo.",
    };
  }

  const { count, error: countError } = await supabase
    .from("result_files")
    .select("id", { count: "exact", head: true })
    .eq("exam_result_id", resultId);

  if (countError) {
    return {
      error: "Arquivo removido, mas nao foi possivel atualizar o status do resultado.",
    };
  }

  if ((count ?? 0) === 0) {
    const { error: statusError } = await supabase
      .from("exam_results")
      .update({
        status: "pending",
        released_at: null,
      })
      .eq("id", resultId);

    if (statusError) {
      return {
        error: "Arquivo removido, mas nao foi possivel marcar o resultado como pendente.",
      };
    }
  }

  revalidatePath("/admin/results");

  return {
    success: "PDF removido com sucesso.",
  };
}

export async function getResultFileSignedUrl({
  resultId,
  filePath,
}: {
  resultId: string;
  filePath: string;
}): Promise<ResultFormState & { url?: string }> {
  if (!resultId || !filePath) {
    return {
      error: "Arquivo invalido.",
    };
  }

  const supabase = await createClient();
  const { data: file, error: fileError } = await supabase
    .from("result_files")
    .select("id")
    .eq("exam_result_id", resultId)
    .eq("file_path", filePath)
    .single();

  if (fileError || !file) {
    return {
      error: "Arquivo nao encontrado.",
    };
  }

  const { data, error } = await supabase.storage
    .from("result-files")
    .createSignedUrl(filePath, 60 * 10);

  if (error || !data?.signedUrl) {
    return {
      error: "Nao foi possivel abrir o PDF.",
    };
  }

  return {
    url: data.signedUrl,
  };
}

export async function deleteResult(resultId: string): Promise<ResultFormState> {
  if (!resultId) {
    return {
      error: "Resultado invalido.",
    };
  }

  const supabase = await createClient();
  const { data: files, error: filesError } = await supabase
    .from("result_files")
    .select("file_path")
    .eq("exam_result_id", resultId);

  if (filesError) {
    return {
      error: "Nao foi possivel localizar os arquivos do resultado.",
    };
  }

  const filePaths = (files ?? []).map((file) => file.file_path).filter(Boolean);

  if (filePaths.length) {
    const { error: storageError } = await supabase.storage
      .from("result-files")
      .remove(filePaths);

    if (storageError) {
      return {
        error: "Nao foi possivel remover os arquivos do resultado.",
      };
    }
  }

  const { error } = await supabase.from("exam_results").delete().eq("id", resultId);

  if (error) {
    return {
      error: "Nao foi possivel excluir o resultado.",
    };
  }

  revalidatePath("/admin/results");

  return {
    success: "Resultado excluido com sucesso.",
  };
}

function hashPassword(password: string) {
  return createHash("sha256").update(password).digest("hex");
}

function normalizeCredential(value: FormDataEntryValue | null) {
  return String(value ?? "").trim().toLowerCase();
}

function isAlphaNumericCredential(value: string, length: number) {
  return new RegExp(`^[a-z0-9]{${length}}$`).test(value);
}

function getResultInsertErrorMessage(error: { code?: string; message?: string } | null) {
  if (error?.code === "23505") {
    return "Ja existe um resultado cadastrado com este protocolo.";
  }

  if (error?.message?.includes("access_password")) {
    return "A coluna access_password ainda nao existe no Supabase. Rode a migration 003_result_access_password.sql.";
  }

  return error?.message
    ? `Nao foi possivel cadastrar o resultado: ${error.message}`
    : "Nao foi possivel cadastrar o resultado.";
}

function optionalDate(value: FormDataEntryValue | null) {
  const text = String(value ?? "").trim();

  return text ? new Date(text).toISOString() : null;
}

function getFileExtension(fileName: string) {
  const extension = fileName.includes(".") ? fileName.slice(fileName.lastIndexOf(".")) : "";

  return extension || ".pdf";
}

function getPdfFiles(formData: FormData) {
  return [...formData.getAll("files"), formData.get("file")]
    .filter((file): file is File => file instanceof File && file.size > 0)
    .filter((file) => !file.type || file.type === "application/pdf");
}

async function uploadResultFiles({
  supabase,
  resultId,
  protocol,
  files,
  releasedAt,
}: {
  supabase: Awaited<ReturnType<typeof createClient>>;
  resultId: string;
  protocol: string;
  files: File[];
  releasedAt: string | null;
}): Promise<ResultFormState> {
  const records = [];

  for (const file of files) {
    const extension = getFileExtension(file.name);
    const fileName = `${protocol}-${randomUUID()}${extension}`;
    const filePath = `${resultId}/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from("result-files")
      .upload(filePath, file, {
        contentType: file.type || "application/pdf",
        upsert: false,
      });

    if (uploadError) {
      return {
        error: "Nao foi possivel enviar um dos arquivos PDF.",
      };
    }

    records.push({
      exam_result_id: resultId,
      file_path: filePath,
      file_name: file.name,
    });
  }

  const { error: fileError } = await supabase.from("result_files").insert(records);

  if (fileError) {
    return {
      error: "Arquivo enviado, mas nao foi possivel vincula-lo ao resultado.",
    };
  }

  const { error: releaseError } = await supabase
    .from("exam_results")
    .update({
      status: "released",
      released_at: releasedAt ?? new Date().toISOString(),
    })
    .eq("id", resultId);

  if (releaseError) {
    return {
      error: "Arquivo vinculado, mas nao foi possivel liberar o resultado.",
    };
  }

  return {
    success: "Arquivo enviado com sucesso.",
  };
}
