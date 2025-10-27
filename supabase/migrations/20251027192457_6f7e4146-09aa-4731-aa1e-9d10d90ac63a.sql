-- Create enum for user roles
CREATE TYPE app_role AS ENUM ('admin', 'user');

-- Create enum for investment status
CREATE TYPE investment_status AS ENUM ('active', 'completed', 'cancelled');

-- Create enum for transaction status
CREATE TYPE transaction_status AS ENUM ('pending', 'approved', 'rejected');

-- Create enum for transaction types
CREATE TYPE transaction_type AS ENUM ('deposit', 'withdrawal', 'investment', 'profit', 'referral', 'premium');

-- Create profiles table (extends auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  phone TEXT,
  is_premium BOOLEAN DEFAULT FALSE,
  premium_since TIMESTAMPTZ,
  premium_expires TIMESTAMPTZ,
  premium_txhash TEXT,
  balance DECIMAL(18,8) DEFAULT 0.00000000,
  referral_code TEXT UNIQUE,
  referred_by UUID REFERENCES profiles(id),
  last_login TIMESTAMPTZ,
  ip_address TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create user_roles table (for admin role management)
CREATE TABLE user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, role)
);

-- Function to check if user has a role
CREATE OR REPLACE FUNCTION has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Investment plans table
CREATE TABLE investment_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  min_amount DECIMAL(18,8) NOT NULL,
  max_amount DECIMAL(18,8) NOT NULL,
  roi_percent DECIMAL(5,2) NOT NULL,
  duration_days INTEGER NOT NULL,
  status BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Investments table
CREATE TABLE investments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  plan_id UUID REFERENCES investment_plans(id) NOT NULL,
  amount DECIMAL(18,8) NOT NULL,
  profit_earned DECIMAL(18,8) DEFAULT 0.00000000,
  status investment_status DEFAULT 'active',
  start_date TIMESTAMPTZ DEFAULT NOW(),
  end_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Deposits table
CREATE TABLE deposits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  amount DECIMAL(18,8) NOT NULL,
  currency TEXT DEFAULT 'USDT',
  txhash TEXT,
  status transaction_status DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Withdrawals table
CREATE TABLE withdrawals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  amount DECIMAL(18,8) NOT NULL,
  currency TEXT DEFAULT 'USDT',
  wallet_address TEXT NOT NULL,
  status transaction_status DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Transactions table
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  type transaction_type NOT NULL,
  amount DECIMAL(18,8) NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Referrals table
CREATE TABLE referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  referred_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  commission DECIMAL(18,8) DEFAULT 0.00000000,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Premium plans table
CREATE TABLE premium_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  price_usd DECIMAL(10,2) NOT NULL,
  duration_days INTEGER,
  features TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Premium purchases table
CREATE TABLE premium_purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  plan_id UUID REFERENCES premium_plans(id) NOT NULL,
  amount_usd DECIMAL(10,2) NOT NULL,
  currency TEXT NOT NULL,
  txhash TEXT,
  status transaction_status DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- KYC documents table
CREATE TABLE kyc_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  doc_type TEXT NOT NULL,
  file_path TEXT NOT NULL,
  status transaction_status DEFAULT 'pending',
  submitted_at TIMESTAMPTZ DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ
);

-- Support tickets table
CREATE TABLE support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT DEFAULT 'open',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Settings table
CREATE TABLE settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_name TEXT DEFAULT 'Future 2.0',
  site_email TEXT DEFAULT 'support@future2.online',
  currency TEXT DEFAULT 'USDT',
  logo TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Payment gateways table
