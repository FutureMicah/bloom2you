import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

async function getPrice(coingeckoId: string): Promise<number> {
  const r = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${coingeckoId}&vs_currencies=usd`);
  const j = await r.json();
  return Number(j[coingeckoId]?.usd || 0);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401, headers: corsHeaders });

    const userClient = createClient(SUPABASE_URL, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: authHeader } } });
    const { data: { user }, error: uerr } = await userClient.auth.getUser();
    if (uerr || !user) return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401, headers: corsHeaders });

    const admin = createClient(SUPABASE_URL, SERVICE_KEY);
    const body = await req.json();
    const { base, quote, side, type, amount, price } = body;

    if (!base || !quote || !['buy','sell'].includes(side) || !['market','limit'].includes(type) || !(amount > 0)) {
      return new Response(JSON.stringify({ error: 'invalid input' }), { status: 400, headers: corsHeaders });
    }

    // Get base asset coingecko id
    const { data: baseAsset } = await admin.from('assets').select('coingecko_id').eq('symbol', base).maybeSingle();
    if (!baseAsset) return new Response(JSON.stringify({ error: 'unknown asset' }), { status: 400, headers: corsHeaders });

    const livePrice = await getPrice(baseAsset.coingecko_id);
    if (!livePrice) return new Response(JSON.stringify({ error: 'price unavailable' }), { status: 503, headers: corsHeaders });

    const fillPrice = type === 'market' ? livePrice : Number(price);
    const cost = Number(amount) * fillPrice;
    const fee = cost * 0.001; // 0.1% fee

    // Check balance
    const needSymbol = side === 'buy' ? quote : base;
    const needAmount = side === 'buy' ? cost + fee : Number(amount);
    const { data: bal } = await admin.from('wallet_balances').select('available').eq('user_id', user.id).eq('asset_symbol', needSymbol).maybeSingle();
    if (!bal || Number(bal.available) < needAmount) {
      return new Response(JSON.stringify({ error: `Insufficient ${needSymbol} balance` }), { status: 400, headers: corsHeaders });
    }

    // For market: fill instantly. For limit: only fill if price condition met now (else open)
    let willFill = type === 'market';
    if (type === 'limit') {
      if (side === 'buy' && livePrice <= fillPrice) willFill = true;
      if (side === 'sell' && livePrice >= fillPrice) willFill = true;
    }

    const pair = `${base}/${quote}`;
    const { data: order, error: oerr } = await admin.from('orders').insert({
      user_id: user.id, pair, base_symbol: base, quote_symbol: quote, side, order_type: type,
      price: type === 'limit' ? fillPrice : null, amount, filled: willFill ? amount : 0,
      avg_fill_price: willFill ? fillPrice : null, status: willFill ? 'filled' : 'open',
    }).select().single();
    if (oerr) return new Response(JSON.stringify({ error: oerr.message }), { status: 500, headers: corsHeaders });

    if (willFill) {
      // Debit and credit balances
      if (side === 'buy') {
        // Debit quote, credit base
        await admin.from('wallet_balances').update({ available: Number(bal.available) - (cost + fee) }).eq('user_id', user.id).eq('asset_symbol', quote);
        const { data: baseBal } = await admin.from('wallet_balances').select('available').eq('user_id', user.id).eq('asset_symbol', base).maybeSingle();
        const newBase = Number(baseBal?.available || 0) + Number(amount);
        if (baseBal) await admin.from('wallet_balances').update({ available: newBase }).eq('user_id', user.id).eq('asset_symbol', base);
        else await admin.from('wallet_balances').insert({ user_id: user.id, asset_symbol: base, available: newBase, locked: 0 });
      } else {
        // Sell: debit base, credit quote (- fee)
        await admin.from('wallet_balances').update({ available: Number(bal.available) - Number(amount) }).eq('user_id', user.id).eq('asset_symbol', base);
        const { data: qBal } = await admin.from('wallet_balances').select('available').eq('user_id', user.id).eq('asset_symbol', quote).maybeSingle();
        const newQ = Number(qBal?.available || 0) + (cost - fee);
        if (qBal) await admin.from('wallet_balances').update({ available: newQ }).eq('user_id', user.id).eq('asset_symbol', quote);
        else await admin.from('wallet_balances').insert({ user_id: user.id, asset_symbol: quote, available: newQ, locked: 0 });
      }
      await admin.from('trades').insert({
        user_id: user.id, order_id: order.id, pair, side, price: fillPrice, amount, fee, fee_asset: quote,
      });
    }

    return new Response(JSON.stringify({ order, filled: willFill, price: fillPrice }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});