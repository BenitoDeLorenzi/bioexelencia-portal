"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";

export type FinancialCategoryFormState = {
  error?: string;
  success?: string;
};

type RecurrenceCancelScope = "current" | "current_and_next" | "all";
type RecurrenceDeleteScope = "current" | "current_and_next_canceled" | "all_canceled";

type EntryPayload = {
  tipo: "receita" | "despesa";
  categoria_id: string | null;
  descricao: string;
  valor: number;
  data_competencia: string;
  data_vencimento: string | null;
  data_pagamento: string | null;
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
};

export async function createFinancialCategory(
  _previousState: FinancialCategoryFormState,
  formData: FormData,
): Promise<FinancialCategoryFormState> {
  const nome = String(formData.get("nome") ?? "").trim();
  const tipo = String(formData.get("tipo") ?? "").trim();
  const cor = String(formData.get("cor") ?? "").trim() || "#3f5838";
  const ativo = String(formData.get("ativo") ?? "true") === "true";

  if (!nome || !["receita", "despesa"].includes(tipo)) {
    return {
      error: "Preencha o nome e o tipo da categoria.",
    };
  }

  if (!/^#[0-9a-fA-F]{6}$/.test(cor)) {
    return {
      error: "Informe uma cor valida.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("financial_categories").insert({
    nome,
    tipo: tipo as "receita" | "despesa",
    cor,
    ativo,
    padrao: false,
  });

  if (error) {
    return {
      error:
        error.code === "23505"
          ? "Ja existe uma categoria com este nome e tipo."
          : "Nao foi possivel criar a categoria.",
    };
  }

  revalidatePath("/admin/finance/categories");

  return {
    success: "Categoria criada com sucesso.",
  };
}

export async function deleteFinancialCategory(
  categoryId: string,
): Promise<FinancialCategoryFormState> {
  if (!categoryId) {
    return {
      error: "Categoria invalida.",
    };
  }

  const supabase = await createClient();
  const { data: category, error: categoryError } = await supabase
    .from("financial_categories")
    .select("id, padrao")
    .eq("id", categoryId)
    .single();

  if (categoryError || !category) {
    return {
      error: "Categoria nao encontrada.",
    };
  }

  if (category.padrao) {
    return {
      error: "Categorias padrao nao podem ser excluidas.",
    };
  }

  const { error } = await supabase
    .from("financial_categories")
    .delete()
    .eq("id", categoryId)
    .eq("padrao", false);

  if (error) {
    return {
      error: "Nao foi possivel excluir a categoria.",
    };
  }

  revalidatePath("/admin/finance/categories");

  return {
    success: "Categoria excluida com sucesso.",
  };
}