CREATE TABLE payment_gateways (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  currency TEXT NOT NULL,
  wallet_address TEXT,
  status BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE investment_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE investments ENABLE ROW LEVEL SECURITY;
ALTER TABLE deposits ENABLE ROW LEVEL SECURITY;
ALTER TABLE withdrawals ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE premium_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE premium_purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE kyc_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_gateways ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Admins can view all profiles" ON profiles FOR SELECT USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update all profiles" ON profiles FOR UPDATE USING (has_role(auth.uid(), 'admin'));

-- RLS Policies for user_roles
CREATE POLICY "Admins can manage roles" ON user_roles FOR ALL USING (has_role(auth.uid(), 'admin'));

-- RLS Policies for investment_plans
CREATE POLICY "Anyone can view investment plans" ON investment_plans FOR SELECT USING (status = TRUE);
CREATE POLICY "Admins can manage plans" ON investment_plans FOR ALL USING (has_role(auth.uid(), 'admin'));

-- RLS Policies for investments
CREATE POLICY "Users can view own investments" ON investments FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create investments" ON investments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can view all investments" ON investments FOR SELECT USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update investments" ON investments FOR UPDATE USING (has_role(auth.uid(), 'admin'));

-- RLS Policies for deposits
CREATE POLICY "Users can view own deposits" ON deposits FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create deposits" ON deposits FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can view all deposits" ON deposits FOR SELECT USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update deposits" ON deposits FOR UPDATE USING (has_role(auth.uid(), 'admin'));

-- RLS Policies for withdrawals
CREATE POLICY "Users can view own withdrawals" ON withdrawals FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create withdrawals" ON withdrawals FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can view all withdrawals" ON withdrawals FOR SELECT USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update withdrawals" ON withdrawals FOR UPDATE USING (has_role(auth.uid(), 'admin'));

-- RLS Policies for transactions
CREATE POLICY "Users can view own transactions" ON transactions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all transactions" ON transactions FOR SELECT USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "System can insert transactions" ON transactions FOR INSERT WITH CHECK (TRUE);

-- RLS Policies for referrals
CREATE POLICY "Users can view own referrals" ON referrals FOR SELECT USING (auth.uid() = referrer_id OR auth.uid() = referred_id);
CREATE POLICY "Admins can view all referrals" ON referrals FOR SELECT USING (has_role(auth.uid(), 'admin'));

-- RLS Policies for premium_plans
CREATE POLICY "Anyone can view premium plans" ON premium_plans FOR SELECT USING (TRUE);
CREATE POLICY "Admins can manage premium plans" ON premium_plans FOR ALL USING (has_role(auth.uid(), 'admin'));

-- RLS Policies for premium_purchases
CREATE POLICY "Users can view own purchases" ON premium_purchases FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create purchases" ON premium_purchases FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can view all purchases" ON premium_purchases FOR SELECT USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update purchases" ON premium_purchases FOR UPDATE USING (has_role(auth.uid(), 'admin'));

-- RLS Policies for kyc_documents
CREATE POLICY "Users can view own KYC" ON kyc_documents FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can submit KYC" ON kyc_documents FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can manage KYC" ON kyc_documents FOR ALL USING (has_role(auth.uid(), 'admin'));

-- RLS Policies for support_tickets
CREATE POLICY "Users can view own tickets" ON support_tickets FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create tickets" ON support_tickets FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own tickets" ON support_tickets FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage tickets" ON support_tickets FOR ALL USING (has_role(auth.uid(), 'admin'));

-- RLS Policies for settings
CREATE POLICY "Anyone can view settings" ON settings FOR SELECT USING (TRUE);
CREATE POLICY "Admins can update settings" ON settings FOR UPDATE USING (has_role(auth.uid(), 'admin'));

-- RLS Policies for payment_gateways
CREATE POLICY "Anyone can view active gateways" ON payment_gateways FOR SELECT USING (status = TRUE);
CREATE POLICY "Admins can manage gateways" ON payment_gateways FOR ALL USING (has_role(auth.uid(), 'admin'));

-- Trigger to automatically create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, referral_code, created_at)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'full_name',
    SUBSTRING(MD5(NEW.id::TEXT) FROM 1 FOR 8),
    NOW()
  );
  
  -- Assign default user role
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user');
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Trigger for updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_investment_plans_updated_at BEFORE UPDATE ON investment_plans FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_investments_updated_at BEFORE UPDATE ON investments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_deposits_updated_at BEFORE UPDATE ON deposits FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_withdrawals_updated_at BEFORE UPDATE ON withdrawals FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_support_tickets_updated_at BEFORE UPDATE ON support_tickets FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_settings_updated_at BEFORE UPDATE ON settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_payment_gateways_updated_at BEFORE UPDATE ON payment_gateways FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert sample data
INSERT INTO settings (site_name, site_email, currency) VALUES ('Future 2.0', 'support@future2.online', 'USDT');

INSERT INTO premium_plans (name, price_usd, features) VALUES 
('Premium (All Features)', 200.00, 'Exchange, KYC, Multi-Wallets, API Keys, Advanced Charts');

INSERT INTO investment_plans (name, min_amount, max_amount, roi_percent, duration_days, status) VALUES
('Bronze Plan', 100.00, 999.99, 5.00, 7, TRUE),
('Silver Plan', 1000.00, 4999.99, 7.50, 14, TRUE),
('Gold Plan', 5000.00, 100000.00, 10.00, 30, TRUE);

INSERT INTO payment_gateways (name, currency, wallet_address, status) VALUES
('USDT-TRC20', 'USDT', 'TExampleWalletAddress123', TRUE),
('Bitcoin', 'BTC', '1ExampleBTCAddress123', TRUE),
('Ethereum', 'ETH', '0xExampleETHAddress123', TRUE);