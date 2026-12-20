"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminShell, Button, Card, Loading, Notice, Tag, inputCls, labelCls } from "@/components/ui";
import { addTown, loadAreas, setTownStatus, type AgentArea, type CoverageStatus, type District, type Town } from "@/lib/data";
import { errorText } from "@/lib/supabase";

const STATUS: Record<CoverageStatus, { label: string; tone: "green" | "sand" | "grey" }> = {
  live: { label: "Live", tone: "green" },
  coming_soon: { label: "Coming soon", tone: "sand" },
  not_covered: { label: "Not covered", tone: "grey" },
};
const OPTIONS: CoverageStatus[] = ["live", "coming_soon", "not_covered"];

export default function AreasPage() {
  return (
    <AdminShell>
      <Areas />
    </AdminShell>
  );
}

function Areas() {
  const [data, setData] = useState<{ districts: District[]; towns: Town[]; agentAreas: AgentArea[] } | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [onlyCovered, setOnlyCovered] = useState(true);

  const refresh = useCallback(async () => {
    try {
      setData(await loadAreas());
      setErr("");
    } catch (e) {
      setErr(errorText(e));
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- first load from the database
    refresh();
  }, [refresh]);

  async function run(key: string, fn: () => Promise<void>) {
    setBusy(key);
    try {
      await fn();
      await refresh();
    } catch (e) {
      setErr(errorText(e));
    }
    setBusy(null);
  }

  /** Approved agents covering a town: those who chose the town, or its whole district. */
  const agentsFor = useMemo(() => {
    const list = data?.agentAreas.filter((a) => a.agents?.status === "approved") ?? [];
    return (t: Town) => [...new Set(list.filter((a) => a.town_id === t.id || (a.town_id === null && a.district_id === t.district_id)).map((a) => a.agents?.full_name || ""))];
  }, [data]);

  if (!data) return err ? <Notice kind="error">{err}</Notice> : <Loading />;

  const needle = q.trim().toLowerCase();
  const counts = OPTIONS.map((s) => [s, data.towns.filter((t) => t.coverage_status === s).length] as const);
  const groups = data.districts
    .map((d) => ({
      d,
      towns: data.towns.filter(
        (t) =>
          t.district_id === d.id &&
          (!onlyCovered || t.coverage_status !== "not_covered") &&
          (!needle || t.name_en.toLowerCase().includes(needle) || d.name_en.toLowerCase().includes(needle)),
      ),
    }))
    .filter((g) => g.towns.length > 0);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="font-serif text-3xl text-forest">Areas</h1>
        <p className="text-sm text-muted">
          Where we operate. This list is for the team only: the public website no longer shows it. Customers can request help anywhere, and the
          team follows up personally where we can&apos;t help yet.
        </p>
      </div>
      {err && <Notice kind="error">{err}</Notice>}

      <Card className="flex flex-wrap items-end gap-4">
        <div className="flex gap-2">
          {counts.map(([s, n]) => (
            <Tag key={s} kind={STATUS[s].tone}>{STATUS[s].label}: {n}</Tag>
          ))}
        </div>
        <div className="min-w-[200px] flex-1">
          <label htmlFor="q" className={labelCls}>Search town or district</label>
          <input id="q" className={inputCls} value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. Galle" />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={onlyCovered} onChange={(e) => setOnlyCovered(e.target.checked)} />
          Hide towns we don&apos;t cover
        </label>
      </Card>

      {groups.length === 0 && <Card className="text-sm text-muted">No towns match.</Card>}
      <div className="grid gap-3 md:grid-cols-2">
        {groups.map(({ d, towns }) => (
          <Card key={d.id} className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-lg font-bold">{d.name_en}</h2>
              <span className="text-xs text-muted">{d.province} Province</span>
            </div>
            {towns.map((t) => {
              const agents = agentsFor(t);
              return (
                <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2 text-sm">
                  <div className="min-w-0">
                    <div className="font-semibold">{t.name_en}</div>
                    <div className="text-xs text-muted">{agents.length ? `Agents: ${agents.join(", ")}` : "No approved agents yet"}</div>
                  </div>
                  <select
                    aria-label={`Status for ${t.name_en}`}
                    className="h-9 rounded-lg border border-edge bg-white px-2 text-sm"
                    value={t.coverage_status}
                    disabled={busy === `t${t.id}`}
                    onChange={(e) => run(`t${t.id}`, () => setTownStatus(t.id, e.target.value as CoverageStatus))}
                  >
                    {OPTIONS.map((s) => (
                      <option key={s} value={s}>{STATUS[s].label}</option>
                    ))}
                  </select>
                </div>
              );
            })}
          </Card>
        ))}
      </div>

      <AddTown districts={data.districts} busy={busy === "add"} onAdd={(district, name, status) => run("add", () => addTown(district, name, status))} />
    </div>
  );
}

function AddTown({ districts, busy, onAdd }: { districts: District[]; busy: boolean; onAdd: (d: number, name: string, s: CoverageStatus) => void }) {
  return (
    <Card>
      <h2 className="mb-3 text-lg font-bold">Add a town</h2>
      <form
        className="grid gap-3 sm:grid-cols-[1fr_1fr_180px_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const name = String(f.get("name") || "").trim();
          if (!name) return;
          onAdd(Number(f.get("district")), name, f.get("status") as CoverageStatus);
          e.currentTarget.reset();
        }}
      >
        <div>
          <label htmlFor="district" className={labelCls}>District</label>
          <select id="district" name="district" className={inputCls} required>
            {districts.map((d) => (
              <option key={d.id} value={d.id}>{d.name_en}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="name" className={labelCls}>Town name</label>
          <input id="name" name="name" className={inputCls} required placeholder="e.g. Galle" />
        </div>
        <div>
          <label htmlFor="status" className={labelCls}>Status</label>
          <select id="status" name="status" className={inputCls} defaultValue="coming_soon">
            {OPTIONS.map((s) => (
              <option key={s} value={s}>{STATUS[s].label}</option>
            ))}
          </select>
        </div>
        <Button type="submit" busy={busy}>Add town</Button>
      </form>
    </Card>
  );
}