export async function createFinancialEntry(
  _previousState: FinancialCategoryFormState,
  formData: FormData,
): Promise<FinancialCategoryFormState> {
  const payloadResult = await getEntryPayload(formData);

  if ("error" in payloadResult) {
    return { error: payloadResult.error };
  }

  const payload = payloadResult.payload;
  const supabase = await createClient();
  const isRecurring = String(formData.get("recorrente") ?? "nao") === "sim";

  if (isRecurring) {
    const recurrenceDuration = String(formData.get("recorrenciaDuracao") ?? "meses");
    const quantityMonths = Number(formData.get("quantidadeMeses") ?? 0);
    const dueDay = Number(formData.get("diaVencimento") ?? 0);
    const monthsToGenerate =
      recurrenceDuration === "ate_cancelar" ? 12 : Math.max(1, quantityMonths);

    if (
      !Number.isInteger(dueDay) ||
      dueDay < 1 ||
      dueDay > 31 ||
      monthsToGenerate < 1 ||
      monthsToGenerate > 120
    ) {
      return {
        error: "Informe dia de vencimento e duracao validos para a recorrencia.",
      };
    }

    const { data: recurrence, error: recurrenceError } = await supabase
      .from("financial_recurrences")
      .insert({
        tipo: payload.tipo,
        categoria_id: payload.categoria_id,
        descricao: payload.descricao,
        valor: payload.valor,
        dia_vencimento: dueDay,
        data_inicio: payload.data_competencia,
        data_fim:
          recurrenceDuration === "ate_cancelar"
            ? null
            : getRecurringDueDate(
                payload.data_competencia,
                dueDay,
                monthsToGenerate - 1,
              ),
        quantidade_meses:
          recurrenceDuration === "ate_cancelar" ? null : monthsToGenerate,
        recorrente_ate_cancelar: recurrenceDuration === "ate_cancelar",
        forma_pagamento: payload.forma_pagamento,
        observacoes: payload.observacoes,
      })
      .select("id")
      .single();

    if (recurrenceError || !recurrence) {
      return {
        error: "Nao foi possivel criar a recorrencia.",
      };
    }

    const entries = Array.from({ length: monthsToGenerate }, (_, index) => {
      const dueDate = getRecurringDueDate(
        payload.data_competencia,
        dueDay,
        index,
      );
      const competenceDate = getRecurringCompetenceDate(
        payload.data_competencia,
        index,
      );

      return {
        ...payload,
        recorrencia_id: recurrence.id,
        data_competencia: competenceDate,
        data_vencimento: dueDate,
        competencia_recorrencia: competenceDate,
        status: "pendente" as const,
        data_pagamento: null,
        valor_baixado: null,
        observacoes_baixa: null,
      };
    });

    const { error: entriesError } = await supabase
      .from("financial_entries")
      .insert(entries);

    if (entriesError) {
      return {
        error: "A recorrencia foi criada, mas nao foi possivel gerar os lancamentos.",
      };
    }

    revalidateFinanceEntries();

    return {
      success: "Recorrencia criada e lancamentos gerados com sucesso.",
    };
  }

  const { error } = await supabase.from("financial_entries").insert(payload);

  if (error) {
    return {
      error: "Nao foi possivel criar o lancamento.",
    };
  }

  revalidateFinanceEntries();

  return {
    success: "Lancamento criado com sucesso.",
  };
}

export async function updateFinancialEntry(
  _previousState: FinancialCategoryFormState,
  formData: FormData,
): Promise<FinancialCategoryFormState> {
  const entryId = String(formData.get("entryId") ?? "").trim();

  if (!entryId) {
    return {
      error: "Lancamento invalido.",
    };
  }

  const payloadResult = await getEntryPayload(formData);

  if ("error" in payloadResult) {
    return { error: payloadResult.error };
  }

  const supabase = await createClient();
  const {
    tipo,
    categoria_id,
    descricao,
    valor,
    data_competencia,
    data_vencimento,
    observacoes,
  } = payloadResult.payload;
  const { error } = await supabase
    .from("financial_entries")
    .update({
      tipo,
      categoria_id,
      descricao,
      valor,
      data_competencia,
      data_vencimento,
      observacoes,
      atualizado_em: new Date().toISOString(),
    })
    .eq("id", entryId);

  if (error) {
    return {
      error: "Nao foi possivel atualizar o lancamento.",
    };
  }

  revalidateFinanceEntries();

  return {
    success: "Lancamento atualizado com sucesso.",
  };
}

export async function deleteFinancialEntry(
  entryId: string,
): Promise<FinancialCategoryFormState> {
  if (!entryId) {
    return {
      error: "Lancamento invalido.",
    };
  }

  const supabase = await createClient();
  const { data: entry, error: entryError } = await supabase
    .from("financial_entries")
    .select("id, status")
    .eq("id", entryId)
    .single();

  if (entryError || !entry) {
    return {
      error: "Lancamento nao encontrado.",
    };
  }

  if (entry.status !== "cancelado") {
    return {
      error: "Somente lancamentos cancelados podem ser excluidos.",
    };
  }

  const { error } = await supabase
    .from("financial_entries")
    .delete()
    .eq("id", entryId);

  if (error) {
    return {
      error: "Nao foi possivel excluir o lancamento.",
    };
  }

  revalidateFinanceEntries();

  return {
    success: "Lancamento excluido com sucesso.",
  };
}

