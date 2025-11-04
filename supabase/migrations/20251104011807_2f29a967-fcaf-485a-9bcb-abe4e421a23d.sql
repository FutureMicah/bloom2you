-- Create tokens table for multi-currency management
CREATE TABLE IF NOT EXISTS public.tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  symbol VARCHAR(32) NOT NULL,
  name VARCHAR(191) NOT NULL,
  network VARCHAR(32), -- ERC20, TRC20, BTC, BSC
  contract_address VARCHAR(191),
  decimals INT DEFAULT 18,
  logo_url VARCHAR(255),
  explorer_url VARCHAR(255),
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'disabled', 'deposit-only', 'withdraw-only')),
  min_deposit DECIMAL(30,8) DEFAULT 0,
  min_withdraw DECIMAL(30,8) DEFAULT 0,
  withdraw_fee_type TEXT DEFAULT 'fixed' CHECK (withdraw_fee_type IN ('fixed', 'percent')),
  withdraw_fee DECIMAL(30,8) DEFAULT 0,
  confirmations_required INT DEFAULT 1,
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create trading pairs table
CREATE TABLE IF NOT EXISTS public.trading_pairs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  symbol VARCHAR(64) NOT NULL,
  base_token_id UUID REFERENCES public.tokens(id),
  quote_token_id UUID REFERENCES public.tokens(id),
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'disabled', 'maintenance')),
  tick_size DECIMAL(30,18) DEFAULT 0.0001,
  lot_size DECIMAL(30,18) DEFAULT 0.0001,
  min_order DECIMAL(30,8) DEFAULT 0.0001,
  max_order DECIMAL(30,8) DEFAULT 1000,
  maker_fee DECIMAL(10,4) DEFAULT 0.001,
  taker_fee DECIMAL(10,4) DEFAULT 0.002,
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create CMS pages table
CREATE TABLE IF NOT EXISTS public.cms_pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(191) UNIQUE NOT NULL,
  title VARCHAR(255),
  body TEXT,
  meta JSONB,
  is_published BOOLEAN DEFAULT FALSE,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create admin UI settings table for NCF
CREATE TABLE IF NOT EXISTS public.admin_ui_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  keyname VARCHAR(191) NOT NULL UNIQUE,
  value_json JSONB NOT NULL,
  updated_by UUID REFERENCES auth.users(id),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create launchpad projects table
CREATE TABLE IF NOT EXISTS public.launchpad_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(191) NOT NULL,
  token_id UUID REFERENCES public.tokens(id),
  description TEXT,
  price DECIMAL(30,8),
  total_supply DECIMAL(30,8),
  allocation_per_user DECIMAL(30,8),
  start_at TIMESTAMP WITH TIME ZONE,
  end_at TIMESTAMP WITH TIME ZONE,
  whitelist JSONB,
  vesting JSONB,
  metadata JSONB,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'live', 'closed', 'cancelled')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create NCF action logs for admin audit trail
CREATE TABLE IF NOT EXISTS public.ncf_action_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID REFERENCES auth.users(id),
  action_key VARCHAR(191),
  old_value TEXT,
  new_value TEXT,
  note VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create referral tiers table
CREATE TABLE IF NOT EXISTS public.referral_tiers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(191) NOT NULL,
  level INT NOT NULL,
  commission_percent DECIMAL(5,2) NOT NULL,
  min_referrals INT DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create P2P orders table
CREATE TABLE IF NOT EXISTS public.p2p_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id UUID REFERENCES auth.users(id),
  buyer_id UUID REFERENCES auth.users(id),
  token_id UUID REFERENCES public.tokens(id),
  amount DECIMAL(30,8) NOT NULL,
  price DECIMAL(30,8) NOT NULL,
  payment_method VARCHAR(191),
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'locked', 'completed', 'disputed', 'cancelled')),
  escrow_released BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on all new tables
