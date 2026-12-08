// Filtros dos pedidos (Painel e Pedidos). Ficam na URL, entao da pra salvar
// nos favoritos um filtro pronto (ex: /pedidos?pecas=3). Os filtros se somam.
//   pecas=3              ate 3 pecas (soma das quantidades de todos os itens)
//   prioridade=atrasado  atrasado | sai_hoje | sai_amanha | no_prazo | unica_box
//   saiAte=2026-12-15    prazo de saida ate a data (Unica Box nunca entra)
//   feitoAte=2026-11-30  pedido feito ate a data
//   tipo=estrela         estrela (UP Express/kits) | unica_box | assinatura | personalizado
//   producao=pronto      nada (nenhum item feito) | andamento | pronto (tudo produzido)
//   produto=Case Glass   tem esse produto (titulo exato, qualquer variante)
//   frete=J&T Standard   frete escolhido no checkout (nome exato, como no Shopify)
// Sem imports de servidor: o componente de filtros usa os tipos e nomes daqui.
import { getPriority, PRIORITY_ORDER, type Priority } from "@/lib/priority";
import { endOfDayBrasilia, formatCustomAttributes, type CustomAttribute } from "@/lib/productGroups";
import { isKitOnlyOrder } from "@/lib/kits";
import { isUnicaBoxOrder } from "@/lib/unicaBox";
import { isSubscriptionOrder } from "@/lib/subscriptions";

export type PrazoFiltro = Priority | "unica_box";
export type TipoFiltro = "estrela" | "unica_box" | "assinatura" | "personalizado";
export type ProducaoFiltro = "nada" | "andamento" | "pronto";

export interface OrderFilters {
  pecas?: number;
  prioridade?: PrazoFiltro;
  saiAte?: string;
  feitoAte?: string;
  tipo?: TipoFiltro;
  producao?: ProducaoFiltro;
  produto?: string;
  frete?: string;
}

// Nomes dos parametros na URL (os mesmos campos de OrderFilters).
export const FILTER_PARAMS = ["pecas", "prioridade", "saiAte", "feitoAte", "tipo", "producao", "produto", "frete"] as const;

const TIPOS: TipoFiltro[] = ["estrela", "unica_box", "assinatura", "personalizado"];
const PRODUCOES: ProducaoFiltro[] = ["nada", "andamento", "pronto"];
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function parseOrderFilters(sp: Record<string, string | string[] | undefined>): OrderFilters {
  const get = (k: string) => {
    const v = sp[k];
    return (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
  };
  const f: OrderFilters = {};
  const pecas = Number(get("pecas"));
  if (Number.isInteger(pecas) && pecas > 0) f.pecas = pecas;
  const prioridade = get("prioridade");
  if (prioridade === "unica_box" || PRIORITY_ORDER.includes(prioridade as Priority))
    f.prioridade = prioridade as PrazoFiltro;
  const saiAte = get("saiAte");
  if (saiAte && ISO_DATE.test(saiAte)) f.saiAte = saiAte;
  const feitoAte = get("feitoAte");
  if (feitoAte && ISO_DATE.test(feitoAte)) f.feitoAte = feitoAte;
  const tipo = get("tipo");
  if (TIPOS.includes(tipo as TipoFiltro)) f.tipo = tipo as TipoFiltro;
  const producao = get("producao");
  if (PRODUCOES.includes(producao as ProducaoFiltro)) f.producao = producao as ProducaoFiltro;
  const produto = get("produto");
  if (produto) f.produto = produto.slice(0, 200);
  const frete = get("frete");
  if (frete) f.frete = frete.slice(0, 200);
  return f;
}

// searchParams da pagina -> objeto simples (1 valor por chave), pra montar links
// que mantem os filtros ligados.
export function paramsToRecord(sp: Record<string, string | string[] | undefined>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(sp)) {
    const val = Array.isArray(v) ? v[0] : v;
    if (val) out[k] = val;
  }
  return out;
}

// Link pra mesma tela trocando/tirando alguns parametros (valor "" tira).
export function hrefWith(path: string, params: Record<string, string>, mudancas: Record<string, string>): string {
  const novo = new URLSearchParams(params);
  for (const [k, v] of Object.entries(mudancas)) {
    if (v) novo.set(k, v);
    else novo.delete(k);
  }
  const qs = novo.toString();
  return qs ? `${path}?${qs}` : path;
}

export function hasFilters(f: OrderFilters): boolean {
  return Object.values(f).some((v) => v !== undefined);
}

export interface FilterableItem {
  title: string;
  quantity: number;
  statusProducao: string;
  customAttributes: unknown;
}

