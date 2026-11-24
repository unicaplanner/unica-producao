// Pedido de assinatura = renovacao do Seal Subscriptions (Shopify) ou
// cobranca recorrente do Mercado Pago.
export function isSubscriptionOrder(order: {
  source: string;
  sealSubscriptionId: string | null;
}): boolean {
  return order.source === "mercadopago" || !!order.sealSubscriptionId;
}
