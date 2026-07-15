import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  FileText,
  LockKeyhole,
  MapPin,
  Microscope,
  Phone,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";

import { Button } from "@/components/ui/button";

const services = [
  {
    title: "Exames laboratoriais",
    description: "Rotina clinica, bioquimica, hematologia e acompanhamento preventivo.",
    icon: Microscope,
  },
  {
    title: "Resultados online",
    description: "Acesso seguro por protocolo e senha informados pelo laboratorio.",
    icon: FileText,
  },
  {
    title: "Atendimento cuidadoso",
    description: "Fluxo pensado para orientar o paciente antes, durante e depois da coleta.",
    icon: Stethoscope,
  },
];

const strengths = [
  "Portal seguro para consulta de resultados",
  "Organizacao digital dos laudos liberados",
  "Atendimento proximo para pacientes e empresas",
];

export default function Home() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b bg-background/92 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center">
            <Image
              src="/bioexcelencia-logo.png"
              alt="BioExcelencia"
              width={220}
              height={70}
              className="h-auto w-40 sm:w-48"
              priority
            />
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex">
            <a href="#servicos" className="hover:text-primary">
              Servicos
            </a>
            <a href="#resultados" className="hover:text-primary">
              Resultados
            </a>
            <a href="#contato" className="hover:text-primary">
              Contato
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <Button asChild variant="outline" className="hidden sm:inline-flex">
              <Link href="/login">Area interna</Link>
            </Button>
            <Button asChild>
              <Link href="/results">
                Resultados
                <ArrowRight />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden border-b">
        <div className="absolute inset-0 bg-[linear-gradient(120deg,rgba(63,88,56,0.10),rgba(234,223,190,0.25)_45%,rgba(255,255,255,0.2))]" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-background to-transparent" />

        <div className="relative mx-auto grid min-h-[calc(100vh-4rem)] w-full max-w-6xl content-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:py-16">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-md border bg-card px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-primary shadow-sm">
              <ShieldCheck className="size-4" />
              Laboratorio de analises clinicas
            </div>
            <h1 className="mt-6 text-4xl font-bold tracking-tight text-card-foreground sm:text-5xl lg:text-6xl">
              BioExcelencia
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
              Cuidado, precisao e tecnologia para entregar exames laboratoriais com
              seguranca, clareza e acesso digital aos resultados.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link href="/results">
                  Consultar resultados
                  <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <a href="#servicos">Conhecer servicos</a>
              </Button>
            </div>

            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              <MiniMetric label="Entrega digital" value="24h" />
              <MiniMetric label="Acesso seguro" value="100%" />
              <MiniMetric label="Atendimento" value="Humanizado" />
            </div>
          </div>

          <div className="grid content-center gap-4">
            <div className="rounded-lg border bg-card/92 p-4 shadow-xl shadow-primary/5">
              <div className="flex items-center justify-between gap-3 border-b pb-4">
                <div>
                  <p className="text-sm font-semibold text-card-foreground">
                    Consulta de resultados
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Protocolo + senha
                  </p>
                </div>
                <div className="flex size-10 items-center justify-center rounded-md bg-primary text-primary-foreground">
                  <LockKeyhole className="size-5" />
                </div>
              </div>

              <div className="grid gap-3 py-4">
                {strengths.map((item) => (
                  <div key={item} className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                    <span className="text-sm text-muted-foreground">{item}</span>
                  </div>
                ))}
              </div>

              <Button asChild className="w-full">
                <Link href="/results">
                  Acessar portal de resultados
                  <ArrowRight />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section id="servicos" className="border-b bg-card">
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">
              Servicos
            </p>
            <h2 className="mt-2 text-3xl font-bold text-card-foreground">
              Uma experiencia mais simples para o paciente e para o laboratorio.
            </h2>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {services.map((service) => {
              const Icon = service.icon;

              return (
                <article
                  key={service.title}
                  className="rounded-lg border bg-background p-5 shadow-sm"
                >
                  <div className="flex size-10 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <Icon className="size-5" />
                  </div>
                  <h3 className="mt-4 font-semibold text-card-foreground">
                    {service.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {service.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section id="resultados" className="border-b">
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">
              Resultados online
            </p>
            <h2 className="mt-2 text-3xl font-bold text-card-foreground">
              Menos espera, mais seguranca no acesso aos laudos.
            </h2>
          </div>

          <div className="grid gap-3">
            <ProcessItem
              icon={FileText}
              title="1. O laboratorio libera o resultado"
              description="O exame fica associado ao cliente, protocolo, senha e arquivos PDF."
            />
            <ProcessItem
              icon={LockKeyhole}
              title="2. O paciente acessa com credenciais"
              description="A consulta acontece em uma rota simples, direta e responsiva."
            />
            <ProcessItem
              icon={Clock3}
              title="3. O laudo fica disponivel para download"
              description="O paciente visualiza os arquivos liberados pelo laboratorio."
            />
          </div>
        </div>
      </section>

      <section id="contato" className="bg-card">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-card-foreground">
              BioExcelencia Laboratorio de Analises Clinicas
            </h2>
            <div className="mt-3 flex flex-col gap-2 text-sm text-muted-foreground sm:flex-row sm:gap-5">
              <span className="inline-flex items-center gap-2">
                <MapPin className="size-4 text-primary" />
                Atendimento presencial
              </span>
              <span className="inline-flex items-center gap-2">
                <Phone className="size-4 text-primary" />
                Canais oficiais do laboratorio
              </span>
            </div>
          </div>
          <Button asChild>
            <Link href="/results">
              Consultar resultados
              <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>
    </main>
  );
}

function MiniMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border bg-card/80 px-4 py-3 shadow-sm">
      <strong className="block text-lg text-card-foreground">{value}</strong>
      <span className="mt-1 block text-xs text-muted-foreground">{label}</span>
    </div>
  );
}

function ProcessItem({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof FileText;
  title: string;
  description: string;
}) {
  return (
    <div className="flex gap-4 rounded-lg border bg-card p-4 shadow-sm">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
        <Icon className="size-5" />
      </div>
      <div>
        <h3 className="font-semibold text-card-foreground">{title}</h3>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          {description}
        </p>
      </div>
    </div>
  );
}
