
-- ===== SECURITY HARDENING =====

-- payment_gateways: authenticated only
DROP POLICY IF EXISTS "Anyone can view payment gateways" ON public.payment_gateways;
DROP POLICY IF EXISTS "Public can view payment gateways" ON public.payment_gateways;
DROP POLICY IF EXISTS "Authenticated users can view payment gateways" ON public.payment_gateways;
CREATE POLICY "Authenticated users can view payment gateways"
  ON public.payment_gateways FOR SELECT
  TO authenticated USING (status = true);

-- admin_ui_settings: admins manage; public theme/branding readable
DROP POLICY IF EXISTS "Anyone can view admin_ui_settings" ON public.admin_ui_settings;
DROP POLICY IF EXISTS "Public can view theme settings" ON public.admin_ui_settings;
DROP POLICY IF EXISTS "Admins manage admin_ui_settings" ON public.admin_ui_settings;
CREATE POLICY "Public can view theme settings"
  ON public.admin_ui_settings FOR SELECT
  USING (keyname IN ('theme', 'branding', 'site_meta'));
CREATE POLICY "Admins manage admin_ui_settings"
  ON public.admin_ui_settings FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- transactions: tighten
DROP POLICY IF EXISTS "Anyone can insert transactions" ON public.transactions;
DROP POLICY IF EXISTS "Users can view their own transactions" ON public.transactions;
DROP POLICY IF EXISTS "Admins can manage all transactions" ON public.transactions;
CREATE POLICY "Users can view their own transactions"
  ON public.transactions FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage all transactions"
  ON public.transactions FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- user_roles: read own, only admins modify
DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Only admins can modify roles" ON public.user_roles;
CREATE POLICY "Users can view their own roles"
  ON public.user_roles FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Only admins can modify roles"
  ON public.user_roles FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- profiles: balance constraints
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS balance_non_negative;
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS balance_max_limit;
ALTER TABLE public.profiles ADD CONSTRAINT balance_non_negative CHECK (balance >= 0);
ALTER TABLE public.profiles ADD CONSTRAINT balance_max_limit CHECK (balance <= 10000000);

-- Audit trigger for profile balance changes
CREATE OR REPLACE FUNCTION public.log_profile_balance_change()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.balance IS DISTINCT FROM NEW.balance THEN
    INSERT INTO public.ncf_action_logs (admin_id, action_key, old_value, new_value, note)
    VALUES (
      auth.uid(),
      'profile.balance.change',
      OLD.balance::text,
      NEW.balance::text,
      'User: ' || NEW.id::text
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS profile_balance_audit ON public.profiles;
CREATE TRIGGER profile_balance_audit
  AFTER UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.log_profile_balance_change();

-- ===== NEW TABLES FOR PREMIUM FEATURES =====

-- Watchlist
CREATE TABLE IF NOT EXISTS public.watchlist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  symbol TEXT NOT NULL,
  name TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, symbol)
);
ALTER TABLE public.watchlist ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own watchlist" ON public.watchlist
  FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  message TEXT,
  type TEXT DEFAULT 'info',
  read BOOLEAN DEFAULT false,
  link TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own notifications" ON public.notifications
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users update own notifications" ON public.notifications
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins manage notifications" ON public.notifications
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Achievements
CREATE TABLE IF NOT EXISTS public.achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  badge_key TEXT NOT NULL,
  badge_name TEXT NOT NULL,
  description TEXT,
  xp INT DEFAULT 0,
  earned_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, badge_key)
);
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own achievements" ON public.achievements
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "System inserts achievements" ON public.achievements
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Goals
CREATE TABLE IF NOT EXISTS public.goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  target_amount NUMERIC NOT NULL,
  current_amount NUMERIC DEFAULT 0,
  target_date DATE,
  category TEXT DEFAULT 'savings',
  icon TEXT DEFAULT 'target',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own goals" ON public.goals
  FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Learning articles
CREATE TABLE IF NOT EXISTS public.learning_articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  excerpt TEXT,
  content TEXT,
  category TEXT DEFAULT 'beginner',
  read_time INT DEFAULT 5,
  cover_emoji TEXT DEFAULT '📚',
  is_published BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.learning_articles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads published articles" ON public.learning_articles
  FOR SELECT USING (is_published = true);
CREATE POLICY "Admins manage articles" ON public.learning_articles
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Portfolio snapshots
CREATE TABLE IF NOT EXISTS public.portfolio_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  balance NUMERIC NOT NULL,
  invested NUMERIC DEFAULT 0,
  profit NUMERIC DEFAULT 0,
  snapshot_date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, snapshot_date)
);
ALTER TABLE public.portfolio_snapshots ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own snapshots" ON public.portfolio_snapshots
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users insert own snapshots" ON public.portfolio_snapshots
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Seed some learning articles
INSERT INTO public.learning_articles (title, excerpt, content, category, read_time, cover_emoji) VALUES
('Crypto Investing 101', 'Everything beginners need to know about cryptocurrency investing.', 'Cryptocurrency is a digital form of currency that uses cryptography for security. Bitcoin, the first crypto, launched in 2009 and pioneered the blockchain concept...', 'beginner', 5, '🚀'),
('Understanding DeFi', 'Decentralized Finance is reshaping global markets. Here is how it works.', 'DeFi removes intermediaries from financial transactions using smart contracts on blockchains like Ethereum...', 'intermediate', 8, '🏦'),
('Risk Management Strategies', 'Protect your portfolio with these proven techniques.', 'Diversification, position sizing, and stop-losses are the foundation of risk management...', 'advanced', 10, '🛡️'),
('How to Read Candlestick Charts', 'Master technical analysis with this comprehensive guide.', 'A candlestick shows the open, high, low, and close prices for a specific period...', 'intermediate', 7, '📊'),
('Tax Optimization for Crypto', 'Legal strategies to minimize your crypto tax burden.', 'Holding for over a year qualifies for long-term capital gains rates in most jurisdictions...', 'advanced', 12, '💰'),
('Building Long-Term Wealth', 'The compound interest mindset for crypto investors.', 'Time in the market beats timing the market. Dollar-cost averaging removes emotion...', 'beginner', 6, '📈')
ON CONFLICT DO NOTHING;
