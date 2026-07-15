"use client";

import {
  type ChangeEvent,
  type ReactNode,
  useId,
  useMemo,
  useState,
  useTransition,
} from "react";
import { useForm } from "react-hook-form";
import {
  Check,
  ChevronsUpDown,
  ExternalLink,
  FileText,
  Loader2,
  Plus,
  Search,
  Trash2,
  Upload,
  WandSparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { ResponsiveFormOverlay } from "@/components/admin/responsive-form-overlay";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

import {
  createResult,
  deleteResultFile,
  getResultFileSignedUrl,
  updateResult,
} from "./actions";
import type { ResultWithClient } from "./results-table";

export type ResultClientOption = {
  id: string;
  full_name: string;
  document: string | null;
  email: string | null;
  phone: string | null;
};

type ResultFormValues = {
  clientId: string;
  examName: string;
  protocol: string;
  password: string;
  collectedAt: string;
  releasedAt: string;
};

const emptyDefaultValues: ResultFormValues = {
  clientId: "",
  examName: "",
  protocol: "",
  password: "",
  collectedAt: "",
  releasedAt: "",
};

export function ResultFormDialog({
  clients,
  result,
  trigger,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
}: {
  clients: ResultClientOption[];
  result?: ResultWithClient;
  trigger?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const isEditing = !!result;
  const isControlled = controlledOpen !== undefined;
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = controlledOnOpenChange ?? setInternalOpen;
  const [clientPopoverOpen, setClientPopoverOpen] = useState(false);
  const [clientQuery, setClientQuery] = useState("");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [deletedFileIds, setDeletedFileIds] = useState<string[]>([]);
  const [deletingFileId, setDeletingFileId] = useState<string | null>(null);
  const [openingFileId, setOpeningFileId] = useState<string | null>(null);
  const fileInputId = useId();
  const [isPending, startTransition] = useTransition();
  const [isFileDeletePending, startFileDeleteTransition] = useTransition();
  const [isFileOpenPending, startFileOpenTransition] = useTransition();
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<ResultFormValues>({
    defaultValues: getResultFormDefaults(result),
  });

  const [selectedClientId, setSelectedClientId] = useState(result?.client_id ?? "");
  const selectedClient = useMemo(
    () => clients.find((client) => client.id === selectedClientId),
    [clients, selectedClientId],
  );
  const filteredClients = useMemo(() => {
    const normalizedQuery = normalizeSearch(clientQuery);
    const queryDigits = onlyDigits(clientQuery);

    return clients
      .filter((client) => {
        const searchable = [
          normalizeSearch([client.full_name, client.document, client.email].filter(Boolean).join(" ")),
          onlyDigits(client.document ?? ""),
        ].join(" ");

        return (
          searchable.includes(normalizedQuery) ||
          (queryDigits.length > 0 && searchable.includes(queryDigits))
        );
      })
      .slice(0, 8);
  }, [clientQuery, clients]);
  const attachedFiles = (result?.result_files ?? []).filter(
    (file) => !deletedFileIds.includes(file.id),
  );

  function closeAndReset(nextOpen: boolean) {
    setOpen(nextOpen);

    reset(getResultFormDefaults(result));
    setSelectedClientId(nextOpen && result ? result.client_id : "");
    setClientQuery("");
    setClientPopoverOpen(false);
    setSelectedFiles([]);
    setDeletedFileIds([]);
    setDeletingFileId(null);
    setOpeningFileId(null);
  }

  function generateCredentials() {
    setValue("protocol", generateAlphaNumeric(10), {
      shouldDirty: true,
      shouldValidate: true,
    });
    setValue("password", generateAlphaNumeric(6), {
      shouldDirty: true,
      shouldValidate: true,
    });
  }

  function handleFilesSelected(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    const pdfFiles = files.filter(
      (file) => !file.type || file.type === "application/pdf",
    );

    if (pdfFiles.length !== files.length) {
      toast.error("Apenas arquivos PDF podem ser selecionados.");
    }

    setSelectedFiles((currentFiles) => {
      const currentKeys = new Set(
        currentFiles.map((file) => `${file.name}-${file.size}-${file.lastModified}`),
      );
      const newFiles = pdfFiles.filter(
        (file) => !currentKeys.has(`${file.name}-${file.size}-${file.lastModified}`),
      );

      return [...currentFiles, ...newFiles];
    });

    event.target.value = "";
  }

  function removeSelectedFile(fileToRemove: File) {
    setSelectedFiles((currentFiles) =>
      currentFiles.filter((file) => file !== fileToRemove),
    );
  }

  function handleDeleteAttachedFile(file: ResultWithClient["result_files"][number]) {
    if (!result?.id) {
      return;
    }

    setDeletingFileId(file.id);

    startFileDeleteTransition(async () => {
      const actionResult = await deleteResultFile({
        resultId: result.id,
        fileId: file.id,
        filePath: file.file_path,
      });

      if (actionResult.error) {
        toast.error(actionResult.error);
        setDeletingFileId(null);
        return;
      }

      if (actionResult.success) {
        toast.success(actionResult.success);
        setDeletedFileIds((currentIds) => [...currentIds, file.id]);
      }

      setDeletingFileId(null);
    });
  }

  function handleOpenAttachedFile(file: ResultWithClient["result_files"][number]) {
    if (!result?.id) {
      return;
    }

    setOpeningFileId(file.id);
    const pdfWindow = window.open("about:blank", "_blank", "noopener,noreferrer");

    startFileOpenTransition(async () => {
      const actionResult = await getResultFileSignedUrl({
        resultId: result.id,
        filePath: file.file_path,
      });

      if (actionResult.error || !actionResult.url) {
        toast.error(actionResult.error ?? "Nao foi possivel abrir o PDF.");
        pdfWindow?.close();
        setOpeningFileId(null);
        return;
      }

      if (pdfWindow) {
        pdfWindow.location.href = actionResult.url;
      } else {
        window.open(actionResult.url, "_blank", "noopener,noreferrer");
      }
      setOpeningFileId(null);
    });
  }

  function onSubmit(values: ResultFormValues) {
    const formData = new FormData();
    if (result?.id) {
      formData.set("resultId", result.id);
    }

    formData.set("clientId", values.clientId);
    formData.set("examName", values.examName);
    formData.set("protocol", values.protocol);
    formData.set("password", values.password);
    formData.set("collectedAt", values.collectedAt);
    formData.set("releasedAt", values.releasedAt);

    selectedFiles.forEach((file) => formData.append("files", file));

    startTransition(async () => {
      const actionResult = isEditing
        ? await updateResult({}, formData)
        : await createResult({}, formData);

      if (actionResult.error) {
        toast.error(actionResult.error);
      }

      if (actionResult.success) {
        toast.success(actionResult.success);
        reset(getResultFormDefaults(result));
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
          <Button disabled={!clients.length}>
            <Plus />
            Novo resultado
          </Button>
        ) : undefined
      }
      title={isEditing ? "Editar resultado" : "Novo resultado"}
      icon={
        <span className="flex size-10 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <FileText className="size-5" />
        </span>
      }
      formId="result-form"
      isPending={isPending}
      submitLabel={isEditing ? "Salvar alteracoes" : "Salvar resultado"}
      contentClassName="max-w-4xl"
    >
        <form
          id="result-form"
          onSubmit={handleSubmit(onSubmit)}
          className="grid gap-4 px-3 py-4 sm:gap-5 sm:px-7 sm:py-2"
        >
          <input
            type="hidden"
            {...register("clientId", {
              required: "Selecione um cliente cadastrado.",
            })}
          />

          <div className="grid gap-4 lg:grid-cols-12">
            <FormField
              label="Cliente"
              htmlFor="clientId"
              error={errors.clientId?.message}
              className="lg:col-span-7"
            >
              <Popover open={clientPopoverOpen} onOpenChange={setClientPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button
                    id="clientId"
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={clientPopoverOpen}
                    aria-invalid={!!errors.clientId}
                    className={cn(
                      "w-full justify-between font-normal",
                      !selectedClient && "text-muted-foreground",
                      errors.clientId && "border-destructive",
                    )}
                  >
                    <span className="truncate">
                      {selectedClient
                        ? `${selectedClient.full_name} - ${formatCpf(selectedClient.document)}`
                        : "Selecionar cliente"}
                    </span>
                    <ChevronsUpDown className="size-4 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-[min(620px,calc(100vw-3rem))] p-0">
                  <div className="border-b p-3">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        value={clientQuery}
                        onChange={(event) => setClientQuery(event.target.value)}
                        placeholder="Buscar por nome, CPF ou e-mail"
                        className="pl-10"
                      />
                    </div>
                  </div>
                  <div className="max-h-72 overflow-y-auto p-2">
                    {filteredClients.length ? (
                      filteredClients.map((client) => (
                        <button
                          key={client.id}
                          type="button"
                          className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm hover:bg-accent hover:text-accent-foreground"
                          onClick={() => {
                            setValue("clientId", client.id, {
                              shouldDirty: true,
                              shouldValidate: true,
                            });
                            setSelectedClientId(client.id);
                            setClientPopoverOpen(false);
                            setClientQuery("");
                          }}
                        >
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-semibold">
                            {getInitials(client.full_name)}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-medium">
                              {client.full_name}
                            </span>
                            <span className="block truncate text-xs text-muted-foreground">
                              {formatCpf(client.document)}
                              {client.email ? ` - ${client.email}` : ""}
                            </span>
                          </span>
                          <Check
                            className={cn(
                              "size-4",
                              selectedClientId === client.id ? "opacity-100" : "opacity-0",
                            )}
                          />
                        </button>
                      ))
                    ) : (
                      <div className="px-3 py-6 text-center text-sm text-muted-foreground">
                        Nenhum cliente encontrado.
                      </div>
                    )}
                  </div>
                </PopoverContent>
              </Popover>
            </FormField>

            <FormField
              label="Exame"
              htmlFor="examName"
              error={errors.examName?.message}
              className="lg:col-span-5"
            >
              <Input
                id="examName"
                placeholder="Exame realizado"
                aria-invalid={!!errors.examName}
                className={cn(errors.examName && "border-destructive")}
                {...register("examName", {
                  required: "Informe o exame.",
                })}
              />
            </FormField>
          </div>

          <div className="grid gap-4 lg:grid-cols-12">
            <FormField
              label="Protocolo"
              htmlFor="protocol"
              error={errors.protocol?.message}
              className="lg:col-span-4"
            >
              <Input
                id="protocol"
                maxLength={10}
                placeholder="10 caracteres"
                aria-invalid={!!errors.protocol}
                className={cn(errors.protocol && "border-destructive")}
                {...register("protocol", {
                  required: "Informe o protocolo.",
                  pattern: {
                    value: /^[a-zA-Z0-9]{10}$/,
                    message: "Use 10 caracteres alfanumericos.",
                  },
                  onChange: (event) => {
                    event.target.value = event.target.value
                      .replace(/[^a-zA-Z0-9]/g, "")
                      .slice(0, 10)
                      .toLowerCase();
                  },
                })}
              />
            </FormField>

            <FormField
              label="Senha de acesso"
              htmlFor="password"
              error={errors.password?.message}
              className="lg:col-span-4"
            >
              <Input
                id="password"
                maxLength={6}
                placeholder="6 caracteres"
                aria-invalid={!!errors.password}
                className={cn(errors.password && "border-destructive")}
                {...register("password", {
                  required: isEditing ? false : "Informe a senha de acesso.",
                  validate: (value) =>
                    !value ||
                    /^[a-zA-Z0-9]{6}$/.test(value) ||
                    "Use 6 caracteres alfanumericos.",
                  onChange: (event) => {
                    event.target.value = event.target.value
                      .replace(/[^a-zA-Z0-9]/g, "")
                      .slice(0, 6)
                      .toLowerCase();
                  },
                })}
              />
            </FormField>

            <div className="grid content-end gap-2 lg:col-span-4">
              <Button
                type="button"
                variant="outline"
                
                onClick={generateCredentials}
              >
                <WandSparkles />
                Gerar automaticamente
              </Button>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-12">
            <FormField label="Data da coleta" htmlFor="collectedAt" className="lg:col-span-4">
              <Input
                id="collectedAt"
                type="datetime-local"
                placeholder="Data e hora da coleta"
                {...register("collectedAt")}
              />
            </FormField>

            <FormField
              label="Data de liberacao"
              htmlFor="releasedAt"
              className="lg:col-span-4"
            >
              <Input
                id="releasedAt"
                type="datetime-local"
                placeholder="Data e hora da liberacao"
                {...register("releasedAt")}
              />
            </FormField>

            <div className="grid content-end gap-2 lg:col-span-4">
              <input
                id={fileInputId}
                type="file"
                accept="application/pdf"
                multiple
                className="hidden"
                onChange={handleFilesSelected}
              />
              <Button variant="outline" asChild>
                <label htmlFor={fileInputId}>
                  <Upload />
                  Selecionar arquivos PDF
                </label>
              </Button>
            </div>
          </div>

          {selectedFiles.length ? (
            <div className="grid gap-2 rounded-md border bg-muted/20 p-3">
              {selectedFiles.map((file) => (
                <div
                  key={`${file.name}-${file.size}-${file.lastModified}`}
                  className="flex items-center justify-between gap-3 rounded-md bg-card px-3 py-2 text-sm"
                >
                  <span className="min-w-0 truncate">{file.name}</span>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="text-xs text-muted-foreground">
                      {formatFileSize(file.size)}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Remover ${file.name}`}
                      onClick={() => removeSelectedFile(file)}
                    >
                      <X />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {isEditing ? (
            <div className="grid gap-2">
              <div className="flex items-center justify-between gap-3">
                <Label>PDFs anexados</Label>
                <span className="text-xs text-muted-foreground">
                  {attachedFiles.length} arquivo(s)
                </span>
              </div>
              {attachedFiles.length ? (
                <div className="grid gap-2 rounded-md border bg-muted/20 p-3">
                  {attachedFiles.map((file) => (
                    <div
                      key={file.id}
                      className="flex items-center justify-between gap-3 rounded-md bg-card px-3 py-2 text-sm"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <FileText className="size-4 shrink-0 text-primary" />
                        <span className="truncate">{file.file_name}</span>
                      </span>
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Abrir ${file.file_name}`}
                          disabled={isPending || isFileOpenPending}
                          onClick={() => handleOpenAttachedFile(file)}
                        >
                          {openingFileId === file.id ? (
                            <Loader2 className="animate-spin" />
                          ) : (
                            <ExternalLink />
                          )}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          aria-label={`Excluir ${file.file_name}`}
                          disabled={isPending || isFileDeletePending}
                          onClick={() => handleDeleteAttachedFile(file)}
                        >
                          {deletingFileId === file.id ? (
                            <Loader2 className="animate-spin" />
                          ) : (
                            <Trash2 />
                          )}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-md border border-dashed bg-muted/20 px-4 py-5 text-center text-sm text-muted-foreground">
                  Nenhum PDF anexado a este resultado.
                </div>
              )}
            </div>
          ) : null}

          <div className="rounded-md border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
            Sem PDF anexado, o resultado permanece pendente. Com PDF, ele sera liberado
            para consulta pelo protocolo e senha.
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

function normalizeSearch(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function onlyDigits(value: string) {
  return value.replace(/\D/g, "");
}

function formatCpf(value: string | null) {
  if (!value) {
    return "CPF nao informado";
  }

  return value.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
}

function getInitials(value: string) {
  return value
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

function getResultFormDefaults(result?: ResultWithClient): ResultFormValues {
  if (!result) {
    return emptyDefaultValues;
  }

  return {
    clientId: result.client_id,
    examName: result.exam_name,
    protocol: result.protocol,
    password: result.access_password ?? "",
    collectedAt: formatDateTimeLocal(result.collected_at),
    releasedAt: formatDateTimeLocal(result.released_at),
  };
}

function formatDateTimeLocal(value: string | null) {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const offsetDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);

  return offsetDate.toISOString().slice(0, 16);
}

function formatFileSize(size: number) {
  if (size < 1024 * 1024) {
    return `${Math.max(1, Math.round(size / 1024))} KB`;
  }

  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

function generateAlphaNumeric(length: number) {
  const characters = "abcdefghijklmnopqrstuvwxyz0123456789";

  return Array.from({ length }, () =>
    characters[Math.floor(Math.random() * characters.length)],
  ).join("");
}
