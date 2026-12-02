// Pedidos prioritarios ("estrelinha"): pedido que tem SO produtos prontos
// pra sair vai pro topo das listas, com selo de estrela. Contam como
// prontos:
//  - os 4 kits abaixo (links do site: planner-2027-essencial-vertical,
//    kit-planner-2027-gift-case-miolos, 2027-planner-iniciante,
//    kit-refil-planner-2027) -- se forem renomeados no Shopify, atualizar aqui;
//  - os produtos da colecao UP Express no Shopify (lista carregada por
//    lib/upExpress.ts, que chama setUpExpressTitles);
//  - Case Glass (lancamento), em qualquer versao ("Case Glass · Oferta Black"...).
// Sem imports de servidor: o selo (KitBadge) tambem usa priorityLabel no navegador.
const KIT_PRIORITY_TITLES = [
  "Planner 2027 Essencial Vertical",
  "Kit Planner 2027 GIFT",
  "2027 - Planner Iniciante",
  "Kit Refil Planner 2027",
];

// Colecao "UPExpress - Envio em 3 dias" como estava em 02/12/2026. So vale
// enquanto a lista do Shopify nao foi carregada (ou se o Shopify falhar).
export const UP_EXPRESS_FALLBACK = [
  "Semanal Vertical 2027",
  "Mensal Datado 2027",
  "Planner 2027 Essencial Vertical",
  "Bloco Essenciais 2027",
  "Vellum Calendário 2027",
  "Kit Black Planner 2027 + Case Glass",
];

function norm(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();
}

const KIT_SET = new Set(KIT_PRIORITY_TITLES.map(norm));
let upExpressSet = new Set(UP_EXPRESS_FALLBACK.map(norm));

export function setUpExpressTitles(titles: string[]) {
  upExpressSet = new Set(titles.map(norm));
}

function isPriorityItem(title: string): boolean {
  const t = norm(title);
  return KIT_SET.has(t) || upExpressSet.has(t) || t.startsWith("case glass");
}

export function isKitOnlyOrder(lineItems: { title: string }[]): boolean {
  return lineItems.length > 0 && lineItems.every((li) => isPriorityItem(li.title));
}

// Texto do selo: "Kit prioritário" quando o pedido e so de kits, senao
// "UP Express" (colecao / Case Glass, ou kit misturado com eles).
export function priorityLabel(titles: string[]): string {
  return titles.length > 0 && titles.every((t) => KIT_SET.has(norm(t)))
    ? "Kit prioritário"
    : "UP Express";
}

// Leva os pedidos prioritarios pro topo, mantendo a ordem original (prazo)
// dentro de cada grupo.
export function kitsFirst<T extends { lineItems: { title: string }[] }>(orders: T[]): T[] {
  const kits = orders.filter((o) => isKitOnlyOrder(o.lineItems));
  const resto = orders.filter((o) => !isKitOnlyOrder(o.lineItems));
  return [...kits, ...resto];
}
