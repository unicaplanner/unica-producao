import Link from "next/link";
import { hrefWith } from "@/lib/orderFilters";

// Alterna o Painel entre "Cartões" (visão de sempre) e "Lista" (tabela com
// os itens de cada pedido). A escolha vai na URL (?vista=lista), mantendo
// os filtros que estiverem ligados.
export function ViewToggle({
  vista,
  params = {},
}: {
  vista: "cartoes" | "lista";
  params?: Record<string, string>;
}) {
  const base = "rounded-full px-3.5 py-1 text-xs font-semibold";
  const on = "bg-vinho text-white";
  const off = "text-muted hover:text-ink";
  return (
    <div className="inline-flex rounded-full bg-border-soft p-[3px]">
      <Link href={hrefWith("/", params, { vista: "" })} className={`${base} ${vista === "cartoes" ? on : off}`}>
        Cartões
      </Link>
      <Link href={hrefWith("/", params, { vista: "lista" })} className={`${base} ${vista === "lista" ? on : off}`}>
        Lista
      </Link>
    </div>
  );
}