export async function deleteFinancialRecurringEntries({
  entryId,
  scope,
}: {
  entryId: string;
  scope: RecurrenceDeleteScope;
}): Promise<FinancialCategoryFormState> {
  if (!entryId) {
    return {
      error: "Lancamento invalido.",
    };
  }

  const supabase = await createClient();
  const { data: entry, error: entryError } = await supabase
    .from("financial_entries")
    .select("id, status, recorrencia_id, data_competencia")
    .eq("id", entryId)
    .single();

  if (entryError || !entry) {
    return {
      error: "Lancamento nao encontrado.",
    };
  }

  if (scope === "current") {
    return deleteFinancialEntry(entryId);
  }

  if (!entry.recorrencia_id) {
    return {
      error: "Este lancamento nao pertence a uma recorrencia.",
    };
  }

  let query = supabase
    .from("financial_entries")
    .delete()
    .eq("recorrencia_id", entry.recorrencia_id)
    .eq("status", "cancelado");

  if (scope === "current_and_next_canceled") {
    query = query.gte("data_competencia", entry.data_competencia);
  }

  const { error } = await query;

  if (error) {
    return {
      error: "Nao foi possivel excluir os lancamentos cancelados.",
    };
  }

  revalidateFinanceEntries();

  return {
    success: "Lancamentos cancelados excluidos com sucesso.",
  };
}

export async function updateFinancialEntryStatus({
  entryId,
  status,
}: {
  entryId: string;
  status: "pendente" | "pago" | "recebido" | "vencido" | "cancelado";
}): Promise<FinancialCategoryFormState> {
  if (!entryId) {
    return {
      error: "Lancamento invalido.",
    };
  }

  const supabase = await createClient();
  const { data: entry, error: entryError } = await supabase
    .from("financial_entries")
    .select("id, status")
    .eq("id", entryId)
    .single();

  if (entryError || !entry) {
    return {
      error: "Lancamento nao encontrado.",
    };
  }

  if (
    status === "cancelado" &&
    (entry.status === "pago" || entry.status === "recebido")
  ) {
    return {
      error:
        "Lancamentos baixados nao podem ser cancelados diretamente. Marque como pendente antes.",
    };
  }

  const paymentDate =
    status === "pago" || status === "recebido"
      ? new Date().toISOString().slice(0, 10)
      : null;
  const { error } = await supabase
    .from("financial_entries")
    .update({
      status,
      data_pagamento: paymentDate,
      atualizado_em: new Date().toISOString(),
    })
    .eq("id", entryId);

  if (error) {
    return {
      error: "Nao foi possivel atualizar o status.",
    };
  }

  revalidateFinanceEntries();

  return {
    success: "Status atualizado com sucesso.",
  };
}

export async function settleFinancialEntry(
  _previousState: FinancialCategoryFormState,
  formData: FormData,
): Promise<FinancialCategoryFormState> {
  const entryId = String(formData.get("entryId") ?? "").trim();
  const settlementStatus = String(formData.get("status") ?? "").trim();
  const valorBaixado = parseMoney(formData.get("valorBaixado"));
  const dataPagamento = String(formData.get("dataPagamento") ?? "").trim();
  const formaPagamento = optionalString(formData.get("formaPagamento"));
  const observacoesBaixa = optionalString(formData.get("observacoesBaixa"));

  if (!entryId || !["pago", "recebido"].includes(settlementStatus)) {
    return {
      error: "Baixa invalida.",
    };
  }

  if (valorBaixado <= 0 || !dataPagamento || !formaPagamento) {
    return {
      error: "Informe valor, data e forma de pagamento.",
    };
  }

  const supabase = await createClient();
  const { data: entry, error: entryError } = await supabase
    .from("financial_entries")
    .select("id, tipo")
    .eq("id", entryId)
    .single();

  if (entryError || !entry) {
    return {
      error: "Lancamento nao encontrado.",
    };
  }

  if (
    (entry.tipo === "receita" && settlementStatus !== "recebido") ||
    (entry.tipo === "despesa" && settlementStatus !== "pago")
  ) {
    return {
      error: "Status de baixa incompativel com o tipo do lancamento.",
    };
  }

  const { error } = await supabase
    .from("financial_entries")
    .update({
      status: settlementStatus as "pago" | "recebido",
      valor_baixado: valorBaixado,
      data_pagamento: dataPagamento,
      forma_pagamento: formaPagamento as EntryPayload["forma_pagamento"],
      observacoes_baixa: observacoesBaixa,
      atualizado_em: new Date().toISOString(),
    })
    .eq("id", entryId);

  if (error) {
    return {
      error: "Nao foi possivel registrar a baixa.",
    };
  }

  revalidateFinanceEntries();

  return {
    success:
      settlementStatus === "recebido"
        ? "Recebimento registrado com sucesso."
        : "Pagamento registrado com sucesso.",
  };
}

