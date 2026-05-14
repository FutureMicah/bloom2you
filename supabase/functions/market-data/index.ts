import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

// In-memory cache (per isolate)
const cache = new Map<string, { data: any; expires: number }>();
const TTL_MS = 30_000;

async function cached(key: string, fetcher: () => Promise<any>) {
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.data;
  const data = await fetcher();
  cache.set(key, { data, expires: Date.now() + TTL_MS });
  return data;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const url = new URL(req.url);
    const action = url.searchParams.get('action') || 'markets';

    if (action === 'markets') {
      const ids = url.searchParams.get('ids') || '';
      const key = `markets:${ids}`;
      const data = await cached(key, async () => {
        const r = await fetch(`https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${ids}&order=market_cap_desc&per_page=250&page=1&sparkline=true&price_change_percentage=1h%2C24h%2C7d`);
        return await r.json();
      });
      return new Response(JSON.stringify(data), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    if (action === 'chart') {
      const id = url.searchParams.get('id') || 'bitcoin';
      const days = url.searchParams.get('days') || '1';
      const key = `chart:${id}:${days}`;
      const data = await cached(key, async () => {
        const r = await fetch(`https://api.coingecko.com/api/v3/coins/${id}/ohlc?vs_currency=usd&days=${days}`);
        return await r.json();
      });
      return new Response(JSON.stringify(data), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    if (action === 'price') {
      const ids = url.searchParams.get('ids') || '';
      const key = `price:${ids}`;
      const data = await cached(key, async () => {
        const r = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`);
        return await r.json();
      });
      return new Response(JSON.stringify(data), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    return new Response(JSON.stringify({ error: 'unknown action' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});