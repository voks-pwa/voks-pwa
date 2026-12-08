import { useState } from "react";
import { CreditCard, Ticket, Plus, Trash2, Check, Crown, Receipt } from "lucide-react";
import { useAdminPayments, useAdminVouchers } from "../hooks/useAdminPayments";
import { PlansTab, SubscriptionsTab, InvoicesTab } from "@/features/admin/subscription/pages/SubscriptionPage";

const TABS = [
  { key: "payments", label: "Payments", icon: CreditCard },
  { key: "vouchers", label: "Vouchers", icon: Ticket },
  { key: "plans", label: "Plans", icon: Crown },
  { key: "subscriptions", label: "Subscriptions", icon: Receipt },
  { key: "invoices", label: "Invoices", icon: Receipt },
];

const STATUS_COLORS: Record<string, string> = {
  PENDING: "text-yellow-600 bg-yellow-50",
  SUCCESS: "text-green-600 bg-green-50",
  FAILED: "text-red-600 bg-red-50",
  REFUNDED: "text-purple-600 bg-purple-50",
  EXPIRED: "text-gray-500 bg-gray-100",
};

export default function PaymentsPage() {
  const [activeTab, setActiveTab] = useState("payments");

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <h1 className="text-2xl font-black sm:text-3xl">Payments & Subscriptions</h1>

      <div className="flex gap-1 overflow-x-auto rounded-2xl bg-gray-100 p-1">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-medium transition ${
                activeTab === tab.key
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <Icon size={16} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === "payments" && <PaymentsTab />}
      {activeTab === "vouchers" && <VouchersTab />}
      {activeTab === "plans" && <PlansTab />}
      {activeTab === "subscriptions" && <SubscriptionsTab />}
      {activeTab === "invoices" && <InvoicesTab />}
    </div>
  );
}

