"use client";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar, AreaChart, Area, Legend, Cell } from "recharts";

export const PALETTE = ["#0B2545", "#B08D57", "#2A9D8F", "#8D5A97", "#E07A5F", "#3D5A80"];
const axis = { fontSize: 11, fill: "#6B7280" };
const fmtK = (v: number) => (v >= 1_000_000 ? `${+(v / 1_000_000).toFixed(2)}M` : v >= 10_000 ? `${Math.round(v / 1000)}K` : v >= 1000 ? `${+(v / 1000).toFixed(2)}K` : `${Math.round(v)}`);
const tooltipStyle = { borderRadius: 12, border: "1px solid #E5E7EB", fontSize: 12, boxShadow: "0 8px 30px rgba(11,18,32,.08)" };

export function TrendChart<T extends object>({ data, x, series, height = 260, unit = "", area = false, pct = false }: { data: T[]; x: Extract<keyof T, string>; series: { key: string; label: string; color?: string }[]; height?: number; unit?: string; area?: boolean; pct?: boolean }) {
  const fmt = (v: number) => (pct ? `${v.toFixed(1)}%` : fmtK(v)); // unit shown in tooltip/title, not on axis
  const tip = (v: unknown) => (typeof v === "number" ? (pct ? `${v.toFixed(2)}%` : `${unit}${v.toLocaleString("en-US")}`) : String(v));
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer>
        {area ? (
          <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <defs>{series.map((s, i) => <linearGradient key={s.key} id={`g-${s.key}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={s.color ?? PALETTE[i]} stopOpacity={0.22} /><stop offset="100%" stopColor={s.color ?? PALETTE[i]} stopOpacity={0} /></linearGradient>)}</defs>
            <CartesianGrid stroke="#F1F2F4" vertical={false} />
            <XAxis dataKey={x} tick={axis} tickLine={false} axisLine={false} />
            <YAxis tick={axis} tickLine={false} axisLine={false} tickFormatter={fmt} width={52} domain={["auto", "auto"]} />
            <Tooltip contentStyle={tooltipStyle} formatter={tip} />
            {series.length > 1 ? <Legend wrapperStyle={{ fontSize: 12 }} /> : null}
            {series.map((s, i) => <Area key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.color ?? PALETTE[i]} strokeWidth={2} fill={`url(#g-${s.key})`} />)}
          </AreaChart>
        ) : (
          <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="#F1F2F4" vertical={false} />
            <XAxis dataKey={x} tick={axis} tickLine={false} axisLine={false} />
            <YAxis tick={axis} tickLine={false} axisLine={false} tickFormatter={fmt} width={52} domain={["auto", "auto"]} />
            <Tooltip contentStyle={tooltipStyle} formatter={tip} />
            {series.length > 1 ? <Legend wrapperStyle={{ fontSize: 12 }} /> : null}
            {series.map((s, i) => <Line key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.color ?? PALETTE[i]} strokeWidth={2.2} dot={false} activeDot={{ r: 4 }} />)}
          </LineChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}

export function BarsChart<T extends object>({ data, x, series, height = 260, unit = "", pct = false, horizontal = false, highlight }: { data: T[]; x: Extract<keyof T, string>; series: { key: string; label: string; color?: string }[]; height?: number; unit?: string; pct?: boolean; horizontal?: boolean; highlight?: string }) {
  const fmt = (v: number) => (pct ? `${v.toFixed(1)}%` : fmtK(v)); // unit shown in tooltip/title, not on axis
  const tip = (v: unknown) => (typeof v === "number" ? (pct ? `${v.toFixed(2)}%` : `${unit}${Math.round(v).toLocaleString("en-US")}`) : String(v));
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer>
        <BarChart data={data} layout={horizontal ? "vertical" : "horizontal"} margin={{ top: 8, right: 12, left: horizontal ? 8 : 0, bottom: 0 }}>
          <CartesianGrid stroke="#F1F2F4" vertical={horizontal} horizontal={!horizontal} />
          {horizontal ? (<><XAxis type="number" tick={axis} tickLine={false} axisLine={false} tickFormatter={fmt} /><YAxis type="category" dataKey={x} tick={axis} tickLine={false} axisLine={false} width={150} /></>)
            : (<><XAxis dataKey={x} tick={axis} tickLine={false} axisLine={false} interval={0} /><YAxis tick={axis} tickLine={false} axisLine={false} tickFormatter={fmt} width={52} /></>)}
          <Tooltip contentStyle={tooltipStyle} formatter={tip} cursor={{ fill: "#F6F7F9" }} />
          {series.length > 1 ? <Legend wrapperStyle={{ fontSize: 12 }} /> : null}
          {series.map((s, i) => (
            <Bar key={s.key} dataKey={s.key} name={s.label} fill={s.color ?? PALETTE[i]} radius={horizontal ? [0, 6, 6, 0] : [6, 6, 0, 0]} maxBarSize={36}>
              {highlight && series.length === 1 ? data.map((d, j) => <Cell key={j} fill={String((d as Record<string, unknown>)[x]) === highlight ? PALETTE[1] : s.color ?? PALETTE[0]} />) : null}
            </Bar>
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
