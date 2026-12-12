import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  IndianRupee,
  Landmark,
  Receipt,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { Navbar } from "../components/Navbar";
import { api } from "../services/api";
import { useAuthStore } from "../stores/authStore";

interface BillingPlan {
  tier: string;
  name: string;
  monthly_inr: number;
  annual_inr: number;
  features: string[];
}

interface PlansPayload {
  currency: string;
  billing_enabled: boolean;
  free_launch_mode: boolean;
  plans: BillingPlan[];
  razorpay_configured: boolean;
  direct_upi_configured: boolean;
  merchant_name: string;
  merchant_upi_id: string | null;
  settlement_note: string;
}

interface BillingTxn {
  id: string;
  plan_tier: string;
  billing_cycle: string;
  amount_inr: number;
  currency: string;
  gateway: string;
  status: string;
  receipt_number: string;
  razorpay_payment_id: string | null;
  upi_utr: string | null;
  created_at: string;
}

interface DirectUpiIntent {
  transaction_id: string;
  upi_uri: string;
  merchant_upi_id: string;
  merchant_name: string;
  amount_inr: number;
  receipt_number: string;
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if ((window as unknown as { Razorpay?: unknown }).Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function BillingPage() {
  const { user, fetchMe } = useAuthStore();
  const queryClient = useQueryClient();
  const [cycle, setCycle] = useState<"monthly" | "annual">("monthly");
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [busyTier, setBusyTier] = useState<string | null>(null);
  const [upiIntent, setUpiIntent] = useState<DirectUpiIntent | null>(null);
  const [utrInput, setUtrInput] = useState("");

  const { data: plansData } = useQuery<PlansPayload>({
    queryKey: ["billing-plans"],
    queryFn: async () => (await api.get("/billing/plans")).data,
  });

  const { data: history = [] } = useQuery<BillingTxn[]>({
    queryKey: ["billing-history"],
    queryFn: async () => (await api.get("/billing/history")).data,
  });

  const handleRazorpayPay = async (tier: "pro" | "premium") => {
    setErrorMsg("");
    setStatusMsg("");
    setBusyTier(tier);
    try {
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        setErrorMsg("Unable to load Razorpay Checkout script. Check your internet connection.");
        return;
      }

      const { data: order } = await api.post("/billing/create-order", {
        plan_tier: tier,
        billing_cycle: cycle,
      });

      const RazorpayCtor = (window as unknown as { Razorpay: new (opts: Record<string, unknown>) => { open: () => void } }).Razorpay;
      const rzp = new RazorpayCtor({
        key: order.key_id,
        amount: order.amount_paise,
        currency: "INR",
        name: order.merchant_name,
        description: `${tier.toUpperCase()} (${cycle}) Subscription`,
        order_id: order.order_id,
        prefill: order.prefill,
        theme: { color: "#2563EB" },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verify = await api.post("/billing/verify-payment", response);
            setStatusMsg(verify.data.message);
            await fetchMe();
            queryClient.invalidateQueries({ queryKey: ["billing-history"] });
          } catch {
            setErrorMsg("Payment signature verification failed.");
          }
        },
      });
      rzp.open();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        "Unable to start Razorpay INR checkout.";
      setErrorMsg(msg);
    } finally {
      setBusyTier(null);
    }
  };

  const handleDirectUpi = async (tier: "pro" | "premium") => {
    setErrorMsg("");
    setStatusMsg("");
    try {
      const { data } = await api.post<DirectUpiIntent>("/billing/direct-upi", {
        plan_tier: tier,
        billing_cycle: cycle,
      });
      setUpiIntent(data);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        "Direct UPI is not configured.";
      setErrorMsg(msg);
    }
  };

  const handleSubmitUtr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!upiIntent) return;
    setErrorMsg("");
    try {
      const { data } = await api.post("/billing/submit-upi-utr", {
        transaction_id: upiIntent.transaction_id,
        utr_reference: utrInput,
      });
      setStatusMsg(data.message);
      setUpiIntent(null);
      setUtrInput("");
      queryClient.invalidateQueries({ queryKey: ["billing-history"] });
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        "Could not submit UTR.";
      setErrorMsg(msg);
    }
  };

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="glass-card p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-400">
              INR Payments &amp; Bank Settlement
            </p>
            <h1 className="mt-1 text-2xl font-bold text-white">
              Upgrade Your Plan in Indian Rupees (₹)
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              Current Plan:{" "}
              <span className="font-semibold uppercase text-emerald-400">
                {user?.subscription_tier ?? "free"}
              </span>{" "}
              • UPI (GPay, PhonePe, Paytm), Cards &amp; Netbanking supported
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-slate-700 bg-navy-900 p-1 text-xs">
            <button
              onClick={() => setCycle("monthly")}
              className={`rounded-lg px-3.5 py-1.5 font-semibold ${
                cycle === "monthly" ? "bg-brand-500 text-white" : "text-slate-300"
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setCycle("annual")}
              className={`rounded-lg px-3.5 py-1.5 font-semibold ${
                cycle === "annual" ? "bg-brand-500 text-white" : "text-slate-300"
              }`}
            >
              Annual (2 Months Free)
            </button>
          </div>
        </div>

        {/* Free Launch Banner vs Gateway Readiness */}
        {plansData && plansData.free_launch_mode ? (
          <div className="glass-card border-emerald-500/40 bg-emerald-500/10 p-5 text-xs space-y-1.5">
            <div className="flex items-center gap-2 font-semibold text-emerald-300 text-sm">
              <CheckCircle2 className="h-4 w-4" />
              <span>Free Launch Access Active — ₹0 (All Features Included)</span>
            </div>
            <p className="text-slate-200 leading-relaxed">
              InterviewX AI is currently <strong>100% free of cost</strong>. All interview modes,
              photorealistic Tavus avatar interviews, Live Coding Studio, PDF evaluation reports, and
              AI Career Coach are unlocked for every user with no payment required.
            </p>
          </div>
        ) : (
          plansData &&
          !plansData.razorpay_configured &&
          !plansData.direct_upi_configured && (
            <div className="glass-card border-amber-500/40 bg-amber-500/5 p-5 text-xs space-y-2">
              <div className="flex items-center gap-2 font-semibold text-amber-300">
                <Landmark className="h-4 w-4" />
                <span>Bank Settlement Gateway Setup Required (.env)</span>
              </div>
              <p className="text-slate-300 leading-relaxed">
                To receive real INR payments directly into your Indian bank account, set{" "}
                <code>RAZORPAY_KEY_ID</code> &amp; <code>RAZORPAY_KEY_SECRET</code> (or{" "}
                <code>MERCHANT_UPI_ID</code>) in <code>.env</code>.
              </p>
            </div>
          )
        )}

        {statusMsg && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {(plansData?.plans ?? []).map((plan) => {
            const price = cycle === "annual" ? plan.annual_inr : plan.monthly_inr;
            const isCurrent = user?.subscription_tier === plan.tier;
            return (
              <div
                key={plan.tier}
                className={`glass-card p-6 flex flex-col justify-between ${
                  plan.tier === "premium" ? "border-brand-500/60 ring-1 ring-brand-500/20" : ""
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-white">{plan.name}</h2>
                    {isCurrent && (
                      <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="mt-3 flex items-baseline gap-1 text-3xl font-extrabold text-white font-mono">
                    <IndianRupee className="h-6 w-6 text-brand-400" />
                    {price.toLocaleString("en-IN")}
                    <span className="text-xs font-normal text-slate-400">
                      /{cycle === "annual" ? "year" : "month"}
                    </span>
                  </p>
                  <ul className="mt-5 space-y-2.5 text-xs text-slate-300">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-brand-400 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {plan.tier !== "free" && plansData?.billing_enabled && (
                  <div className="mt-6 space-y-2">
                    <button
                      onClick={() => handleRazorpayPay(plan.tier as "pro" | "premium")}
                      disabled={busyTier === plan.tier}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-500 py-2.5 text-xs font-semibold text-white hover:bg-brand-400 disabled:opacity-60"
                    >
                      <CreditCard className="h-4 w-4" />
                      {busyTier === plan.tier
                        ? "Starting Checkout..."
                        : `Pay ₹${price.toLocaleString("en-IN")} via Razorpay (UPI/Card)`}
                    </button>
                    {plansData?.direct_upi_configured && (
                      <button
                        onClick={() => handleDirectUpi(plan.tier as "pro" | "premium")}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-navy-900 py-2 text-xs font-medium text-slate-200 hover:bg-navy-800"
                      >
                        <Smartphone className="h-3.5 w-3.5 text-emerald-400" />
                        Pay via Direct Bank UPI ({plansData.merchant_upi_id})
                      </button>
                    )}
                  </div>
                )}
                {plan.tier !== "free" && !plansData?.billing_enabled && (
                  <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 py-2.5 text-center text-xs font-semibold text-emerald-300">
                    Included Free During Launch (₹0)
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Direct UPI Payment Box */}
        {upiIntent && (
          <div className="glass-card p-6 border-emerald-500/40 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
              Direct Bank UPI Payment — ₹{upiIntent.amount_inr.toLocaleString("en-IN")}
            </h3>
            <p className="text-xs text-slate-300">
              Pay to UPI ID <strong className="text-white">{upiIntent.merchant_upi_id}</strong>{" "}
              (Receipt: <code>{upiIntent.receipt_number}</code>), or tap the UPI app link below on
              mobile:
            </p>
            <a
              href={upiIntent.upi_uri}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              <Smartphone className="h-4 w-4" />
              Open GPay / PhonePe / Paytm
            </a>
            <form onSubmit={handleSubmitUtr} className="flex flex-wrap gap-2 pt-2">
              <input
                required
                minLength={6}
                value={utrInput}
                onChange={(e) => setUtrInput(e.target.value)}
                placeholder="Enter 12-digit UPI UTR / Transaction Reference"
                className="flex-1 min-w-[240px] rounded-xl border border-slate-700 bg-navy-900 px-3.5 py-2 text-xs text-white"
              />
              <button
                type="submit"
                className="rounded-xl bg-brand-500 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-400"
              >
                Submit UTR for Verification
              </button>
            </form>
          </div>
        )}

        {/* Payment History */}
        <div className="glass-card p-6">
          <h2 className="text-base font-semibold text-white flex items-center gap-2 mb-4">
            <Receipt className="h-4 w-4 text-brand-400" />
            INR Payment History &amp; Receipts
          </h2>
          {history.length === 0 ? (
            <p className="text-xs text-slate-400">No payments made yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="py-2 pr-4">Receipt</th>
                    <th className="py-2 pr-4">Plan</th>
                    <th className="py-2 pr-4">Amount</th>
                    <th className="py-2 pr-4">Gateway</th>
                    <th className="py-2 pr-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {history.map((t) => (
                    <tr key={t.id}>
                      <td className="py-2.5 pr-4 font-mono text-slate-300">{t.receipt_number}</td>
                      <td className="py-2.5 pr-4 capitalize text-white">
                        {t.plan_tier} ({t.billing_cycle})
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-white">
                        ₹{t.amount_inr.toLocaleString("en-IN")}
                      </td>
                      <td className="py-2.5 pr-4 uppercase text-slate-400">{t.gateway}</td>
                      <td className="py-2.5 pr-4">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            t.status === "paid"
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-amber-500/15 text-amber-300"
                          }`}
                        >
                          {t.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
