import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getCustomerNames,
  getGroupableOpenOrders,
  getOrderById,
  getProductInfo,
  getSameCustomerCandidates,
} from "@/lib/queries";
import { formatCustomAttributes, type CustomAttribute } from "@/lib/productGroups";
import { getPriority } from "@/lib/priority";
import { PriorityBadge } from "@/components/PriorityBadge";
import { LineItemCheckbox } from "@/components/LineItemCheckbox";
import { LineItemPrintFile } from "@/components/LineItemPrintFile";
import { KitBadge } from "@/components/KitBadge";
import { SubscriptionBadge } from "@/components/SubscriptionBadge";
import { isSubscriptionOrder } from "@/lib/subscriptions";
import { isKitOnlyOrder } from "@/lib/kits";
import { loadUpExpressTitles } from "@/lib/upExpress";
import { UnicaBoxBadge } from "@/components/UnicaBoxBadge";
import { isUnicaBoxOrder } from "@/lib/unicaBox";
import { ReturnBadge } from "@/components/ReturnBadge";
import { CustomerName } from "@/components/CustomerName";
import { BoxChecklist } from "@/components/BoxChecklist";
import { SameCustomerSuggestion } from "@/components/SameCustomerSuggestion";

export const dynamic = "force-dynamic";

export default async function PedidoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await loadUpExpressTitles();
  const order = await getOrderById(id);
  if (!order) notFound();

  const priority = getPriority(order.prazoLimite);
  const candidatosRaw = await getGroupableOpenOrders(order.id, order.boxId);
  const candidatos = candidatosRaw.map((o) => ({ id: o.id, name: o.name }));
  const mesmoCliente = await getSameCustomerCandidates(order.id);
  const info = await getProductInfo();
  const nomes = await getCustomerNames([order.customerId]);

  return (
    <div className="space-y-6">
      <Link href="/pedidos" className="text-sm text-muted hover:text-ink">
        ← Voltar para pedidos
      </Link>

      <div className="rounded-[10px] border border-border p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-ink">{order.name}</h1>
            <CustomerName
              customerId={order.customerId}
              nome={(order.customerId && nomes[order.customerId]) || null}
            />
          </div>
          <div className="flex items-center gap-2">
            {isKitOnlyOrder(order.lineItems) && <KitBadge titles={order.lineItems.map((li) => li.title)} />}
            {isSubscriptionOrder(order) && <SubscriptionBadge />}
            <ReturnBadge status={order.returnStatus} />
            {order.fulfillmentStatus === "FULFILLED" ? (
              <span className="rounded-full bg-oliva-bg px-2.5 py-0.5 text-xs font-semibold text-oliva ring-1 ring-inset ring-oliva-border">
                Enviado
              </span>
            ) : isUnicaBoxOrder(order.lineItems) ? (
              <UnicaBoxBadge />
            ) : (
              <PriorityBadge priority={priority} />
            )}
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-muted">Data do pedido</dt>
            <dd className="text-ink">{order.orderDate.toLocaleDateString("pt-BR")}</dd>
          </div>
          <div>
            <dt className="text-muted">Prazo limite</dt>
            <dd className="text-ink">
              {isUnicaBoxOrder(order.lineItems)
                ? "Especial (assinatura)"
                : order.prazoLimite.toLocaleDateString("pt-BR")}
            </dd>
          </div>
          <div>
            <dt className="text-muted">Pagamento</dt>
            <dd className="text-ink">{order.financialStatus ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-muted">Total</dt>
            <dd className="text-ink">
              {Number(order.totalPrice).toLocaleString("pt-BR", {
                style: "currency",
                currency: order.currency,
              })}
            </dd>
          </div>
          <div>
            <dt className="text-muted">Frete</dt>
            <dd className="text-ink">{order.shippingMethod ?? "—"}</dd>
          </div>
        </dl>

        <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
          {order.adminUrl && (
            <a
              href={order.adminUrl}
              target="_blank"
              rel="noreferrer"
              className="text-vinho hover:underline"
            >
              Abrir no admin do Shopify →
            </a>
          )}
          <a
            href={`/imprimir/pedido/${order.id}`}
            target="_blank"
            rel="noreferrer"
            className="text-vinho hover:underline"
          >
            Imprimir ficha A5
          </a>
        </div>
      </div>

      <div className="overflow-hidden rounded-[10px] border border-border">
        <h2 className="border-b border-border-soft bg-header-bg px-4 py-3 text-[11px] font-bold text-muted">
          Itens do pedido
        </h2>
        <ul className="divide-y divide-border-soft">
          {order.lineItems.map((item) => {
            const texto = formatCustomAttributes(
              (item.customAttributes as CustomAttribute[] | null) ?? []
            );
            const itemKey = `${item.title}::${item.variantTitle ?? ""}`;
            return (
              <li key={item.id} className="flex items-center justify-between gap-4 px-4 py-3">
                <div>
                  <div className="flex items-center gap-2 font-semibold text-ink">
                    <span>
                      {item.quantity}× {item.title}
                    </span>
                    <LineItemPrintFile itemKey={itemKey} initialUrl={info[itemKey]?.printUrl ?? null} />
                  </div>
                  {item.variantTitle && <p className="text-sm text-muted">{item.variantTitle}</p>}
                  {item.sku && <p className="text-xs text-muted/70">SKU {item.sku}</p>}
                  {texto && (
                    <p className="mt-1 inline-block rounded-full bg-ocre-bg px-2 py-0.5 text-xs font-semibold text-ocre">
                      {texto}
                    </p>
                  )}
                </div>
                <LineItemCheckbox
                  lineItemId={item.id}
                  produzido={item.statusProducao === "produzido"}
                />
              </li>
            );
          })}
        </ul>
      </div>

      <div className="overflow-hidden rounded-[10px] border border-border">
        <h2 className="border-b border-border-soft bg-header-bg px-4 py-3 text-[11px] font-bold text-muted">
          Embalagem
        </h2>
        <div className="p-4">
          {order.box && <SameCustomerSuggestion boxId={order.box.id} candidatos={mesmoCliente} />}
          <BoxChecklist orderId={order.id} box={order.box} candidatos={candidatos} />
        </div>
      </div>
    </div>
  );
}
