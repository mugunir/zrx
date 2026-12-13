import { OrderHistory } from "@/components/app/order-history";
import { GttOrders } from "@/components/app/gtt-orders";
import { requireViewer } from "@/lib/auth/viewer";
import { getGttHistory, getOrderHistory } from "@/lib/data/orders";

export const metadata = { title: "Orders" };

export default async function OrdersPage() {
  const viewer = await requireViewer();
  const [orders, gtts] = await Promise.all([
    getOrderHistory(viewer.player.id),
    getGttHistory(viewer.player.id),
  ]);

  return (
    <div className="space-y-4">
      <div className="pb-1">
        <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-mint/70">
          Trading
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">
          Orders
        </h1>
        <p className="mt-1 text-[13px] text-white/40">
          Every paper order, fill and GTT for {viewer.player.name}.
        </p>
      </div>

      <OrderHistory orders={orders} />
      <GttOrders rows={gtts} />
    </div>
  );
}
