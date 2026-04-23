import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { fmtUSD } from "@/lib/format";

const palette = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
];

interface DonutItem { name: string; value: number; }

export default function AllocationDonut({ data, total }: { data: DonutItem[]; total: number }) {
  return (
    <div className="relative h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Tooltip
            contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12, fontSize: 12 }}
            formatter={(v: number, n: string) => [fmtUSD(v), n]}
          />
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={70} outerRadius={100} paddingAngle={3} cornerRadius={6} stroke="hsl(var(--card))" strokeWidth={3}>
            {data.map((_, i) => (
              <Cell key={i} fill={palette[i % palette.length]} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 grid place-items-center pointer-events-none">
        <div className="text-center">
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Total</p>
          <p className="text-2xl font-extrabold font-display num-tabular">{fmtUSD(total)}</p>
        </div>
      </div>
    </div>
  );
}