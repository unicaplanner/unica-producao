const API_BASE = "https://api.mercadopago.com";

// Pagina de cada busca. A API aceita menos que isso em algumas rotas (a de
// cobrancas devolve 12 por padrao), entao a paginacao anda pelo que veio.
const PAGE_SIZE = 50;

export function mercadoPagoConfigured(): boolean {
  return !!process.env.MP_ACCESS_TOKEN;
}

async function mpGet<T>(path: string): Promise<T> {
  const token = process.env.MP_ACCESS_TOKEN;
  if (!token) throw new Error("MP_ACCESS_TOKEN nao configurado.");

  const res = await fetch(`${API_BASE}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    // Sempre buscar dados frescos direto do Mercado Pago.
    cache: "no-store",
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Mercado Pago respondeu ${res.status} em ${path.split("?")[0]}: ${body.slice(0, 300)}`);
  }
  return (await res.json()) as T;
}

interface Paged<T> {
  paging: { offset: number; limit: number; total: number };
  results: T[];
}

// Percorre uma busca paginada ate acabar. Limite de seguranca de 20
// paginas pra nunca entrar num loop infinito por engano.
async function fetchAllPages<T>(path: string): Promise<T[]> {
  const all: T[] = [];
  const sep = path.includes("?") ? "&" : "?";
  for (let page = 0; page < 20; page += 1) {
    const data = await mpGet<Paged<T>>(`${path}${sep}limit=${PAGE_SIZE}&offset=${all.length}`);
    all.push(...data.results);
    if (data.results.length === 0 || all.length >= data.paging.total) break;
  }
  return all;
}

export interface MpSubscription {
  id: string;
  status: string; // authorized, paused, cancelled...
  reason: string; // nome do plano, ex: "Unica Box"
  payer_id: number;
  payer_first_name?: string;
  payer_last_name?: string;
  summarized?: { last_charged_date?: string };
}

export interface MpCharge {
  id: number;
  preapproval_id: string;
  status: string; // processed, scheduled, recycling, cancelled...
  transaction_amount: number;
  currency_id: string;
  reason: string;
  debit_date?: string;
  date_created: string;
  payment?: { id: number; status: string };
}

// Todas as assinaturas da conta, de qualquer status -- uma assinatura
// pausada ou cancelada ainda pode ter cobranca recente que precisa ser
// produzida.
export async function fetchSubscriptions(): Promise<MpSubscription[]> {
  return fetchAllPages<MpSubscription>("/preapproval/search");
}

// So a primeira pagina: essa rota nao aceita `limit` (devolve 400) e entrega
// 12 cobrancas por vez, da mais nova pra mais antiga -- sobra pra janela de
// 90 dias de uma assinatura mensal/semanal.
export async function fetchCharges(preapprovalId: string): Promise<MpCharge[]> {
  const data = await mpGet<Paged<MpCharge>>(
    `/authorized_payments/search?preapproval_id=${encodeURIComponent(preapprovalId)}`
  );
  return data.results;
}

// So conta como pedido a cobranca que de fato caiu: processada e com o
// pagamento aprovado. Agendada, em nova tentativa, recusada ou estornada nao.
export function isPaidCharge(charge: MpCharge): boolean {
  return charge.status === "processed" && charge.payment?.status === "approved";
}

// "Unica Box | assinantes 2023" -> titulo "Unica Box", variante "assinantes
// 2023". "UNICABOX-26" tambem vira titulo "Unica Box" (que e como o resto do
// app reconhece a assinatura, ver unicaBox.ts), com o nome original do plano
// como variante -- planos diferentes continuam em grupos separados na tela
// Agrupado por item, o que bate com caixas diferentes.
export function planTitle(reason: string): { title: string; variantTitle: string | null } {
  const [first, ...rest] = reason
    .split("|")
    .map((part) => part.trim())
    .filter(Boolean);
  if (!first) return { title: "Assinatura", variantTitle: null };

  const isUnicaBox = /^unica\s?box/i.test(first);
  if (isUnicaBox && first.toLowerCase() !== "unica box") {
    return { title: "Unica Box", variantTitle: [first, ...rest].join(" | ") };
  }
  return { title: first, variantTitle: rest.length > 0 ? rest.join(" | ") : null };
}
