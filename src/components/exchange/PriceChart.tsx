import { useEffect, useRef } from "react";
import { createChart, ColorType, CandlestickSeries, AreaSeries, IChartApi } from "lightweight-charts";

export default function PriceChart({ data, type = "candles" }: { data: number[][]; type?: "candles" | "area" }) {
  const ref = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const chart = createChart(ref.current, {
      layout: { background: { type: ColorType.Solid, color: "transparent" }, textColor: "hsl(220 9% 46%)" },
      grid: { vertLines: { color: "hsl(220 13% 91% / 0.4)" }, horzLines: { color: "hsl(220 13% 91% / 0.4)" } },
      rightPriceScale: { borderVisible: false },
      timeScale: { borderVisible: false, timeVisible: true },
      width: ref.current.clientWidth,
      height: 400,
    });
    chartRef.current = chart;

    if (type === "candles" && data?.length) {
      const series = chart.addSeries(CandlestickSeries, {
        upColor: "hsl(152 76% 36%)", downColor: "hsl(0 84% 60%)",
        wickUpColor: "hsl(152 76% 36%)", wickDownColor: "hsl(0 84% 60%)", borderVisible: false,
      });
      series.setData(data.map(([t, o, h, l, c]) => ({ time: (t / 1000) as any, open: o, high: h, low: l, close: c })));
    } else if (type === "area" && data?.length) {
      const series = chart.addSeries(AreaSeries, {
        lineColor: "hsl(152 76% 36%)", topColor: "hsl(152 76% 36% / 0.4)", bottomColor: "hsl(152 76% 36% / 0)",
      });
      series.setData(data.map(([t, _o, _h, _l, c]) => ({ time: (t / 1000) as any, value: c })));
    }
    chart.timeScale().fitContent();

    const onResize = () => chart.applyOptions({ width: ref.current!.clientWidth });
    window.addEventListener("resize", onResize);
    return () => { window.removeEventListener("resize", onResize); chart.remove(); };
  }, [data, type]);

  return <div ref={ref} className="w-full" />;
}