// Selo de devolucao, conforme o returnStatus do Shopify. Sem devolucao (ou
// devolucao cancelada, que volta pra NO_RETURN) nao mostra nada.
const LABEL: Record<string, string> = {
  RETURN_REQUESTED: "Devolução solicitada",
  IN_PROGRESS: "Devolução em andamento",
  INSPECTION_COMPLETE: "Devolução conferida",
  RETURNED: "Devolvido",
  RETURN_FAILED: "Devolução não concluída",
};

export function ReturnBadge({ status }: { status: string | null }) {
  if (!status || status === "NO_RETURN") return null;
  return (
    <span className="inline-flex items-center rounded-full bg-ocre-bg px-2.5 py-0.5 text-xs font-semibold text-ocre ring-1 ring-inset ring-ocre-border">
      {LABEL[status] ?? "Devolução"}
    </span>
  );
}
