"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import type { OrderFilters } from "@/lib/orderFilters";

// Barra de filtros do Painel e de Pedidos (opcao C aprovada): atalhos de 1
// clique pros usos do dia a dia + "Mais filtros" com o resto. Tudo vai pra
// URL (ver lib/orderFilters.ts); a pagina filtra no servidor.
type Params = Record<string, string>;

const ATALHOS: { titulo: string; sub: string; set: Params }[] = [
  { titulo: "Pedidos pequenos", sub: "até 3 peças", set: { pecas: "3" } },
  { titulo: "Prontos p/ despachar", sub: "tudo já produzido", set: { producao: "pronto" } },
  { titulo: "★ UP Express", sub: "só itens prontos", set: { tipo: "estrela" } },
  { titulo: "Atrasados", sub: "passou do prazo", set: { prioridade: "atrasado" } },
  { titulo: "Personalizados", sub: "tem texto gravado", set: { tipo: "personalizado" } },
];

// Campos que nao sao atalho: se algum estiver ligado, "Mais filtros" ja abre aberto.
const AVANCADOS = ["saiAte", "feitoAte", "produto", "frete"];

export function FiltrosPedidos({
  params,
  filtros,
  produtos,
  fretes,
}: {
  params: Params; // todos os parametros atuais da URL (inclusive os que nao sao filtro, ex: vista)
  filtros: OrderFilters;
  produtos: { title: string; pedidos: number }[];
  fretes: { title: string; pedidos: number }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pendente, startTransition] = useTransition();

  function aplicar(mudancas: Params) {
    const novo = new URLSearchParams(params);
    for (const [k, v] of Object.entries(mudancas)) {
      if (v) novo.set(k, v);
      else novo.delete(k);
    }
    const qs = novo.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  }

  function limpar() {
    const vazio: Params = {};
    for (const k of ["pecas", "prioridade", "saiAte", "feitoAte", "tipo", "producao", "produto", "frete"]) vazio[k] = "";
    aplicar(vazio);
  }

  const ligado = (set: Params) => Object.entries(set).every(([k, v]) => params[k] === v);
  const algumFiltro = ["pecas", "prioridade", "saiAte", "feitoAte", "tipo", "producao", "produto", "frete"].some((k) => params[k]);

  const campo = "flex flex-col gap-1 text-[11px] font-bold text-muted";
  const input = "rounded-lg border border-border bg-white px-2 py-1.5 text-[13px] font-normal text-ink";

  return (
    <div className={`space-y-2.5 ${pendente ? "opacity-70" : ""}`}>
      <div className="flex flex-wrap gap-2">
        {ATALHOS.map((a) => {
          const on = ligado(a.set);
          return (
            <button
              key={a.titulo}
              type="button"
              onClick={() =>
                aplicar(Object.fromEntries(Object.entries(a.set).map(([k, v]) => [k, on ? "" : v])))
              }
              aria-pressed={on}
              className={`min-w-[140px] rounded-xl border px-3 py-2 text-left ${
                on ? "border-vinho bg-vinho-bg" : "border-border bg-card hover:border-vinho"
              }`}
            >
              <span className="block text-[13px] font-bold text-ink">{a.titulo}</span>
              <span className="block text-[11.5px] text-muted">{a.sub}</span>
            </button>
          );
        })}
        {algumFiltro && (
          <button
            type="button"
            onClick={limpar}
            className="self-center rounded-full bg-border-soft px-3 py-1 text-xs font-semibold text-ink hover:bg-border"
          >
            Limpar filtros
          </button>
        )}
      </div>

      <details open={AVANCADOS.some((k) => params[k]) || undefined}>
        <summary className="cursor-pointer text-[12.5px] font-semibold text-muted">
          + Mais filtros (combinam com os atalhos)
        </summary>
        <div className="mt-2.5 flex flex-wrap items-end gap-2.5">
          <label className={campo}>
            Tamanho
            <select
              className={input}
              value={filtros.pecas ?? ""}
              onChange={(e) => aplicar({ pecas: e.target.value })}
            >
              <option value="">qualquer</option>
              {filtros.pecas && ![1, 2, 3, 5, 10].includes(filtros.pecas) && (
                <option value={filtros.pecas}>até {filtros.pecas} peças</option>
              )}
              <option value="1">até 1 peça</option>
              <option value="2">até 2 peças</option>
              <option value="3">até 3 peças</option>
              <option value="5">até 5 peças</option>
              <option value="10">até 10 peças</option>
            </select>
          </label>
          <label className={campo}>
            Prazo
            <select
              className={input}
              value={filtros.prioridade ?? ""}
              onChange={(e) => aplicar({ prioridade: e.target.value })}
            >
              <option value="">qualquer</option>
              <option value="atrasado">Atrasado</option>
              <option value="sai_hoje">Sai hoje</option>
              <option value="sai_amanha">Sai amanhã</option>
              <option value="no_prazo">No prazo</option>
              <option value="unica_box">Unica Box</option>
            </select>
          </label>
          <label className={campo}>
            Sai até
            <input
              type="date"
              className={input}
              value={filtros.saiAte ?? ""}
              onChange={(e) => aplicar({ saiAte: e.target.value })}
            />
          </label>
          <label className={campo}>
            Pedido feito até
            <input
              type="date"
              className={input}
              value={filtros.feitoAte ?? ""}
              onChange={(e) => aplicar({ feitoAte: e.target.value })}
            />
          </label>
          <label className={campo}>
            Tipo
            <select className={input} value={filtros.tipo ?? ""} onChange={(e) => aplicar({ tipo: e.target.value })}>
              <option value="">todos</option>
              <option value="estrela">★ UP Express / Kits</option>
              <option value="unica_box">Unica Box</option>
              <option value="assinatura">Assinatura</option>
              <option value="personalizado">Personalizado</option>
            </select>
          </label>
          <label className={campo}>
            Produção
            <select
              className={input}
              value={filtros.producao ?? ""}
              onChange={(e) => aplicar({ producao: e.target.value })}
            >
              <option value="">qualquer</option>
              <option value="nada">Nada feito</option>
              <option value="andamento">Em andamento</option>
              <option value="pronto">Pronto p/ despachar</option>
            </select>
          </label>
          <label className={`${campo} min-w-[200px] flex-1`}>
            Item
            <select
              className={input}
              value={filtros.produto ?? ""}
              onChange={(e) => aplicar({ produto: e.target.value })}
            >
              <option value="">qualquer item</option>
              {filtros.produto && !produtos.some((p) => p.title === filtros.produto) && (
                <option value={filtros.produto}>{filtros.produto}</option>
              )}
              {produtos.map((p) => (
                <option key={p.title} value={p.title}>
                  {p.title} ({p.pedidos})
                </option>
              ))}
            </select>
          </label>
          <label className={`${campo} min-w-[180px]`}>
            Frete
            <select
              className={input}
              value={filtros.frete ?? ""}
              onChange={(e) => aplicar({ frete: e.target.value })}
            >
              <option value="">qualquer frete</option>
              {filtros.frete && !fretes.some((f) => f.title === filtros.frete) && (
                <option value={filtros.frete}>{filtros.frete}</option>
              )}
              {fretes.map((f) => (
                <option key={f.title} value={f.title}>
                  {f.title} ({f.pedidos})
                </option>
              ))}
            </select>
          </label>
        </div>
      </details>
    </div>
  );
}
