// This screen shows the user's Study Section earned balance, held escrow, and transaction ledger.
import { useEffect, useState } from "react";
import { getStudyAuth, studyApi } from "../api";
import { isStudyOrCampusAdmin, stCard, stChip, taka, timeAgo } from "../utils";
import AdminCommissionCard from "./AdminCommissionCard";
import { Breadcrumb, CourseChip, Empty, ErrorBox, Spinner } from "./shared";
import StudyTabs from "./StudyTabs";

const TX_STYLES = {
  hold: "bg-sky-50 text-sky-700",
  release: "bg-emerald-50 text-emerald-700",
  commission: "bg-violet-50 text-violet-700",
  refund: "bg-orange-50 text-orange-800",
};

// Renders wallet balance cards, admin commission controls, and linked StTransaction history.
export default function WalletLedger() {
  const { user } = getStudyAuth();
  const isAdmin = isStudyOrCampusAdmin(user);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  // Loads wallet balances, active commission percentage, and transaction history.
  async function loadWallet() {
    setLoading(true);
    try {
      const res = await studyApi.wallet();
      setData(res);
      setError(null);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadWallet(); }, []);

  const wallet = data?.wallet || { earnedBalance: 0, escrowBalance: 0 };
  const transactions = data?.transactions || [];

  return (
    <div>
      <Breadcrumb items={[{ label: "Study", to: "#/" }, { label: "Balance & Ledger" }]} />
      <h1 className="text-3xl font-bold tracking-tight">Balance & Ledger</h1>
      <p className="mt-1 text-sm text-kd-mute">
        Earned balances and held funds settled from Study&apos;s existing SSLCOMMERZ escrow flow. No separate deposit or withdrawal gateway is used.
      </p>

      <div className="mt-6"><StudyTabs active="wallet" /></div>
      <ErrorBox error={error} className="mt-4" />

      {loading && <Spinner />}
      {!loading && data && (
        <div className="mt-6 space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className={`${stCard} p-5`}>
              <p className="text-xs font-semibold uppercase tracking-wide text-kd-mute">Earned balance</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-700">{taka(wallet.earnedBalance)}</p>
              <p className="mt-1 text-xs text-kd-mute">Net released after commission</p>
            </div>
            <div className={`${stCard} p-5`}>
              <p className="text-xs font-semibold uppercase tracking-wide text-kd-mute">Held in escrow</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-sky-700">{taka(wallet.escrowBalance)}</p>
              <p className="mt-1 text-xs text-kd-mute">Protected by hosted SSLCOMMERZ</p>
            </div>
            <div className={`${stCard} p-5`}>
              <p className="text-xs font-semibold uppercase tracking-wide text-kd-mute">Platform commission</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{data.commissionPercent}%</p>
              <p className="mt-1 text-xs text-kd-mute">Auto-confirm after {data.autoConfirmHours}h</p>
            </div>
          </div>

          {isAdmin && (
            <AdminCommissionCard onUpdated={(pct) => setData((prev) => ({ ...prev, commissionPercent: pct }))} />
          )}

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Transaction history ({transactions.length})</h2>
            {transactions.length === 0 ? (
              <Empty title="No transactions yet">Escrow holds, releases, commissions, and refunds will appear here automatically.</Empty>
            ) : (
              <div className={`${stCard} overflow-x-auto`}>
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="border-b border-kd-line bg-neutral-50 text-xs uppercase tracking-wide text-kd-mute">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Type</th>
                      <th className="px-4 py-3 font-semibold">Linked request</th>
                      <th className="px-4 py-3 font-semibold">Note</th>
                      <th className="px-4 py-3 font-semibold">When</th>
                      <th className="px-4 py-3 text-right font-semibold">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-kd-line">
                    {transactions.map((tx) => {
                      const isCredit = tx.direction === "credit";
                      return (
                        <tr key={tx._id} className="hover:bg-neutral-50/70">
                          <td className="px-4 py-3"><span className={`${stChip} ${TX_STYLES[tx.type] || "bg-gray-100 text-gray-700"}`}>{tx.type}</span></td>
                          <td className="px-4 py-3">
                            {tx.topic ? (
                              <a href={`#/topics/${tx.topic._id}`} className="inline-flex flex-wrap items-center gap-1.5 font-medium text-indigo-700 hover:underline">
                                <CourseChip code={tx.topic.course} />
                                <span className="max-w-[200px] truncate">{tx.topic.title}</span>
                              </a>
                            ) : <span className="text-kd-mute">—</span>}
                            {tx.escrow?.tranId && <p className="text-[11px] text-kd-mute">SSLCOMMERZ · {tx.escrow.tranId}</p>}
                          </td>
                          <td className="px-4 py-3 text-xs text-kd-mute">{tx.note || "—"}</td>
                          <td className="px-4 py-3 text-xs text-kd-mute whitespace-nowrap">{timeAgo(tx.createdAt)}</td>
                          <td className={`px-4 py-3 text-right font-semibold tabular-nums whitespace-nowrap ${isCredit ? "text-emerald-700" : "text-red-600"}`}>
                            {isCredit ? "+" : "−"}{taka(tx.amount)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
