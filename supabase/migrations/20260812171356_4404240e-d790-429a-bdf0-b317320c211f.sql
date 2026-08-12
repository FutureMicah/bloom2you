
CREATE TABLE public.promo_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  description text,
  bonus_amount numeric NOT NULL DEFAULT 0,
  min_investment numeric NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.promo_codes TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.promo_codes TO authenticated;
GRANT ALL ON public.promo_codes TO service_role;
ALTER TABLE public.promo_codes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view active promo codes" ON public.promo_codes FOR SELECT USING (is_active = true OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins manage promo codes" ON public.promo_codes FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TRIGGER trg_promo_codes_updated BEFORE UPDATE ON public.promo_codes FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.user_promos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  promo_code text NOT NULL,
  bonus_amount numeric NOT NULL DEFAULT 0,
  min_investment numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending',
  credited_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, promo_code)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_promos TO authenticated;
GRANT ALL ON public.user_promos TO service_role;
ALTER TABLE public.user_promos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own promos" ON public.user_promos FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins manage user promos" ON public.user_promos FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TRIGGER trg_user_promos_updated BEFORE UPDATE ON public.user_promos FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.promo_codes (code, description, bonus_amount, min_investment)
VALUES ('GET500', 'Get a $500 bonus after investing $500', 500, 500)
ON CONFLICT (code) DO NOTHING;

-- Sign-up handling: referral + promo
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  new_bloom_id text;
  ref_code text;
  promo text;
  referrer uuid;
  promo_row public.promo_codes%ROWTYPE;
BEGIN
  new_bloom_id := public.generate_bloom_id();
  ref_code := NULLIF(trim(NEW.raw_user_meta_data->>'referral_code'), '');
  promo := upper(NULLIF(trim(NEW.raw_user_meta_data->>'promo_code'), ''));

  IF ref_code IS NOT NULL THEN
    SELECT id INTO referrer FROM public.profiles WHERE referral_code = ref_code OR bloom_id = upper(ref_code) LIMIT 1;
  END IF;

  INSERT INTO public.profiles (id, full_name, referral_code, bloom_id, referred_by, created_at)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name', SUBSTRING(MD5(NEW.id::TEXT) FROM 1 FOR 8), new_bloom_id, referrer, NOW());

  IF referrer IS NOT NULL THEN
    INSERT INTO public.referrals (referrer_id, referred_id) VALUES (referrer, NEW.id);
  END IF;

  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  INSERT INTO public.wallet_balances (user_id, asset_symbol, available, locked)
  SELECT NEW.id, symbol, 0, 0 FROM public.assets WHERE is_active = true
  ON CONFLICT DO NOTHING;

  INSERT INTO public.notifications (user_id, title, message, type)
  VALUES (
    NEW.id,
    'Welcome to Bloom 🌸',
    'Your Bloom account is ready. Your transfer ID is ' || new_bloom_id || '. Complete KYC to unlock withdrawals and premium features.',
    'success'
  );

  IF promo IS NOT NULL THEN
    SELECT * INTO promo_row FROM public.promo_codes
    WHERE code = promo AND is_active = true AND (expires_at IS NULL OR expires_at > now());
    IF promo_row.id IS NOT NULL THEN
      INSERT INTO public.user_promos (user_id, promo_code, bonus_amount, min_investment)
      VALUES (NEW.id, promo_row.code, promo_row.bonus_amount, promo_row.min_investment)
      ON CONFLICT DO NOTHING;
      INSERT INTO public.notifications (user_id, title, message, type)
      VALUES (
        NEW.id,
        'Promo ' || promo_row.code || ' applied 🎁',
        'Invest ' || promo_row.min_investment || ' USD and we will credit your ' || promo_row.bonus_amount || ' USD bonus automatically.',
        'info'
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;

-- Credit promo bonus once deposits reach the threshold
CREATE OR REPLACE FUNCTION public.check_promo_bonus()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  total numeric;
  p public.user_promos%ROWTYPE;
BEGIN
  IF NEW.status::text <> 'approved' THEN
    RETURN NEW;
  END IF;

  SELECT * INTO p FROM public.user_promos
  WHERE user_id = NEW.user_id AND status = 'pending'
  ORDER BY created_at LIMIT 1;

  IF p.id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT COALESCE(sum(amount), 0) INTO total FROM public.deposits
  WHERE user_id = NEW.user_id AND status = 'approved';

  IF total >= p.min_investment THEN
    UPDATE public.user_promos SET status = 'credited', credited_at = now() WHERE id = p.id;
    UPDATE public.profiles SET balance = COALESCE(balance, 0) + p.bonus_amount WHERE id = NEW.user_id;
    INSERT INTO public.transactions (user_id, type, amount, description)
    VALUES (NEW.user_id, 'profit', p.bonus_amount, 'Promo bonus (' || p.promo_code || ')');
    INSERT INTO public.notifications (user_id, title, message, type)
    VALUES (NEW.user_id, 'Bonus credited 🎉', 'Your ' || p.bonus_amount || ' USD ' || p.promo_code || ' bonus has been added to your balance.', 'success');
  END IF;

  RETURN NEW;
END;
$function$;

CREATE TRIGGER trg_deposits_promo_bonus
AFTER INSERT OR UPDATE OF status ON public.deposits
FOR EACH ROW EXECUTE FUNCTION public.check_promo_bonus();
