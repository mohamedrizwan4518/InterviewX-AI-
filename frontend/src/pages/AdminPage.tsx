import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, IndianRupee, Shield, Server, Users } from "lucide-react";
import { Navbar } from "../components/Navbar";
import { api } from "../services/api";
import { useAuthStore } from "../stores/authStore";

interface AdminMetrics {
  users_count: number;
  sessions_count: number;
  active_sessions: number;
  completed_sessions: number;
}

interface AdminUserRow {
  id: string;
  email: string;
  full_name: string;
  role: string;
  subscription_tier: string;
  is_active: boolean;
  is_verified: boolean;
}

interface AdminTxns {
  total_inr_collected: number;
  transactions: Array<{
    id: string;
    user_id: string;
    plan_tier: string;
    amount_inr: number;
    gateway: string;
    status: string;
    receipt_number: string;
    upi_utr: string | null;
    razorpay_payment_id: string | null;
  }>;
}

export function AdminPage() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();

  const { data: metrics } = useQuery<AdminMetrics>({
    queryKey: ["admin-metrics"],
    queryFn: async () => (await api.get("/admin/metrics")).data,
    enabled: user?.role === "admin",
  });

  const { data: users = [] } = useQuery<AdminUserRow[]>({
    queryKey: ["admin-users"],
    queryFn: async () => (await api.get("/admin/users")).data,
    enabled: user?.role === "admin",
  });

  const { data: revData } = useQuery<AdminTxns>({
    queryKey: ["admin-transactions"],
    queryFn: async () => (await api.get("/billing/admin/transactions")).data,
    enabled: user?.role === "admin",
  });

  const tierMutation = useMutation({
    mutationFn: async ({ id, subscription_tier }: { id: string; subscription_tier: string }) =>
      api.patch(`/admin/users/${id}`, { subscription_tier }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-users"] }),
  });

  const approveMutation = useMutation({
    mutationFn: async (txnId: string) =>
      api.post(`/billing/admin/transactions/${txnId}/approve`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-transactions"] });
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
  });

  if (user?.role !== "admin") {
    return (
      <div className="min-h-screen bg-canvas text-[#FAF8F5]">
        <Navbar />
        <main className="mx-auto max-w-2xl px-4 py-16 text-center">
          <div className="glass-card p-8 space-y-3">
            <Shield className="h-8 w-8 accent-text mx-auto" />
            <h1 className="text-xl font-bold text-[#FAF8F5]">Administrator Access Required</h1>
            <p className="text-sm text-slate-400">
              Your account is signed in with the <strong>{user?.role}</strong> role. Administrator
              privileges are required to view system monitoring and subscription controls.
            </p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas text-[#FAF8F5]">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        <div className="studio-surface-accent rounded-2xl p-6 flex items-center justify-between">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-widest accent-text">
              Privacy-Preserving Console
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-[#FAF8F5]">
              Admin &amp; System Health
            </h1>
          </div>
          <Server className="h-6 w-6 accent-text" />
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          {[
            ["INR Revenue", `₹${(revData?.total_inr_collected ?? 0).toLocaleString("en-IN")}`],
            ["Total Users", metrics?.users_count ?? 0],
            ["Total Sessions", metrics?.sessions_count ?? 0],
            ["Active Sessions", metrics?.active_sessions ?? 0],
            ["Completed Sessions", metrics?.completed_sessions ?? 0],
          ].map(([label, val]) => (
            <div key={String(label)} className="glass-card p-5">
              <span className="text-xs text-slate-400">{label}</span>
              <p className="mt-2 font-mono text-2xl font-bold text-[#FAF8F5]">{val}</p>
            </div>
          ))}
        </div>

        <div className="glass-card p-6">
          <h2 className="text-base font-semibold text-[#FAF8F5] flex items-center gap-2 mb-4">
            <Users className="h-4 w-4 accent-text" />
            User &amp; Subscription Management
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/[0.08] text-slate-400">
                <tr>
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Email</th>
                  <th className="py-2 pr-4">Role</th>
                  <th className="py-2 pr-4">Subscription Tier</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 pr-4 font-medium text-[#FAF8F5]">{u.full_name}</td>
                    <td className="py-3 pr-4 text-slate-300">{u.email}</td>
                    <td className="py-3 pr-4 uppercase text-slate-400">{u.role}</td>
                    <td className="py-3 pr-4">
                      <select
                        value={u.subscription_tier}
                        onChange={(e) =>
                          tierMutation.mutate({ id: u.id, subscription_tier: e.target.value })
                        }
                        className="rounded-lg border border-white/[0.12] bg-inset px-2.5 py-1 text-xs text-[#FAF8F5]"
                      >
                        <option value="free">Free</option>
                        <option value="pro">Pro</option>
                        <option value="premium">Premium</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="glass-card p-6">
          <h2 className="text-base font-semibold text-white flex items-center gap-2 mb-4">
            <IndianRupee className="h-4 w-4 text-emerald-400" />
            INR Payments &amp; Bank Settlement Queue
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="py-2 pr-4">Receipt</th>
                  <th className="py-2 pr-4">Plan</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2 pr-4">Reference / UTR</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {(revData?.transactions ?? []).map((t) => (
                  <tr key={t.id}>
                    <td className="py-2.5 pr-4 font-mono text-slate-300">{t.receipt_number}</td>
                    <td className="py-2.5 pr-4 capitalize text-white">{t.plan_tier}</td>
                    <td className="py-2.5 pr-4 font-mono text-white">
                      ₹{t.amount_inr.toLocaleString("en-IN")}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-slate-400">
                      {t.razorpay_payment_id || t.upi_utr || "—"}
                    </td>
                    <td className="py-2.5 pr-4">{t.status}</td>
                    <td className="py-2.5 pr-4">
                      {t.status !== "paid" && (
                        <button
                          onClick={() => approveMutation.mutate(t.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-500"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          Approve
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
