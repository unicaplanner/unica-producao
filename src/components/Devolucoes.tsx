import Link from "next/link";
import { ReturnBadge } from "@/components/ReturnBadge";

// Pedidos ja enviados que tem devolucao no Shopify: fora da fila de producao
// e das contagens, recolhidos no fim do Painel so pra consulta.
export function Devolucoes({
  pedidos,
}: {
  pedidos: { id: string; name: string; orderDate: Date; returnStatus: string | null }[];
}) {
  if (pedidos.length === 0) return null;
  return (
    <details className="rounded-[10px] border border-border text-left">
      <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-muted">
        Devoluções de pedidos já enviados ({pedidos.length})
      </summary>
      <ul className="divide-y divide-border-soft border-t border-border-soft">
        {pedidos.map((p) => (
          <li key={p.id}>
            <Link
              href={`/pedidos/${p.id}`}
              className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-header-bg"
            >
              <div>
                <p className="font-semibold text-ink">{p.name}</p>
                <p className="text-sm text-muted">
                  Pedido em {p.orderDate.toLocaleDateString("pt-BR")} · já enviado
                </p>
              </div>
              <ReturnBadge status={p.returnStatus} />
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}
