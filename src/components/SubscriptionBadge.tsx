// Selo de pedido que veio de uma assinatura (Seal ou Mercado Pago).
export function SubscriptionBadge() {
  return (
    <span className="inline-flex items-center rounded-full bg-oliva px-2.5 py-0.5 text-xs font-semibold text-white">
      ↻ Assinatura
    </span>
  );
}
