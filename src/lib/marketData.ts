import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const FN_URL = `https://${import.meta.env.VITE_SUPABASE_PROJECT_ID}.supabase.co/functions/v1/market-data`;
const ANON = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export interface MarketCoin {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  market_cap: number;
  total_volume: number;
  price_change_percentage_1h_in_currency?: number;
  price_change_percentage_24h_in_currency?: number;
  price_change_percentage_7d_in_currency?: number;
  sparkline_in_7d?: { price: number[] };
}

async function gfetch(url: string) {
  const r = await fetch(url, { headers: { apikey: ANON, Authorization: `Bearer ${ANON}` } });
  return r.json();
}

export function useMarkets(ids: string[]) {
  return useQuery<MarketCoin[]>({
    queryKey: ["markets", ids.sort().join(",")],
    queryFn: () => gfetch(`${FN_URL}?action=markets&ids=${ids.join(",")}`),
    refetchInterval: 30_000,
    staleTime: 15_000,
    enabled: ids.length > 0,
  });
}

export function useChart(coingeckoId: string, days: string = "1") {
  return useQuery<number[][]>({
    queryKey: ["chart", coingeckoId, days],
    queryFn: () => gfetch(`${FN_URL}?action=chart&id=${coingeckoId}&days=${days}`),
    refetchInterval: 60_000,
    staleTime: 30_000,
    enabled: !!coingeckoId,
  });
}

export function usePrices(ids: string[]) {
  return useQuery<Record<string, { usd: number; usd_24h_change: number }>>({
    queryKey: ["prices", ids.sort().join(",")],
    queryFn: () => gfetch(`${FN_URL}?action=price&ids=${ids.join(",")}`),
    refetchInterval: 15_000,
    staleTime: 10_000,
    enabled: ids.length > 0,
  });
}

// Asset catalog from DB
export interface AssetRow {
  symbol: string;
  name: string;
  coingecko_id: string;
  decimals: number;
  logo_url: string | null;
  network: string | null;
  rank: number;
}

export function useAssets() {
  return useQuery<AssetRow[]>({
    queryKey: ["assets"],
    queryFn: async () => {
      const { data } = await supabase.from("assets").select("*").eq("is_active", true).order("rank");
      return (data as AssetRow[]) || [];
    },
    staleTime: 5 * 60_000,
  });
}