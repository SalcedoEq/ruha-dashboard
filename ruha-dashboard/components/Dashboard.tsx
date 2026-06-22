"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { supabase, type EETT } from "@/lib/supabase";
import { KpiCard } from "@/components/KpiCard";

const STATUS_COLORS: Record<string, string> = {
  "V-CONF": "#22c55e",
  "V-OBS": "#f59e0b",
  "V-RECH": "#ef4444",
  "V-PEND": "#64748b",
};

const PRIORITY_COLORS: Record<string, string> = {
  ALTA: "#ef4444",
  MEDIA: "#f59e0b",
  BAJA: "#22c55e",
};

export default function Dashboard() {
  const [rows, setRows] = useState<EETT[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filterEstado, setFilterEstado] = useState<string>("");
  const [filterAsignado, setFilterAsignado] = useState<string>("");

  useEffect(() => {
    (async () => {
      try {
        const { data, error } = await supabase
          .from("eett")
          .select("*")
          .order("item", { ascending: true });
        if (error) throw error;
        setRows((data || []) as EETT[]);
      } catch (e: any) {
        setError(e.message ?? "Error cargando datos");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const stats = useMemo(() => {
    const total = rows.length;
    const by = (k: keyof EETT, v: string) => rows.filter((r) => r[k] === v).length;
    const conf = by("estado", "V-CONF");
    const obs = by("estado", "V-OBS");
    const rech = by("estado", "V-RECH");
    const pend = by("estado", "V-PEND");
    const concretadas = conf + obs + rech;
    const avance = total ? (concretadas / total) * 100 : 0;
    const conformidad = concretadas ? (conf / concretadas) * 100 : 0;

    const estadoData = [
      { name: "V-CONF", value: conf },
      { name: "V-OBS", value: obs },
      { name: "V-RECH", value: rech },
      { name: "V-PEND", value: pend },
    ];

    const tipoMap = new Map<string, number>();
    rows.forEach((r) => tipoMap.set(r.tipo ?? "—", (tipoMap.get(r.tipo ?? "—") ?? 0) + 1));
    const tipoData = Array.from(tipoMap, ([name, value]) => ({ name, value })).sort(
      (a, b) => b.value - a.value
    );

    const prioMap = new Map<string, number>();
    rows.forEach((r) =>
      prioMap.set(r.nivel_prioridad ?? "—", (prioMap.get(r.nivel_prioridad ?? "—") ?? 0) + 1)
    );
    const prioData = Array.from(prioMap, ([name, value]) => ({ name, value }));

    const revMap = new Map<string, { asignadas: number; concretadas: number }>();
    rows.forEach((r) => {
      const a = r.asignado?.trim();
      if (!a) return;
      const cur = revMap.get(a) ?? { asignadas: 0, concretadas: 0 };
      cur.asignadas++;
      if (r.estado && r.estado !== "V-PEND") cur.concretadas++;
      revMap.set(a, cur);
    });
    const revData = Array.from(revMap, ([name, v]) => ({ name, ...v })).sort(
      (a, b) => b.asignadas - a.asignadas
    );

    return { total, conf, obs, rech, pend, avance, conformidad, estadoData, tipoData, prioData, revData };
  }, [rows]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return rows.filter((r) => {
      if (filterEstado && r.estado !== filterEstado) return false;
      if (filterAsignado && r.asignado !== filterAsignado) return false;
      if (!q) return true;
      return (
        r.cod?.toLowerCase().includes(q) ||
        r.descripcion?.toLowerCase().includes(q) ||
        String(r.item).includes(q)
      );
    });
  }, [rows, search, filterEstado, filterAsignado]);

  const asignados = useMemo(
    () => Array.from(new Set(rows.map((r) => r.asignado).filter(Boolean))) as string[],
    [rows]
  );

  if (loading)
    return <div className="p-8 text-center text-[var(--muted)]">Cargando datos…</div>;
  if (error)
    return (
      <div className="p-8 text-center text-red-400">
        Error: {error}. Verifica las variables de entorno y que la tabla <code>eett</code> exista en
        Supabase.
      </div>
    );

  return (
    <main className="mx-auto max-w-7xl p-6">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold">Dashboard — Validación de EETT (RUHA)</h1>
        <p className="text-sm text-[var(--muted)]">
          Datos sincronizados desde Google Sheets vía Supabase.
        </p>
      </header>

      <section className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <KpiCard label="Total EETT" value={stats.total} />
        <KpiCard label="% Avance" value={`${stats.avance.toFixed(1)}%`} hint={`${stats.conf + stats.obs + stats.rech} concretadas`} />
        <KpiCard label="% Conformidad" value={`${stats.conformidad.toFixed(1)}%`} hint={`${stats.conf} V-CONF`} />
        <KpiCard label="Pendientes" value={stats.pend} />
      </section>

      <section className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
          <h2 className="mb-3 text-sm font-medium text-[var(--muted)]">Estado de validación</h2>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={stats.estadoData} dataKey="value" nameKey="name" outerRadius={90} label>
                {stats.estadoData.map((d) => (
                  <Cell key={d.name} fill={STATUS_COLORS[d.name] ?? "#64748b"} />
                ))}
              </Pie>
              <Legend />
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
          <h2 className="mb-3 text-sm font-medium text-[var(--muted)]">Por tipo</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={stats.tipoData}>
              <XAxis dataKey="name" stroke="#8895b0" />
              <YAxis stroke="#8895b0" />
              <Tooltip />
              <Bar dataKey="value" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
          <h2 className="mb-3 text-sm font-medium text-[var(--muted)]">Por nivel de prioridad</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={stats.prioData}>
              <XAxis dataKey="name" stroke="#8895b0" />
              <YAxis stroke="#8895b0" />
              <Tooltip />
              <Bar dataKey="value">
                {stats.prioData.map((d) => (
                  <Cell key={d.name} fill={PRIORITY_COLORS[d.name] ?? "#64748b"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
          <h2 className="mb-3 text-sm font-medium text-[var(--muted)]">Avance por revisor</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={stats.revData}>
              <XAxis dataKey="name" stroke="#8895b0" />
              <YAxis stroke="#8895b0" />
              <Tooltip />
              <Legend />
              <Bar dataKey="asignadas" fill="#3b82f6" />
              <Bar dataKey="concretadas" fill="#22c55e" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="mt-6 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h2 className="mr-auto text-sm font-medium text-[var(--muted)]">Detalle ({filtered.length})</h2>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por código o descripción…"
            className="rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-sm"
          />
          <select
            value={filterEstado}
            onChange={(e) => setFilterEstado(e.target.value)}
            className="rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-sm"
          >
            <option value="">Todos los estados</option>
            <option value="V-CONF">V-CONF</option>
            <option value="V-OBS">V-OBS</option>
            <option value="V-RECH">V-RECH</option>
            <option value="V-PEND">V-PEND</option>
          </select>
          <select
            value={filterAsignado}
            onChange={(e) => setFilterAsignado(e.target.value)}
            className="rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-sm"
          >
            <option value="">Todos los revisores</option>
            {asignados.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="text-[var(--muted)]">
              <tr className="border-b border-[var(--border)]">
                <th className="px-2 py-2 text-left">Item</th>
                <th className="px-2 py-2 text-left">Cod</th>
                <th className="px-2 py-2 text-left">Descripción</th>
                <th className="px-2 py-2 text-left">Tipo</th>
                <th className="px-2 py-2 text-left">Prioridad</th>
                <th className="px-2 py-2 text-left">Asignado</th>
                <th className="px-2 py-2 text-left">Estado</th>
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, 200).map((r) => (
                <tr key={r.item} className="border-b border-[var(--border)]/40">
                  <td className="px-2 py-1.5">{r.item}</td>
                  <td className="px-2 py-1.5">{r.cod}</td>
                  <td className="px-2 py-1.5">{r.descripcion}</td>
                  <td className="px-2 py-1.5">{r.tipo}</td>
                  <td className="px-2 py-1.5">{r.nivel_prioridad}</td>
                  <td className="px-2 py-1.5">{r.asignado}</td>
                  <td className="px-2 py-1.5">
                    <span
                      className="rounded px-2 py-0.5 text-xs"
                      style={{
                        background: (STATUS_COLORS[r.estado ?? ""] ?? "#64748b") + "33",
                        color: STATUS_COLORS[r.estado ?? ""] ?? "#94a3b8",
                      }}
                    >
                      {r.estado}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length > 200 && (
            <p className="mt-2 text-xs text-[var(--muted)]">Mostrando primeros 200 de {filtered.length}.</p>
          )}
        </div>
      </section>
    </main>
  );
}
