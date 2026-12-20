"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AdminShell, Button, Card, Loading, Notice, inputCls, labelCls, useQueryParam } from "@/components/ui";
import { loadPartnerStatement, loadPartners, type StatementLine } from "@/lib/data";
import { dateTime, money } from "@/lib/format";
import { errorText } from "@/lib/supabase";
import type { ServicePartner } from "@/lib/types";

/**
 * Monthly statement for a Service Partner (team decision: a statement is
 * enough, no tax invoices). Lists the company's jobs for the month, Hands
 * Beyond's commission, item receipts and tips per staff member, and the
 * total owed to the company. Tips are paid to the company with the payout
 * and listed per staff member here, so the company can pass them on.
 */
export default function StatementPage() {
  return (
    <AdminShell>
      <Statement />
    </AdminShell>
  );
}

function thisMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function Statement() {
  const id = useQueryParam("id");
  const [month, setMonth] = useState(thisMonth());
  const [partner, setPartner] = useState<ServicePartner | null>(null);
  const [lines, setLines] = useState<StatementLine[] | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!id) return;
    let live = true;
    (async () => {
      try {
        const [ps, ls] = await Promise.all([loadPartners(), loadPartnerStatement(id, month)]);
        if (!live) return;
        setPartner(ps.find((p) => p.id === id) ?? null);
        setLines(ls);
        setErr("");
      } catch (e) {
        if (live) setErr(errorText(e));
      }
    })();
    return () => {
      live = false;
    };
  }, [id, month]);

  if (!id) return <Notice kind="error">No company chosen. Open a statement from the Partners tab.</Notice>;
  if (!lines) return err ? <Notice kind="error">{err}</Notice> : <Loading />;

  const counted = lines.filter((l) => l.status !== "cancelled");
  const sum = (k: keyof StatementLine) => counted.reduce((s, l) => s + Number(l[k] || 0), 0);
  const tipsByStaff = new Map<string, number>();
  for (const l of counted) if (Number(l.tip) > 0) tipsByStaff.set(l.agents?.full_name || "—", (tipsByStaff.get(l.agents?.full_name || "—") || 0) + Number(l.tip));
  const [y, m] = month.split("-").map(Number);
  const monthName = new Date(y, m - 1, 1).toLocaleDateString("en-GB", { month: "long", year: "numeric" });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3 print:hidden">
        <div>
          <Link href="/partners/" className="text-sm font-semibold text-pine underline">← Partners</Link>
          <h1 className="font-serif text-3xl text-forest">Monthly statement</h1>
        </div>
        <div className="flex items-end gap-2">
          <div>
            <label htmlFor="month" className={labelCls}>Month</label>
            <input id="month" type="month" className={inputCls} value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
          </div>
          <Button kind="secondary" onClick={() => window.print()}>Print or save as PDF</Button>
        </div>
      </div>
      {err && <Notice kind="error">{err}</Notice>}

      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap justify-between gap-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-muted">Hands Beyond · Statement</div>
            <h2 className="text-2xl font-bold">{partner?.name ?? "Service Partner"}</h2>
            <div className="text-sm text-muted">{[partner?.registration_no && `Reg. ${partner.registration_no}`, partner?.address].filter(Boolean).join(" · ")}</div>
          </div>
          <div className="text-right">
            <div className="text-lg font-bold">{monthName}</div>
            <div className="text-sm text-muted">Commission rate: {partner?.commission_pct != null ? `${partner.commission_pct}%` : "per task"}</div>
          </div>
        </div>

        {lines.length === 0 ? (
          <p className="text-sm text-muted">No jobs for this company in {monthName}.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-line text-xs text-muted">
                <tr>
                  <th className="py-2 pr-2">Job</th>
                  <th className="py-2 pr-2">Visit</th>
                  <th className="py-2 pr-2">Task</th>
                  <th className="py-2 pr-2">Done by</th>
                  <th className="py-2 pr-2 text-right">Job price</th>
                  <th className="py-2 pr-2 text-right">Commission</th>
                  <th className="py-2 pr-2 text-right">Items</th>
                  <th className="py-2 pr-2 text-right">Tip</th>
                  <th className="py-2 pr-2 text-right">Other</th>
                  <th className="py-2 text-right">Owed</th>
                </tr>
              </thead>
              <tbody>
                {lines.map((l) => (
                  <tr key={l.id} className={`border-b border-line ${l.status === "cancelled" ? "text-muted line-through" : ""}`}>
                    <td className="py-2 pr-2">{l.bookings?.reference}</td>
                    <td className="py-2 pr-2">{dateTime(l.bookings?.scheduled_start)}</td>
                    <td className="py-2 pr-2">{l.bookings?.tasks?.name_en}</td>
                    <td className="py-2 pr-2">{l.agents?.full_name}</td>
                    <td className="py-2 pr-2 text-right">{money(l.agreed_price)}</td>
                    <td className="py-2 pr-2 text-right">−{money(l.commission_amount)} ({Number(l.commission_pct)}%)</td>
                    <td className="py-2 pr-2 text-right">{money(l.item_reimbursement)}</td>
                    <td className="py-2 pr-2 text-right">{money(l.tip)}</td>
                    <td className="py-2 pr-2 text-right">{money(Number(l.cancellation_share) + Number(l.adjustment))}</td>
                    <td className="py-2 text-right font-semibold">{money(l.net_amount)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="font-bold">
                <tr>
                  <td className="py-2 pr-2" colSpan={4}>Total ({counted.length} jobs)</td>
                  <td className="py-2 pr-2 text-right">{money(sum("agreed_price"))}</td>
                  <td className="py-2 pr-2 text-right">−{money(sum("commission_amount"))}</td>
                  <td className="py-2 pr-2 text-right">{money(sum("item_reimbursement"))}</td>
                  <td className="py-2 pr-2 text-right">{money(sum("tip"))}</td>
                  <td className="py-2 pr-2 text-right">{money(sum("cancellation_share") + sum("adjustment"))}</td>
                  <td className="py-2 text-right">{money(sum("net_amount"))}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        {tipsByStaff.size > 0 && (
          <div>
            <h3 className="mb-1 text-sm font-bold">Tips to pass on to staff</h3>
            <p className="mb-2 text-xs text-muted">Customers&apos; tips are included in the amount owed above. Please pass each person&apos;s tips on in full.</p>
            <ul className="text-sm">
              {[...tipsByStaff].map(([name, amount]) => (
                <li key={name} className="flex justify-between border-b border-line py-1 last:border-0"><span>{name}</span><b>{money(amount)}</b></li>
              ))}
            </ul>
          </div>
        )}
        <p className="text-xs text-muted">
          Amounts in LKR. Jobs are listed by visit date. Crossed-out lines were cancelled and are not counted. Generated {dateTime(new Date().toISOString())}.
        </p>
      </Card>
    </div>
  );
}
