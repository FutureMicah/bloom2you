
-- ASSETS catalog
CREATE TABLE public.assets (
  symbol text PRIMARY KEY,
  name text NOT NULL,
  coingecko_id text NOT NULL,
  decimals int NOT NULL DEFAULT 8,
  logo_url text,
  network text DEFAULT 'native',
  is_active boolean NOT NULL DEFAULT true,
  rank int DEFAULT 999,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads active assets" ON public.assets FOR SELECT USING (is_active = true);
CREATE POLICY "Admins manage assets" ON public.assets FOR ALL TO authenticated USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));

-- WALLET BALANCES
CREATE TABLE public.wallet_balances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  asset_symbol text NOT NULL REFERENCES public.assets(symbol) ON DELETE CASCADE,
  available numeric(28,10) NOT NULL DEFAULT 0,
  locked numeric(28,10) NOT NULL DEFAULT 0,
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id, asset_symbol),
  CHECK (available >= 0 AND locked >= 0)
);
ALTER TABLE public.wallet_balances ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own balances" ON public.wallet_balances FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins view all balances" ON public.wallet_balances FOR SELECT TO authenticated USING (has_role(auth.uid(),'admin'));
-- No INSERT/UPDATE/DELETE policies for users — server-only via service role

-- ORDERS
CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  pair text NOT NULL,
  base_symbol text NOT NULL,
  quote_symbol text NOT NULL,
  side text NOT NULL CHECK (side IN ('buy','sell')),
  order_type text NOT NULL CHECK (order_type IN ('market','limit')),
  price numeric(28,10),
  amount numeric(28,10) NOT NULL CHECK (amount > 0),
  filled numeric(28,10) NOT NULL DEFAULT 0,
  avg_fill_price numeric(28,10),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','filled','partial','cancelled')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own orders" ON public.orders FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins view all orders" ON public.orders FOR SELECT TO authenticated USING (has_role(auth.uid(),'admin'));
CREATE INDEX idx_orders_user ON public.orders(user_id, created_at DESC);
CREATE INDEX idx_orders_open ON public.orders(status, pair) WHERE status IN ('open','partial');

-- TRADES (fills)
CREATE TABLE public.trades (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  pair text NOT NULL,
  side text NOT NULL,
  price numeric(28,10) NOT NULL,
  amount numeric(28,10) NOT NULL,
  fee numeric(28,10) NOT NULL DEFAULT 0,
  fee_asset text,
  executed_at timestamptz DEFAULT now()
);
ALTER TABLE public.trades ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own trades" ON public.trades FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins view all trades" ON public.trades FOR SELECT TO authenticated USING (has_role(auth.uid(),'admin'));
CREATE INDEX idx_trades_user ON public.trades(user_id, executed_at DESC);

-- SWAPS
CREATE TABLE public.swaps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  from_asset text NOT NULL,
  to_asset text NOT NULL,
  from_amount numeric(28,10) NOT NULL,
  to_amount numeric(28,10) NOT NULL,
  rate numeric(28,10) NOT NULL,
  fee numeric(28,10) NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.swaps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own swaps" ON public.swaps FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins view all swaps" ON public.swaps FOR SELECT TO authenticated USING (has_role(auth.uid(),'admin'));

-- PRICE ALERTS
CREATE TABLE public.price_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  symbol text NOT NULL,
  target_price numeric(28,10) NOT NULL,
  direction text NOT NULL CHECK (direction IN ('above','below')),
  triggered boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.price_alerts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own alerts" ON public.price_alerts FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- WALLET ADDRESSES (mock generated deposit addresses)
CREATE TABLE public.wallet_addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  asset_symbol text NOT NULL REFERENCES public.assets(symbol) ON DELETE CASCADE,
  address text NOT NULL,
  network text NOT NULL DEFAULT 'native',
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, asset_symbol, network)
);
ALTER TABLE public.wallet_addresses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own addresses" ON public.wallet_addresses FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users insert own addresses" ON public.wallet_addresses FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Updated_at triggers
CREATE TRIGGER trg_balances_updated BEFORE UPDATE ON public.wallet_balances FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_orders_updated BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Update handle_new_user to seed zero balances for top assets
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, referral_code, created_at)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name', SUBSTRING(MD5(NEW.id::TEXT) FROM 1 FOR 8), NOW());
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  -- Seed balances for any active assets (no-op if assets table empty yet)
  INSERT INTO public.wallet_balances (user_id, asset_symbol, available, locked)
  SELECT NEW.id, symbol, 0, 0 FROM public.assets WHERE is_active = true
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;
