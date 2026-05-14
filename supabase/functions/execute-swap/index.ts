import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const FEE_BPS = 50; // 0.5%

async function priceUSD(id: string): Promise<number> {
  const r = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${id}&vs_currencies=usd`);
  const j = await r.json();
  return Number(j[id]?.usd || 0);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401, headers: corsHeaders });
    const userClient = createClient(SUPABASE_URL, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: authHeader } } });
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401, headers: corsHeaders });

    const admin = createClient(SUPABASE_URL, SERVICE_KEY);
    const { from, to, fromAmount, quoteOnly } = await req.json();
    if (!from || !to || !(fromAmount > 0)) return new Response(JSON.stringify({ error: 'invalid input' }), { status: 400, headers: corsHeaders });

    const { data: assets } = await admin.from('assets').select('symbol, coingecko_id').in('symbol', [from, to]);
    const fromA = assets?.find(a => a.symbol === from);
    const toA = assets?.find(a => a.symbol === to);
    if (!fromA || !toA) return new Response(JSON.stringify({ error: 'unknown asset' }), { status: 400, headers: corsHeaders });

    const [pFrom, pTo] = await Promise.all([priceUSD(fromA.coingecko_id), priceUSD(toA.coingecko_id)]);
    if (!pFrom || !pTo) return new Response(JSON.stringify({ error: 'price unavailable' }), { status: 503, headers: corsHeaders });

    const rate = pFrom / pTo;
    const grossOut = Number(fromAmount) * rate;
    const fee = grossOut * (FEE_BPS / 10000);
    const toAmount = grossOut - fee;

    if (quoteOnly) {
      return new Response(JSON.stringify({ rate, toAmount, fee, fromUSD: pFrom, toUSD: pTo }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const { data: bal } = await admin.from('wallet_balances').select('available').eq('user_id', user.id).eq('asset_symbol', from).maybeSingle();
    if (!bal || Number(bal.available) < Number(fromAmount)) {
      return new Response(JSON.stringify({ error: `Insufficient ${from} balance` }), { status: 400, headers: corsHeaders });
    }

    await admin.from('wallet_balances').update({ available: Number(bal.available) - Number(fromAmount) }).eq('user_id', user.id).eq('asset_symbol', from);
    const { data: tBal } = await admin.from('wallet_balances').select('available').eq('user_id', user.id).eq('asset_symbol', to).maybeSingle();
    const newTo = Number(tBal?.available || 0) + toAmount;
    if (tBal) await admin.from('wallet_balances').update({ available: newTo }).eq('user_id', user.id).eq('asset_symbol', to);
    else await admin.from('wallet_balances').insert({ user_id: user.id, asset_symbol: to, available: newTo, locked: 0 });

    await admin.from('swaps').insert({ user_id: user.id, from_asset: from, to_asset: to, from_amount: fromAmount, to_amount: toAmount, rate, fee });

    return new Response(JSON.stringify({ rate, toAmount, fee, success: true }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});