import { randomUUID } from "node:crypto";
import { prisma } from "./prisma";
import {
  fetchOpenOrders,
  fetchAllProducts,
  adminOrderUrl,
  personalizationAttributes,
  sealSubscriptionId,
  type ShopifyOrder,
} from "./shopify";
import {
  fetchCharges,
  fetchSubscriptions,
  isPaidCharge,
  mercadoPagoConfigured,
  planTitle,
} from "./mercadopago";
import { addBusinessDays } from "./businessDays";

const SLA_DIAS_UTEIS = 15;

// Quanto tempo pra tras olhar as cobrancas do Mercado Pago. Cobranca mais
// velha que isso nao entra (nem volta a entrar depois de despachada).
const MP_JANELA_DIAS = 90;

function orderData(order: ShopifyOrder, domain: string) {
  return {
    name: order.name,
    orderDate: new Date(order.createdAt),
    prazoLimite: addBusinessDays(new Date(order.createdAt), SLA_DIAS_UTEIS),
    financialStatus: order.displayFinancialStatus,
    fulfillmentStatus: order.displayFulfillmentStatus,
    returnStatus: order.returnStatus,
    cancelledAt: order.cancelledAt ? new Date(order.cancelledAt) : null,
    closedAt: order.closedAt ? new Date(order.closedAt) : null,
    totalPrice: order.currentTotalPriceSet.shopMoney.amount,
    currency: order.currentTotalPriceSet.shopMoney.currencyCode,
    shippingMethod: order.shippingLine?.title ?? null,
    customerId: order.customer?.id ?? null,
    adminUrl: adminOrderUrl(domain, order.id),
    sealSubscriptionId: sealSubscriptionId(order),
    stillOpenInShopify: true,
    lastSyncedAt: new Date(),
  };
}

export interface SyncResult {
  ordersSynced: number;
  lineItemsSynced: number;
  ordersClosed: number;
  productsSynced: number;
  productsError: string | null;
  mpOrdersSynced: number;
  mpError: string | null;
}

// Toda ordem ja nasce com uma caixa propria (o checklist de embalagem
// fica pronto pra marcar desde o primeiro acesso, sem precisar clicar
// em "Montar caixa" antes). Agrupar com outro pedido move pra caixa
// dele depois, se for o caso.
async function ensureBox(order: { id: string; boxId: string | null }) {
  if (order.boxId) return;
  const box = await prisma.box.create({ data: {} });
  await prisma.order.update({ where: { id: order.id }, data: { boxId: box.id } });
}

// Busca pedidos em aberto no Shopify e faz merge com o banco local:
// - Cria/atualiza pedidos e itens com os dados vindos do Shopify.
// - NUNCA sobrescreve statusProducao/dataProducao de um LineItem ja existente
//   -- esse e o unico dado que o Shopify nao tem e que precisa sobreviver
//   entre sincronizacoes.
// - Pedidos que sumiram do "status:open" (foram cumpridos ou cancelados)
//   sao marcados como stillOpenInShopify = false, pra sair das telas de
//   pedidos abertos sem que a gente precise reconsultar cada um.
export async function runSync(): Promise<SyncResult> {
  const domain = process.env.SHOPIFY_STORE_DOMAIN;
  if (!domain) throw new Error("SHOPIFY_STORE_DOMAIN nao configurado.");

  const openOrders = await fetchOpenOrders();
  const seenShopifyIds: string[] = [];
  let lineItemsSynced = 0;

  for (const order of openOrders) {
    seenShopifyIds.push(order.id);
    const data = orderData(order, domain);

    const dbOrder = await prisma.order.upsert({
      where: { shopifyId: order.id },
      create: { shopifyId: order.id, ...data },
      update: data,
    });

    await ensureBox(dbOrder);

    for (const edge of order.lineItems.edges) {
      const li = edge.node;
      const customAttributes = personalizationAttributes(li);
      await prisma.lineItem.upsert({
        where: { shopifyId: li.id },
        create: {
          shopifyId: li.id,
          orderId: dbOrder.id,
          title: li.title,
          variantTitle: li.variantTitle,
          sku: li.sku,
          quantity: li.quantity,
          customAttributes,
          lastSyncedAt: new Date(),
        },
        update: {
          orderId: dbOrder.id,
          title: li.title,
          variantTitle: li.variantTitle,
          sku: li.sku,
          quantity: li.quantity,
          customAttributes,
          lastSyncedAt: new Date(),
        },
      });
      lineItemsSynced += 1;
    }
  }

  const { count: ordersClosed } = await prisma.order.updateMany({
    where: {
      source: "shopify",
      stillOpenInShopify: true,
      shopifyId: { notIn: seenShopifyIds.length > 0 ? seenShopifyIds : ["__none__"] },
    },
    data: { stillOpenInShopify: false, lastSyncedAt: new Date() },
  });

  // Sincronizar produtos (so pro link automatico do site) e independente
  // de pedidos -- se o token ainda nao tem escopo read_products, isso nao
  // pode derrubar o sync de pedidos que ja funcionou.
  let productsSynced = 0;
  let productsError: string | null = null;
  try {
    productsSynced = await syncProducts();
  } catch (err) {
    productsError = err instanceof Error ? err.message : "Erro desconhecido ao sincronizar produtos.";
  }

  // Assinaturas recorrentes do Mercado Pago (nao passam pelo Shopify). Tambem
  // independente: sem token ou com erro na API, o sync do Shopify segue valendo.
  let mpOrdersSynced = 0;
  let mpError: string | null = null;
  if (mercadoPagoConfigured()) {
    try {
      mpOrdersSynced = await syncMercadoPago();
    } catch (err) {
      mpError = err instanceof Error ? err.message : "Erro desconhecido ao sincronizar o Mercado Pago.";
    }
  }

  return {
    ordersSynced: openOrders.length,
    lineItemsSynced,
    ordersClosed,
    productsSynced,
    productsError,
    mpOrdersSynced,
    mpError,
  };
}

