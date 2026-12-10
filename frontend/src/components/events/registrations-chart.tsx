'use client';

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

/** Daily registrations, with missing days filled in as zero so the line is continuous. */
export function RegistrationsChart({ data }: { data: { date: string; count: number }[] }) {
  if (data.length === 0) return <p className="py-12 text-center text-sm text-slate-500">No registrations yet.</p>;

  const filled: { date: string; count: number }[] = [];
  const byDate = new Map(data.map((d) => [d.date, d.count]));
  const start = new Date(`${data[0].date}T00:00:00Z`);
  const end = new Date(`${data[data.length - 1].date}T00:00:00Z`);
  for (let d = start; d <= end; d = new Date(d.getTime() + 86400000)) {
    const key = d.toISOString().slice(0, 10);
    filled.push({ date: key, count: byDate.get(key) ?? 0 });
  }
  const label = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });

  return (
    <div className="h-56" role="img" aria-label="Registrations over time chart">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={filled} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
          <defs>
            <linearGradient id="regFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4f46e5" stopOpacity={0.25} />
              <stop offset="100%" stopColor="#4f46e5" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="date" tickFormatter={label} tick={{ fontSize: 12, fill: '#64748b' }} tickLine={false} axisLine={false} minTickGap={24} />
          <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} tickLine={false} axisLine={false} />
          <Tooltip labelFormatter={(v) => label(String(v))} formatter={(v) => [v, 'Registrations']} contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }} />
          <Area type="monotone" dataKey="count" stroke="#4f46e5" strokeWidth={2} fill="url(#regFill)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