function PaymentsTab() {
  const { query, updateStatus } = useAdminPayments();
  const payments = query.data ?? [];
  const hasValidStatus = (s: unknown) =>
    typeof s === "string" && ["PENDING", "FAILED"].includes(s);

  if (query.isLoading) {
    return <div className="rounded-3xl bg-white p-8 text-center text-gray-400 shadow">Loading payments...</div>;
  }

  return (
    <div className="overflow-hidden rounded-3xl bg-white shadow">
      <div className="border-b px-6 py-4">
        <span className="text-sm text-gray-500">{payments.length} payment records</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50">
            <tr>
              <th className="p-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">ID</th>
              <th className="p-4 text-right text-xs font-semibold uppercase tracking-wider text-gray-500">Amount</th>
              <th className="p-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Status</th>
              <th className="p-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Created</th>
              <th className="p-4 text-center text-xs font-semibold uppercase tracking-wider text-gray-500">Actions</th>
            </tr>
          </thead>
          <tbody>
            {payments.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-gray-400">
                  No payments yet
                </td>
              </tr>
            ) : (
              payments.map((p) => (
                <tr key={p.id} className="border-t">
                  <td className="p-4 font-mono text-xs">{String(p.id).slice(0, 8)}...</td>
                  <td className="p-4 text-right font-semibold">{(p as { amount?: number }).amount?.toLocaleString() ?? 0}</td>
                  <td className="p-4">
                    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLORS[String((p as { status?: string }).status ?? "pending")] ?? ""}`}>
                      {String((p as { status?: string }).status ?? "pending")}
                    </span>
                  </td>
                  <td className="p-4 text-sm text-gray-500">
                    {p.created_at ? new Date(p.created_at).toLocaleDateString() : "-"}
                  </td>
                  <td className="p-4">
                    {hasValidStatus((p as { status?: string }).status) ? (
                      <button
                        onClick={() => updateStatus.mutate({ paymentId: p.id, status: "SUCCESS" })}
                        className="flex items-center gap-1 rounded-lg bg-green-50 px-2 py-1 text-xs font-medium text-green-700 hover:bg-green-100"
                      >
                        <Check size={13} /> Mark Success
                      </button>
                    ) : (
                      <span className="text-xs text-gray-300">—</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function VouchersTab() {
  const { query, seed, remove } = useAdminVouchers();
  const [showCreate, setShowCreate] = useState(false);
  const [newVoucher, setNewVoucher] = useState({ code: "", total: 0, expiry: "" });
  const vouchers = query.data ?? [];

  if (query.isLoading) {
    return <div className="rounded-3xl bg-white p-8 text-center text-gray-400 shadow">Loading vouchers...</div>;
  }

  return (
    <div className="overflow-hidden rounded-3xl bg-white shadow">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-6 py-4">
        <span className="text-sm text-gray-500">{vouchers.length} vouchers</span>
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="flex items-center gap-1 rounded-lg bg-black px-3 py-1.5 text-xs font-medium text-white hover:bg-gray-800"
        >
          <Plus size={14} /> Seed Voucher
        </button>
      </div>

      {showCreate && (
        <div className="grid grid-cols-1 gap-3 border-b bg-gray-50 p-4 sm:grid-cols-4">
          <input
            type="text"
            placeholder="Product ID"
            value={newVoucher.code}
            onChange={(e) => setNewVoucher({ ...newVoucher, code: e.target.value })}
            className="rounded-lg border px-2 py-1.5 text-sm"
          />
          <input
            type="text"
            placeholder="Voucher Code"
            value={newVoucher.total === 0 ? "" : String(newVoucher.total)}
            onChange={(e) => setNewVoucher({ ...newVoucher, total: Number(e.target.value) || 0 })}
            className="rounded-lg border px-2 py-1.5 text-sm"
          />
          <input
            type="text"
            placeholder="Expiry"
            value={newVoucher.expiry}
            onChange={(e) => setNewVoucher({ ...newVoucher, expiry: e.target.value })}
            className="rounded-lg border px-2 py-1.5 text-sm"
          />
          <button
            onClick={() => {
              if (newVoucher.code.trim()) {
                seed.mutate({
                  productId: newVoucher.code,
                  voucherCode: newVoucher.expiry || newVoucher.code,
                  expiredAt: undefined,
                });
                setNewVoucher({ code: "", total: 0, expiry: "" });
                setShowCreate(false);
              }
            }}
            className="rounded-lg bg-green-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-700"
          >
            Save
          </button>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50">
            <tr>
              <th className="p-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Code</th>
              <th className="p-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Status</th>
              <th className="p-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">User</th>
              <th className="p-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Expires</th>
              <th className="p-4 text-center text-xs font-semibold uppercase tracking-wider text-gray-500">Actions</th>
            </tr>
          </thead>
          <tbody>
            {vouchers.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-gray-400">
                  No vouchers yet
                </td>
              </tr>
            ) : (
              vouchers.map((v) => (
                <tr key={(v as { id: string }).id} className="border-t">
                  <td className="p-4 font-mono text-sm">{(v as { voucher_code?: string }).voucher_code ?? "—"}</td>
                  <td className="p-4">
                    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                      (v as { status?: string }).status === "ASSIGNED"
                        ? "bg-blue-50 text-blue-600"
                        : (v as { status?: string }).status === "USED"
                          ? "bg-gray-100 text-gray-500"
                          : "bg-green-50 text-green-600"
                    }`}>
                      {(v as { status?: string }).status ?? "AVAILABLE"}
                    </span>
                  </td>
                  <td className="p-4 text-sm text-gray-500">
                    {(v as { assigned_user?: string }).assigned_user
                      ? String((v as { assigned_user: string }).assigned_user).slice(0, 8) + "..."
                      : "-"}
                  </td>
                  <td className="p-4 text-sm text-gray-500">
                    {(v as { expired_at?: string }).expired_at
                      ? new Date((v as { expired_at: string }).expired_at).toLocaleDateString()
                      : "-"}
                  </td>
                  <td className="p-4 text-center">
                    <button
                      onClick={() => {
                        if (confirm(`Delete voucher "${(v as { voucher_code?: string }).voucher_code}"?`)) {
                          remove.mutate((v as { id: string }).id);
                        }
                      }}
                      disabled={remove.isPending || (v as { status?: string }).status === "ASSIGNED" || (v as { status?: string }).status === "USED"}
                      className="rounded-lg bg-red-50 p-1.5 text-red-600 hover:bg-red-100 disabled:opacity-30"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}