// Cada cobranca aprovada de assinatura nos ultimos MP_JANELA_DIAS dias vira
// um pedido de 1 item (o plano). O Mercado Pago nao tem endereco nem itens,
// so plano + valor + pagador. Como la nao existe "cumprido", o pedido some
// das telas quando a caixa dele e marcada como despachada (ver OPEN_PAID em
// queries.ts) -- por isso o sync nunca reabre nem mexe em pedido ja existente
// alem dos dados da cobranca. Cobranca que deixou de estar paga (estorno)
// sai das telas pelo financialStatus.
async function syncMercadoPago(): Promise<number> {
  const desde = new Date(Date.now() - MP_JANELA_DIAS * 24 * 60 * 60 * 1000);
  const subscriptions = await fetchSubscriptions();
  let synced = 0;

  for (const sub of subscriptions) {
    const lastCharged = sub.summarized?.last_charged_date
      ? new Date(sub.summarized.last_charged_date)
      : null;
    if (!lastCharged || lastCharged < desde) continue;

    const customerId = `mp:${sub.payer_id}`;
    const nome = [sub.payer_first_name, sub.payer_last_name].filter(Boolean).join(" ").trim();
    // Pre-preenche o nome da cliente, mas nunca sobrescreve um digitado a mao.
    if (nome) {
      await prisma.customer.upsert({
        where: { id: customerId },
        create: { id: customerId, nome },
        update: {},
      });
    }

    const { title, variantTitle } = planTitle(sub.reason);
    const notPaid: string[] = [];

    for (const charge of await fetchCharges(sub.id)) {
      const orderDate = new Date(charge.debit_date ?? charge.date_created);
      if (orderDate < desde) continue;

      const externalId = `mp:${charge.id}`;
      if (!isPaidCharge(charge)) {
        notPaid.push(externalId);
        continue;
      }

      const data = {
        name: `MP-${String(charge.id).slice(-6)}`,
        orderDate,
        prazoLimite: addBusinessDays(orderDate, SLA_DIAS_UTEIS),
        financialStatus: "PAID",
        source: "mercadopago",
        totalPrice: String(charge.transaction_amount),
        currency: charge.currency_id || "BRL",
        customerId,
        stillOpenInShopify: true,
        lastSyncedAt: new Date(),
      };

      const dbOrder = await prisma.order.upsert({
        where: { shopifyId: externalId },
        create: { shopifyId: externalId, adminUrl: null, ...data },
        update: data,
      });
      await ensureBox(dbOrder);

      await prisma.lineItem.upsert({
        where: { shopifyId: `${externalId}:item` },
        create: {
          shopifyId: `${externalId}:item`,
          orderId: dbOrder.id,
          title,
          variantTitle,
          quantity: 1,
          lastSyncedAt: new Date(),
        },
        update: { title, variantTitle, quantity: 1, lastSyncedAt: new Date() },
      });
      synced += 1;
    }

    if (notPaid.length > 0) {
      await prisma.order.updateMany({
        where: { source: "mercadopago", shopifyId: { in: notPaid }, financialStatus: "PAID" },
        data: { financialStatus: "NOT_PAID", lastSyncedAt: new Date() },
      });
    }
  }

  return synced;
}

// Atualiza titulo + link no site de todos os produtos -- so isso, pro
// "Link do site" automatico na tela Agrupado por item. Vai em lotes (um
// INSERT ... ON CONFLICT por lote) porque a loja tem centenas de produtos
// e gravar um por um levava minutos.
async function syncProducts(): Promise<number> {
  const products = await fetchAllProducts();
  const LOTE = 300;

  for (let i = 0; i < products.length; i += LOTE) {
    const lote = products.slice(i, i + LOTE);
    const ids = lote.map(() => randomUUID());
    const shopifyIds = lote.map((p) => p.id);
    const titles = lote.map((p) => p.title);
    const urls = lote.map((p) => p.onlineStoreUrl);

    await prisma.$executeRaw`
      INSERT INTO "ShopifyProduct"
        ("id", "shopifyProductId", "title", "url", "lastSyncedAt", "createdAt", "updatedAt")
      SELECT t.id, t.sp, t.title, t.url, now(), now(), now()
      FROM unnest(${ids}::text[], ${shopifyIds}::text[], ${titles}::text[], ${urls}::text[])
        AS t(id, sp, title, url)
      ON CONFLICT ("shopifyProductId") DO UPDATE SET
        "title" = EXCLUDED."title",
        "url" = EXCLUDED."url",
        "lastSyncedAt" = now(),
        "updatedAt" = now()
    `;
  }

  return products.length;
}
