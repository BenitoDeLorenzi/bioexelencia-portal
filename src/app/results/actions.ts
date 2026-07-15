"use server";

import { createHash } from "crypto";

import { createClient } from "@/lib/supabase/server";

type PublicResultRow = {
  result_id: string;
  protocol: string;
  exam_name: string;
  released_at: string | null;
  client_name: string;
  file_id: string;
  file_name: string;
  file_path: string;
};

export type PublicResultFile = {
  id: string;
  name: string;
  url: string;
};

export type PublicResultData = {
  clientName: string;
  examName: string;
  protocol: string;
  releasedAt: string | null;
  files: PublicResultFile[];
};

export type PublicResultState = {
  error?: string;
  result?: PublicResultData;
};

export async function consultResult(
  _previousState: PublicResultState,
  formData: FormData,
): Promise<PublicResultState> {
  const protocol = normalizeCredential(formData.get("protocol"));
  const password = normalizeCredential(formData.get("password"));

  if (!protocol || !password) {
    return {
      error: "Informe protocolo e senha.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_public_result", {
    p_protocol: protocol,
    p_password_hash: hashPassword(password),
  } as never);

  if (error) {
    return {
      error: "Nao foi possivel consultar o resultado.",
    };
  }

  const rows = (data ?? []) as PublicResultRow[];

  if (!rows.length) {
    return {
      error: "Protocolo ou senha invalidos.",
    };
  }

  const files = await Promise.all(
    rows.map(async (file) => {
      const { data: signedUrlData } = await supabase.storage
        .from("result-files")
        .createSignedUrl(file.file_path, 60 * 10);

      return {
        id: file.file_id,
        name: file.file_name,
        url: signedUrlData?.signedUrl ?? "",
      };
    }),
  );

  const availableFiles = files.filter((file) => file.url);

  if (!availableFiles.length) {
    return {
      error: "Resultado localizado, mas nenhum PDF esta disponivel.",
    };
  }

  return {
    result: {
      clientName: rows[0].client_name,
      examName: rows[0].exam_name,
      protocol: rows[0].protocol,
      releasedAt: rows[0].released_at,
      files: availableFiles,
    },
  };
}

function normalizeCredential(value: FormDataEntryValue | null) {
  return String(value ?? "").trim().toLowerCase();
}

function hashPassword(password: string) {
  return createHash("sha256").update(password).digest("hex");
}
