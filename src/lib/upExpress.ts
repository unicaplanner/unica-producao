import { fetchCollectionProductTitles } from "@/lib/shopify";
import { setUpExpressTitles } from "@/lib/kits";

// Mantem atualizada a lista de produtos da colecao UP Express (Shopify,
// handle "upexpress") usada pela estrelinha de prioridade (lib/kits.ts).
// Busca no maximo a cada 30 min por servidor; se o Shopify falhar, segue com
// a ultima lista que deu certo (ou a lista fixa de lib/kits.ts) e tenta de
// novo em 5 min. Chamar com await no comeco das paginas que mostram pedidos.
const HANDLE = "upexpress";
const VALIDADE_MS = 30 * 60 * 1000;
const NOVA_TENTATIVA_MS = 5 * 60 * 1000;

let proximaBusca = 0;

export async function loadUpExpressTitles(): Promise<void> {
  if (Date.now() < proximaBusca) return;
  try {
    const titles = await fetchCollectionProductTitles(HANDLE);
    if (titles.length > 0) setUpExpressTitles(titles);
    proximaBusca = Date.now() + VALIDADE_MS;
  } catch (err) {
    console.error("Não consegui carregar a coleção UP Express do Shopify:", err);
    proximaBusca = Date.now() + NOVA_TENTATIVA_MS;
  }
}
