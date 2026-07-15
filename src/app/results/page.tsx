import { ResultsConsultForm } from "./results-consult-form";

export default function ResultsPage() {
  return (
    <main className="min-h-screen bg-white px-5 py-8 sm:bg-[linear-gradient(180deg,#ffffff_0%,#fbfaf7_58%,#f5f8f3_100%)] sm:px-5 sm:py-10">
      <div className="mx-auto flex w-full max-w-5xl items-start justify-center sm:min-h-[calc(100vh-5rem)] sm:items-center">
        <ResultsConsultForm />
      </div>
    </main>
  );
}
