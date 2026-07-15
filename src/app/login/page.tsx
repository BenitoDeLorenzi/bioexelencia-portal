import Image from "next/image";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-white px-5 py-8 sm:bg-[linear-gradient(180deg,#ffffff_0%,#fbfaf7_58%,#f5f8f3_100%)] sm:py-10">
      <div className="mx-auto flex w-full max-w-5xl items-start justify-center sm:min-h-[calc(100vh-5rem)] sm:items-center">
        <Card className="w-full max-w-md overflow-hidden border-0 bg-white shadow-none sm:border sm:border-border/80 sm:shadow-xl sm:shadow-primary/5">
          <CardHeader className="items-center bg-white px-4 pb-5 pt-8 text-center sm:px-7 sm:py-8">
            <div className="flex w-full justify-center">
              <Image
                src="/bioexcelencia-logo.png"
                alt="BioExcelencia"
                width={280}
                height={88}
                className="h-auto w-48 sm:w-60"
                priority
              />
            </div>
            <CardTitle className="pt-6 text-xl font-semibold text-primary">
              Acesso administrativo
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-5 px-4 pb-6 pt-0 sm:px-7 sm:pb-7">
            <div className="h-px bg-border" />
          <LoginForm />
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
