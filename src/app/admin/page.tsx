import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BadgeDollarSign,
  CakeSlice,
  ClipboardList,
  Clock3,
  Star,
  UserPlus,
} from "lucide-react";
import { getStore } from "@/lib/store";
import { ORDER_STATUS_META } from "@/lib/constants";
import { getWhatsAppSendHealth } from "@/lib/whatsapp/log";
import { formatBDT, formatDateTime } from "@/lib/utils";
import { AnimIcon } from "@/components/ui/anim-icon";
import { PieStat, BarStat } from "@/components/admin/charts";

export const metadata: Metadata = { title: "Overview" };

const OCCASION_LABEL: Record<string, string> = {
  birthday: "জন্মদিন",
  anniversary: "বার্ষিকী",
  occasion: "অনুষ্ঠান",
  gift: "উপহার",
  others: "অন্যান্য",
};

export default async function AdminOverviewPage() {
  const store = getStore();
  const [stats, orders, recentUsers, waHealth] = await Promise.all([
    store.getDashboardStats(),
    // The overview only previews a handful of rows — don't ship the whole table.
    store.listOrders({ limit: 6 }),
    store.listUsers({ limit: 6 }),
    // Meta can block the WhatsApp app outright; surface that here too.
    getWhatsAppSendHealth(),
  ]);
  const recent = orders;

  const cards = [
    {
      label: "সক্রিয় অর্ডার",
      value: String(stats.total_orders),
      sub: `${stats.delivered_orders} ডেলিভারি সম্পন্ন · বাতিল বাদে`,
      icon: ClipboardList,
      tone: "bg-brand/12 text-brand-strong",
    },
    {
      label: "পেন্ডিং অর্ডার",
      value: String(stats.pending_orders),
      sub: "কনফার্ম / বেকিং চলছে",
      icon: Clock3,
      tone: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
    },
    {
      label: "মোট আয়",
      value: formatBDT(stats.revenue),
      sub: "বাতিল বাদে realized আয়",
      icon: BadgeDollarSign,
      tone: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "গড় রেটিং",
      value: stats.avg_rating ? `${stats.avg_rating} / 5` : "—",
      sub: `${stats.total_reviews} টি রিভিউ`,
      icon: Star,
      tone: "bg-violet-500/15 text-violet-600 dark:text-violet-400",
    },
    {
      label: "মোট অ্যাকাউন্ট",
      value: String(stats.total_users),
      sub: `${stats.new_users_7d} নতুন — গত ৭ দিনে`,
      icon: UserPlus,
      tone: "bg-sky-500/15 text-sky-600 dark:text-sky-400",
    },
  ];

  const occasionData = stats.orders_by_occasion.map((d) => ({
    name: OCCASION_LABEL[d.name] ?? d.name,
    value: d.value,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">সারসংক্ষেপ</h1>
          <p className="mt-1 text-sm text-muted">
            দোকানের বর্তমান অবস্থা — অর্ডার, রিভিউনিউ ও পণ্যের এক নজরে
          </p>
        </div>
        <Link href="/admin/orders" className="btn btn-soft btn-sm">
          সব অর্ডার <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </div>

      {waHealth.blocked && (
        <div className="card flex flex-wrap items-center justify-between gap-3 border-rose-500/40 bg-rose-500/10 p-5">
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400"
              aria-hidden
            />
            <div>
              <p className="font-bold">WhatsApp মেসেজ পাঠানো বন্ধ</p>
              <p className="mt-1 text-sm text-muted">
                Meta API অ্যাক্সেস ব্লকড করেছে — Business Verification অনুমোদনের পরই মেসেজ
                (ও ফোন ভেরিফিকেশন) আবার চালু হবে।
              </p>
            </div>
          </div>
          <Link href="/admin/whatsapp" className="btn btn-soft btn-sm">
            WhatsApp লগ দেখুন
          </Link>
        </div>
      )}

      {/* stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {cards.map((c) => (
          <section key={c.label} className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-muted">{c.label}</p>
                <p className="mt-2 font-display text-2xl font-extrabold">{c.value}</p>
                <p className="mt-1 text-xs text-muted">{c.sub}</p>
              </div>
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${c.tone}`}>
                <c.icon className="h-5 w-5" aria-hidden />
              </span>
            </div>
          </section>
        ))}
      </div>

      {/* charts */}
      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <PieStat title="অর্ডার — Occasion অনুযায়ী" data={occasionData} />
        <PieStat title="পেমেন্ট মেথড" data={stats.orders_by_payment} />
        <PieStat title="Promo কোড ব্যবহার" data={stats.promo_usage} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <BarStat title="শেষ ৭ দিনের রিভিউনিউ" data={stats.revenue_by_day} />

        {/* recent orders */}
        <section className="card overflow-hidden">
          <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
            <h2 className="text-sm font-bold uppercase tracking-wide text-muted">নতুন অর্ডার</h2>
            <Link href="/admin/orders" className="text-xs font-bold text-brand-strong hover:underline">
              সব দেখুন
            </Link>
          </header>

          {recent.length === 0 ? (
            <div className="grid place-items-center gap-2 py-14 text-center">
              <AnimIcon name="receipt" className="h-8 w-8" aria-hidden />
              <p className="text-sm font-semibold text-muted">এখনো কোনো অর্ডার নেই</p>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {recent.map((o) => {
                const meta = ORDER_STATUS_META[o.order_status];
                return (
                  <li key={o.id}>
                    <Link
                      href={`/admin/orders/${o.id}`}
                      className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-fg/[0.03]"
                    >
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand-strong">
                        <CakeSlice className="h-4 w-4" aria-hidden />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold">{o.order_no}</p>
                        <p className="truncate text-xs text-muted">
                          {o.customer_name} · {formatDateTime(o.created_at)}
                        </p>
                      </div>
                      <span className={`badge ${meta.color} hidden sm:inline-flex`}>{meta.bn}</span>
                      <span className="shrink-0 text-sm font-extrabold">{formatBDT(o.total)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* recently created accounts */}
        <section className="card overflow-hidden">
          <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
            <h2 className="text-sm font-bold uppercase tracking-wide text-muted">সাম্প্রতিক অ্যাকাউন্ট</h2>
            <Link href="/admin/users" className="text-xs font-bold text-brand-strong hover:underline">
              সব দেখুন
            </Link>
          </header>

          {recentUsers.length === 0 ? (
            <div className="grid place-items-center gap-2 py-14 text-center">
              <AnimIcon name="user" className="h-8 w-8" aria-hidden />
              <p className="text-sm font-semibold text-muted">এখনো কোনো অ্যাকাউন্ট নেই</p>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {recentUsers.map((u) => (
                <li key={u.id}>
                  <Link
                    href="/admin/users"
                    className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-fg/[0.03]"
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400">
                      <UserPlus className="h-4 w-4" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{u.name}</p>
                      <p className="truncate text-xs text-muted">
                        {u.email || u.phone} · {formatDateTime(u.created_at)}
                      </p>
                    </div>
                    {u.is_blocked && <span className="badge bg-red-500/15 text-red-600 dark:text-red-400">ব্লক</span>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {stats.total_products === 0 && (
        <div className="card flex flex-wrap items-center justify-between gap-3 border-brand/30 bg-brand/5 p-5">
          <div>
            <p className="font-bold">কোনো কেক এখনো যোগ করা হয়নি</p>
            <p className="mt-1 text-sm text-muted">প্রথম কেক যোগ করলেই সাইটে দেখা যাবে।</p>
          </div>
          <Link href="/admin/cakes/new" className="btn btn-primary btn-sm">
            + নতুন কেক
          </Link>
        </div>
      )}
    </div>
  );
}