export interface FilterableOrder {
  orderDate: Date;
  prazoLimite: Date;
  source: string;
  sealSubscriptionId: string | null;
  shippingMethod: string | null;
  lineItems: FilterableItem[];
}

export function countPecas(order: { lineItems: { quantity: number }[] }): number {
  return order.lineItems.reduce((s, li) => s + li.quantity, 0);
}

function isPersonalizado(order: FilterableOrder): boolean {
  return order.lineItems.some(
    (li) => formatCustomAttributes((li.customAttributes as CustomAttribute[] | null) ?? []) !== null
  );
}

export function matchesFilters(order: FilterableOrder, f: OrderFilters, now: Date): boolean {
  const unicaBox = isUnicaBoxOrder(order.lineItems);
  if (f.pecas !== undefined && countPecas(order) > f.pecas) return false;
  if (f.prioridade) {
    const prazo: PrazoFiltro = unicaBox ? "unica_box" : getPriority(order.prazoLimite, now);
    if (prazo !== f.prioridade) return false;
  }
  if (f.saiAte) {
    const limite = endOfDayBrasilia(f.saiAte);
    if (unicaBox || (limite && order.prazoLimite > limite)) return false;
  }
  if (f.feitoAte) {
    const limite = endOfDayBrasilia(f.feitoAte);
    if (limite && order.orderDate > limite) return false;
  }
  if (f.tipo === "estrela" && !isKitOnlyOrder(order.lineItems)) return false;
  if (f.tipo === "unica_box" && !unicaBox) return false;
  if (f.tipo === "assinatura" && !isSubscriptionOrder(order)) return false;
  if (f.tipo === "personalizado" && !isPersonalizado(order)) return false;
  if (f.producao) {
    const feitos = order.lineItems.filter((li) => li.statusProducao === "produzido").length;
    const total = order.lineItems.length;
    if (f.producao === "nada" && feitos > 0) return false;
    if (f.producao === "andamento" && (feitos === 0 || feitos === total)) return false;
    if (f.producao === "pronto" && feitos !== total) return false;
  }
  if (f.produto && !order.lineItems.some((li) => li.title === f.produto)) return false;
  if (f.frete && order.shippingMethod !== f.frete) return false;
  return true;
}

export function filterOrders<T extends FilterableOrder>(orders: T[], f: OrderFilters, now: Date): T[] {
  return hasFilters(f) ? orders.filter((o) => matchesFilters(o, f, now)) : orders;
}

// Produtos que aparecem nos pedidos (pra lista do filtro "Item"), com
// quantos pedidos tem cada um. Em ordem alfabetica.
export function productOptions(orders: { lineItems: { title: string }[] }[]): { title: string; pedidos: number }[] {
  const conta = new Map<string, number>();
  for (const o of orders) for (const t of new Set(o.lineItems.map((li) => li.title))) conta.set(t, (conta.get(t) ?? 0) + 1);
  return [...conta.entries()]
    .map(([title, pedidos]) => ({ title, pedidos }))
    .sort((a, b) => a.title.localeCompare(b.title, "pt-BR"));
}

// Itens que ainda faltam produzir nos pedidos, somados por produto+variante
// ("O que produzir para esses pedidos"). Maior quantidade primeiro.
export function pendingTotals(
  orders: { lineItems: { title: string; variantTitle: string | null; quantity: number; statusProducao: string }[] }[]
): { label: string; quantidade: number }[] {
  const soma = new Map<string, number>();
  for (const o of orders)
    for (const li of o.lineItems)
      if (li.statusProducao === "pendente") {
        const k = li.variantTitle ? `${li.title} · ${li.variantTitle}` : li.title;
        soma.set(k, (soma.get(k) ?? 0) + li.quantity);
      }
  return [...soma.entries()]
    .map(([label, quantidade]) => ({ label, quantidade }))
    .sort((a, b) => b.quantidade - a.quantidade || a.label.localeCompare(b.label, "pt-BR"));
}

// Tipos de frete dos pedidos (pra lista do filtro "Frete"), com quantos
// pedidos tem cada um. Mais usado primeiro.
export function shippingOptions(orders: { shippingMethod: string | null }[]): { title: string; pedidos: number }[] {
  const conta = new Map<string, number>();
  for (const o of orders) if (o.shippingMethod) conta.set(o.shippingMethod, (conta.get(o.shippingMethod) ?? 0) + 1);
  return [...conta.entries()]
    .map(([title, pedidos]) => ({ title, pedidos }))
    .sort((a, b) => b.pedidos - a.pedidos || a.title.localeCompare(b.title, "pt-BR"));
}