export async function markFinancialEntryPending(
  entryId: string,
): Promise<FinancialCategoryFormState> {
  if (!entryId) {
    return {
      error: "Lancamento invalido.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("financial_entries")
    .update({
      status: "pendente",
      valor_baixado: null,
      data_pagamento: null,
      forma_pagamento: null,
      observacoes_baixa: null,
      atualizado_em: new Date().toISOString(),
    })
    .eq("id", entryId);

  if (error) {
    return {
      error: "Nao foi possivel marcar como pendente.",
    };
  }

  revalidateFinanceEntries();

  return {
    success: "Lancamento marcado como pendente.",
  };
}

export async function cancelFinancialRecurrence(
  recurrenceId: string,
): Promise<FinancialCategoryFormState> {
  if (!recurrenceId) {
    return {
      error: "Recorrencia invalida.",
    };
  }

  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);
  const { data: recurrence, error: recurrenceLookupError } = await supabase
    .from("financial_recurrences")
    .select("id, status")
    .eq("id", recurrenceId)
    .single();

  if (recurrenceLookupError || !recurrence) {
    return {
      error: "Recorrencia nao encontrada.",
    };
  }

  if (recurrence.status === "cancelada") {
    return {
      error: "Esta recorrencia ja esta cancelada.",
    };
  }

  const { error: recurrenceError } = await supabase
    .from("financial_recurrences")
    .update({
      status: "cancelada",
      atualizado_em: new Date().toISOString(),
    })
    .eq("id", recurrenceId);

  if (recurrenceError) {
    return {
      error: "Nao foi possivel cancelar a recorrencia.",
    };
  }

  const { error: entriesError } = await supabase
    .from("financial_entries")
    .update({
      status: "cancelado",
      atualizado_em: new Date().toISOString(),
    })
    .eq("recorrencia_id", recurrenceId)
    .gte("data_competencia", today)
    .in("status", ["pendente", "vencido"]);

  if (entriesError) {
    return {
      error:
        "A recorrencia foi cancelada, mas nao foi possivel cancelar os lancamentos futuros.",
    };
  }

  revalidateFinanceEntries();

  return {
    success:
      "Recorrencia cancelada. Lancamentos futuros pendentes foram cancelados.",
  };
}

export async function cancelFinancialRecurringEntries({
  entryId,
  scope,
}: {
  entryId: string;
  scope: RecurrenceCancelScope;
}): Promise<FinancialCategoryFormState> {
  if (!entryId) {
    return {
      error: "Lancamento invalido.",
    };
  }

  if (scope === "current") {
    return updateFinancialEntryStatus({
      entryId,
      status: "cancelado",
    });
  }

  const supabase = await createClient();
  const { data: entry, error: entryError } = await supabase
    .from("financial_entries")
    .select("id, recorrencia_id, data_competencia")
    .eq("id", entryId)
    .single();

  if (entryError || !entry) {
    return {
      error: "Lancamento nao encontrado.",
    };
  }

  if (!entry.recorrencia_id) {
    return {
      error: "Este lancamento nao pertence a uma recorrencia.",
    };
  }

  let entriesQuery = supabase
    .from("financial_entries")
    .update({
      status: "cancelado" as const,
      atualizado_em: new Date().toISOString(),
    })
    .eq("recorrencia_id", entry.recorrencia_id)
    .in("status", ["pendente", "vencido"]);

  if (scope === "current_and_next") {
    entriesQuery = entriesQuery.gte("data_competencia", entry.data_competencia);
  }

  const { error: entriesError } = await entriesQuery;

  if (entriesError) {
    return {
      error: "Nao foi possivel cancelar os lancamentos da recorrencia.",
    };
  }

  const { error: recurrenceError } = await supabase
    .from("financial_recurrences")
    .update({
      status: "cancelada",
      atualizado_em: new Date().toISOString(),
    })
    .eq("id", entry.recorrencia_id);

  if (recurrenceError) {
    return {
      error:
        "Os lancamentos foram cancelados, mas nao foi possivel atualizar a recorrencia.",
    };
  }

  revalidateFinanceEntries();

  return {
    success:
      scope === "all"
        ? "Recorrencia cancelada com sucesso."
        : "Esta e as proximas parcelas foram canceladas.",
  };
}

async function getEntryPayload(
  formData: FormData,
): Promise<{ payload: EntryPayload; error?: never } | { payload?: never; error: string }> {
  const tipo = String(formData.get("tipo") ?? "").trim();
  const categoriaId = optionalString(formData.get("categoriaId"));
  const descricao = String(formData.get("descricao") ?? "").trim();
  const valor = parseMoney(formData.get("valor"));
  const dataCompetencia = String(formData.get("dataCompetencia") ?? "").trim();
  const dataVencimento = optionalString(formData.get("dataVencimento"));
  const dataPagamento = optionalString(formData.get("dataPagamento"));
  const status = String(formData.get("status") ?? "pendente").trim();
  const formaPagamento = optionalString(formData.get("formaPagamento"));
  const observacoes = optionalString(formData.get("observacoes"));

  if (!["receita", "despesa"].includes(tipo) || !descricao || valor <= 0 || !dataCompetencia) {
    return {
      error: "Preencha tipo, descricao, valor e data do lancamento.",
    };
  }

  if (!["pendente", "pago", "recebido", "vencido", "cancelado"].includes(status)) {
    return {
      error: "Status invalido.",
    };
  }

  const supabase = await createClient();

  if (categoriaId) {
    const { data: category, error: categoryError } = await supabase
      .from("financial_categories")
      .select("id, tipo, ativo")
      .eq("id", categoriaId)
      .single();

    if (categoryError || !category || category.tipo !== tipo || !category.ativo) {
      return {
        error: "Selecione uma categoria ativa compativel com o tipo.",
      };
    }
  }

  return {
    payload: {
      tipo: tipo as EntryPayload["tipo"],
      categoria_id: categoriaId,
      descricao,
      valor,
      data_competencia: dataCompetencia,
      data_vencimento: dataVencimento,
      data_pagamento: dataPagamento,
      status: status as EntryPayload["status"],
      forma_pagamento: formaPagamento as EntryPayload["forma_pagamento"],
      observacoes,
    },
  };
}

function revalidateFinanceEntries() {
  revalidatePath("/admin/finance/entries");
  revalidatePath("/admin/finance");
}

function optionalString(value: FormDataEntryValue | null) {
  const text = String(value ?? "").trim();

  return text || null;
}

function parseMoney(value: FormDataEntryValue | null) {
  const text = String(value ?? "")
    .replace(/\./g, "")
    .replace(",", ".")
    .trim();
  const parsed = Number(text);

  return Number.isFinite(parsed) ? parsed : 0;
}

function getRecurringDueDate(startDate: string, dueDay: number, monthOffset: number) {
  const [year, month] = startDate.split("-").map(Number);
  const targetMonth = new Date(year, month - 1 + monthOffset, 1);
  const lastDay = new Date(
    targetMonth.getFullYear(),
    targetMonth.getMonth() + 1,
    0,
  ).getDate();
  const safeDay = Math.min(dueDay, lastDay);

  return toDateInputValue(
    new Date(targetMonth.getFullYear(), targetMonth.getMonth(), safeDay),
  );
}

function getRecurringCompetenceDate(startDate: string, monthOffset: number) {
  const [year, month] = startDate.split("-").map(Number);

  return toDateInputValue(new Date(year, month - 1 + monthOffset, 1));
}

function toDateInputValue(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
