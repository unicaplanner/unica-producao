import { priorityLabel } from "@/lib/kits";

// Selo de estrela dos pedidos prioritarios (so kits prontos / UP Express /
// Case Glass, ver lib/kits.ts). titles = titulos dos itens do pedido.
export function KitBadge({ titles }: { titles: string[] }) {
  return (
    <span className="inline-flex items-center rounded-full bg-vinho px-2.5 py-0.5 text-xs font-semibold text-white">
      ★ {priorityLabel(titles)}
    </span>
  );
}