ALTER TABLE public.tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trading_pairs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cms_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_ui_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.launchpad_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ncf_action_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_tiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.p2p_orders ENABLE ROW LEVEL SECURITY;

-- RLS Policies for tokens (admins manage, users view active)
CREATE POLICY "Admins can manage tokens"
  ON public.tokens FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can view active tokens"
  ON public.tokens FOR SELECT
  USING (status = 'active');

-- RLS Policies for trading pairs
CREATE POLICY "Admins can manage trading pairs"
  ON public.trading_pairs FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can view active pairs"
  ON public.trading_pairs FOR SELECT
  USING (status = 'active');

-- RLS Policies for CMS pages
CREATE POLICY "Admins can manage CMS pages"
  ON public.cms_pages FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Anyone can view published pages"
  ON public.cms_pages FOR SELECT
  USING (is_published = TRUE);

-- RLS Policies for admin UI settings
CREATE POLICY "Admins can manage UI settings"
  ON public.admin_ui_settings FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Anyone can view UI settings"
  ON public.admin_ui_settings FOR SELECT
  USING (TRUE);

-- RLS Policies for launchpad
CREATE POLICY "Admins can manage launchpad"
  ON public.launchpad_projects FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can view live projects"
  ON public.launchpad_projects FOR SELECT
  USING (status = 'live');

-- RLS Policies for action logs
CREATE POLICY "Admins can view action logs"
  ON public.ncf_action_logs FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "System can insert action logs"
  ON public.ncf_action_logs FOR INSERT
  WITH CHECK (TRUE);

-- RLS Policies for referral tiers
CREATE POLICY "Admins can manage referral tiers"
  ON public.referral_tiers FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can view referral tiers"
  ON public.referral_tiers FOR SELECT
  USING (TRUE);

-- RLS Policies for P2P orders
CREATE POLICY "Users can view own P2P orders"
  ON public.p2p_orders FOR SELECT
  USING (auth.uid() = seller_id OR auth.uid() = buyer_id);

CREATE POLICY "Users can create P2P orders"
  ON public.p2p_orders FOR INSERT
  WITH CHECK (auth.uid() = seller_id);

CREATE POLICY "Admins can manage P2P orders"
  ON public.p2p_orders FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Create indexes for performance
CREATE INDEX idx_tokens_symbol ON public.tokens(symbol);
CREATE INDEX idx_trading_pairs_symbol ON public.trading_pairs(symbol);
CREATE INDEX idx_cms_pages_slug ON public.cms_pages(slug);
CREATE INDEX idx_launchpad_status ON public.launchpad_projects(status);
CREATE INDEX idx_p2p_orders_status ON public.p2p_orders(status);

-- Insert default UI settings
INSERT INTO public.admin_ui_settings (keyname, value_json) VALUES
('theme_tokens', '{
  "primary_bg": "#06060a",
  "surface": "rgba(255,255,255,0.03)",
  "accent_gradient": ["#00E6C3", "#7C46FF"],
  "premium_gold": "#F5C542",
  "glass_blur": 18,
  "font_primary": "Inter",
  "font_heading": "Satoshi Variable",
  "floating_coins_enabled": true,
  "coin_count": {"desktop": 24, "mobile": 6}
}'::jsonb),
('dashboard_layout', '{
  "widgets": [
    {"key":"growthChart","pos":1,"visible":true,"width":"2/3"},
    {"key":"wallets","pos":2,"visible":true,"width":"1/3"},
    {"key":"leaderboard","pos":3,"visible":true,"width":"1/3"},
    {"key":"staking","pos":4,"visible":true,"width":"1/3"}
  ]
}'::jsonb),
('coin_canvas_config', '{
  "enabled": true,
  "maxCoinsDesktop": 24,
  "maxCoinsMobile": 6,
  "cursorReaction": {"strength": 0.4, "radius": 180}
}'::jsonb)
ON CONFLICT (keyname) DO NOTHING;