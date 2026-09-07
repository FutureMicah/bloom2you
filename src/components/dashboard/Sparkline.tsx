import { Line, LineChart, ResponsiveContainer } from "recharts";

export default function Sparkline({ data, color = "hsl(var(--primary))" }: { data: number[]; color?: string }) {
  const points = data.map((v, i) => ({ i, v }));
  return (
    <div className="h-10 w-24">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points}>
          <Line type="monotone" dataKey="v" stroke={color} strokeWidth={2} dot={false} isAnimationActive animationDuration={800} animationEasing="ease-out" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}