import { useMemo } from "react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fmtUSD } from "@/lib/format";

interface PortfolioChartProps {
  data?: { date: string; value: number }[];
  height?: number;
  color?: string;
}

export default function PortfolioChart({ data, height = 220, color = "hsl(var(--primary))" }: PortfolioChartProps) {
  const points = useMemo(() => {
    if (data && data.length) return data;
    // Synthesize a friendly looking 30-day curve as fallback
    const arr: { date: string; value: number }[] = [];
    let v = 4200;
    for (let i = 29; i >= 0; i--) {
      v += (Math.random() - 0.45) * 110;
      v = Math.max(800, v);
      const d = new Date();
      d.setDate(d.getDate() - i);
      arr.push({ date: d.toLocaleDateString("en", { month: "short", day: "numeric" }), value: Math.round(v) });
    }
    return arr;
  }, [data]);

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="pchart-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.35} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
          <filter id="pchart-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <XAxis dataKey="date" tickLine={false} axisLine={false} fontSize={10} stroke="hsl(var(--muted-foreground))" interval="preserveStartEnd" />
        <YAxis hide domain={["dataMin - 100", "dataMax + 100"]} />
        <Tooltip
          contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12, fontSize: 12 }}
          labelStyle={{ color: "hsl(var(--muted-foreground))", fontSize: 11 }}
          formatter={(v: number) => [fmtUSD(v), "Value"]}
        />
        <Area
          type="monotone"
          dataKey="value"
          stroke={color}
          strokeWidth={2.5}
          fill="url(#pchart-grad)"
          style={{ filter: "url(#pchart-glow)" }}
          isAnimationActive
          animationDuration={900}
          animationEasing="ease-out"
          activeDot={{ r: 5, strokeWidth: 0, fill: color }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}