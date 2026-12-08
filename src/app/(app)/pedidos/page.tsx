import Link from "next/link";
import { getCustomerNames, getOpenOrders } from "@/lib/queries";
import {
  formatDiasRestantes,
  getDiasRestantes,
  getPriority,
  PRIORITY_LABEL,
  PRIORITY_ORDER,
  PRIORITY_TONE,
  type Priority,
} from "@/lib/priority";
import { PriorityBadge } from "@/components/PriorityBadge";
import { OrderSelectBox, OrderSelectionProvider, SelectAllBox } from "@/components/OrderSelection";
import { KitBadge } from "@/components/KitBadge";
import { SubscriptionBadge } from "@/components/SubscriptionBadge";
import { isSubscriptionOrder } from "@/lib/subscriptions";
import { isKitOnlyOrder, kitsFirst } from "@/lib/kits";
import { loadUpExpressTitles } from "@/lib/upExpress";
import { UnicaBoxBadge } from "@/components/UnicaBoxBadge";
import { isUnicaBoxOrder } from "@/lib/unicaBox";
import { unicaBoxLast } from "@/lib/unicaBox";
import { FiltrosPedidos } from "@/components/FiltrosPedidos";
import { ResumoFiltro } from "@/components/ResumoFiltro";
import {
  countPecas,
  filterOrders,
  hasFilters,
  hrefWith,
  paramsToRecord,
  parseOrderFilters,
  pendingTotals,
  productOptions,
  shippingOptions,
} from "@/lib/orderFilters";

export const dynamic = "force-dynamic";

const DIAS_TONE_TEXT = {
  vinho: "text-vinho",
  ocre: "text-ocre",
  oliva: "text-oliva",
};

export default async function PedidosPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const filtros = parseOrderFilters(sp);
  const params = paramsToRecord(sp);
  const filtro = filtros.prioridade ?? null;

  await loadUpExpressTitles();
  const orders = await getOpenOrders();
  const now = new Date();
  // Os botoes de prazo (Atrasado, Sai hoje...) contam os pedidos que passam
  // nos OUTROS filtros ligados; a lista aplica todos.
  const semPrazo = filterOrders(orders, { ...filtros, prioridade: undefined }, now);
  const nomes = await getCustomerNames(semPrazo.map((o) => o.customerId));
  // Unica Box (assinatura paga antecipada, prazo especial) nunca conta como atrasado.
  const comPrioridade = semPrazo.map((order) => ({
    order,
    priority: (isUnicaBoxOrder(order.lineItems)
      ? "unica_box"
      : getPriority(order.prazoLimite, now)) as Priority | "unica_box",
  }));
  const filtrados = unicaBoxLast(
    kitsFirst(
      (filtro ? comPrioridade.filter((o) => o.priority === filtro) : comPrioridade).map((o) => ({
        ...o,
        lineItems: o.order.lineItems,
      }))
    )
  );
  const totalUnicaBox = comPrioridade.filter((o) => o.priority === "unica_box").length;

  return (
    <OrderSelectionProvider>
    <div className="space-y-4">
      <FiltrosPedidos params={params} filtros={filtros} produtos={productOptions(orders)} fretes={shippingOptions(orders)} />
      {hasFilters(filtros) && (
        <ResumoFiltro
          filtrados={filtrados.length}
          total={orders.length}
          pecas={filtrados.reduce((s, o) => s + countPecas(o), 0)}
          aProduzir={pendingTotals(filtrados)}
        />
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={hrefWith("/pedidos", params, { prioridade: "" })}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
            !filtro ? "bg-vinho text-white" : "bg-border-soft text-ink/70 hover:bg-border"
          }`}
        >
          Todos ({comPrioridade.length})
        </Link>
        {PRIORITY_ORDER.map((p) => {
          const count = comPrioridade.filter((o) => o.priority === p).length;
          return (
            <Link
              key={p}
              href={hrefWith("/pedidos", params, { prioridade: p })}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                filtro === p ? "bg-vinho text-white" : "bg-border-soft text-ink/70 hover:bg-border"
              }`}
            >
              {PRIORITY_LABEL[p]} ({count})
            </Link>
          );
        })}
        {totalUnicaBox > 0 && (
          <Link
            href={hrefWith("/pedidos", params, { prioridade: "unica_box" })}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              filtro === "unica_box" ? "bg-vinho text-white" : "bg-border-soft text-ink/70 hover:bg-border"
            }`}
          >
            Unica Box ({totalUnicaBox})
          </Link>
        )}
      </div>

      <div className="overflow-x-auto rounded-[10px] border border-border">
        <table className="w-full min-w-[560px] border-collapse text-sm">
          <thead>
            <tr className="bg-header-bg">
              <th className="w-10 py-2.5 pl-3.5 text-left">
                <SelectAllBox ids={filtrados.map((o) => o.order.id)} label="" />
              </th>
              <th className="px-3.5 py-2.5 text-left text-[11px] font-bold text-muted">Pedido</th>
              <th className="px-3.5 py-2.5 text-left text-[11px] font-bold text-muted">Cliente</th>
              <th className="px-3.5 py-2.5 text-left text-[11px] font-bold text-muted">Itens</th>
              <th className="px-3.5 py-2.5 text-left text-[11px] font-bold text-muted">Prazo</th>
              <th className="px-3.5 py-2.5 text-left text-[11px] font-bold text-muted">Status</th>
            </tr>
          </thead>
          <tbody>
            {filtrados.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3.5 py-6 text-center text-muted">
                  Nenhum pedido encontrado.
                </td>
              </tr>
            )}
            {filtrados.map(({ order, priority }) => {
              const pendentes = order.lineItems.filter((li) => li.statusProducao === "pendente").length;
              const dias = getDiasRestantes(order.prazoLimite, now);
              return (
                <tr key={order.id} className="border-t border-border-soft hover:bg-header-bg">
                  <td className="w-10 py-3 pl-3.5">
                    <OrderSelectBox id={order.id} label={order.name} />
                  </td>
                  <td className="px-3.5 py-3">
                    <Link href={`/pedidos/${order.id}`} className="font-semibold text-ink hover:underline">
                      {order.name}
                    </Link>
                    {isKitOnlyOrder(order.lineItems) && (
                      <span className="ml-2">
                        <KitBadge titles={order.lineItems.map((li) => li.title)} />
                      </span>
                    )}
                    {isSubscriptionOrder(order) && (
                      <span className="ml-2">
                        <SubscriptionBadge />
                      </span>
                    )}
                  </td>
                  <td className="px-3.5 py-3 text-ink">
                    {(order.customerId && nomes[order.customerId]) || <span className="text-muted">—</span>}
                  </td>
                  <td className="px-3.5 py-3 text-muted">
                    {order.lineItems.length} item{order.lineItems.length === 1 ? "" : "s"} (
                    {pendentes} pendente{pendentes === 1 ? "" : "s"})
                  </td>
                  {priority === "unica_box" ? (
                    <td className="px-3.5 py-3 text-muted">prazo especial</td>
                  ) : (
                    <td className={`px-3.5 py-3 font-semibold ${DIAS_TONE_TEXT[PRIORITY_TONE[priority]]}`}>
                      {formatDiasRestantes(dias)}
                    </td>
                  )}
                  <td className="px-3.5 py-3">
                    {priority === "unica_box" ? <UnicaBoxBadge /> : <PriorityBadge priority={priority} />}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
    </OrderSelectionProvider>
  );
}
