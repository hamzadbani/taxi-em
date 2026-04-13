import { Suspense } from "react";
import { FacturePage } from "@/views/facture-page";

export default function FactureRoutePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center text-slate-500">
          Chargement…
        </div>
      }
    >
      <FacturePage />
    </Suspense>
  );
}
