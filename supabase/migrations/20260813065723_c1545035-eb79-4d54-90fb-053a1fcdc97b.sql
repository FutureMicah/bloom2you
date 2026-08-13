-- 1. Guarantee Bloom ID uniqueness at the database level
CREATE UNIQUE INDEX IF NOT EXISTS profiles_bloom_id_unique ON public.profiles (bloom_id) WHERE bloom_id IS NOT NULL;

-- 2. Signup failure diagnostics log
CREATE TABLE IF NOT EXISTS public.signup_failures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text,
  step text NOT NULL,
  error_message text,
  error_code text,
  context jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT INSERT ON public.signup_failures TO anon, authenticated;
GRANT SELECT ON public.signup_failures TO authenticated;
GRANT ALL ON public.signup_failures TO service_role;

ALTER TABLE public.signup_failures ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can report a signup failure" ON public.signup_failures;
CREATE POLICY "Anyone can report a signup failure"
ON public.signup_failures FOR INSERT TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can read signup failures" ON public.signup_failures;
CREATE POLICY "Admins can read signup failures"
ON public.signup_failures FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- 3. Bloom ID generator: pre-insert collision check + bounded retries
CREATE OR REPLACE FUNCTION public.generate_bloom_id()
RETURNS text
LANGUAGE plpgsql
SET search_path = public
AS $function$
DECLARE
  chars text := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  candidate text;
  i int;
  attempt int := 0;
BEGIN
  LOOP
    attempt := attempt + 1;
    candidate := 'BLM-';
    FOR i IN 1..6 LOOP
      candidate := candidate || substr(chars, floor(random() * length(chars))::int + 1, 1);
    END LOOP;

    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE bloom_id = candidate) THEN
      RETURN candidate;
    END IF;

    IF attempt >= 25 THEN
      RAISE EXCEPTION 'Could not generate a unique Bloom ID after % attempts', attempt
        USING ERRCODE = 'unique_violation';
    END IF;
  END LOOP;
END;
$function$;

-- 4. Health check for required database functions
CREATE OR REPLACE FUNCTION public.db_health_check()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SET search_path = public
AS $function$
DECLARE
  required text[] := ARRAY[
    'gen_random_uuid()',
    'public.generate_bloom_id()',
    'public.handle_new_user()',
    'public.has_role(uuid, app_role)',
    'public.create_investment(uuid, numeric)'
  ];
  fn text;
  missing text[] := '{}';
  sample text;
BEGIN
  FOREACH fn IN ARRAY required LOOP
    BEGIN
      PERFORM fn::regprocedure;
    EXCEPTION WHEN OTHERS THEN
      missing := missing || fn;
    END;
  END LOOP;

  -- Verify Bloom ID generation actually runs
  BEGIN
    sample := public.generate_bloom_id();
  EXCEPTION WHEN OTHERS THEN
    missing := missing || ('generate_bloom_id runtime: ' || SQLERRM);
    sample := NULL;
  END;

  RETURN jsonb_build_object(
    'healthy', (array_length(missing, 1) IS NULL),
    'missing', to_jsonb(missing),
    'sample_bloom_id', sample,
    'checked_at', now()
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.db_health_check() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.db_health_check() TO anon, authenticated, service_role;

-- 5. Step-aware signup trigger with precise error reporting
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  step text := 'init';
  new_bloom_id text;
  ref_code text;
  promo text;
  referrer uuid;
  promo_row public.promo_codes%ROWTYPE;
  attempt int := 0;
BEGIN
  step := 'parse_metadata';
  ref_code := NULLIF(trim(NEW.raw_user_meta_data->>'referral_code'), '');
  promo := upper(NULLIF(trim(NEW.raw_user_meta_data->>'promo_code'), ''));

  step := 'resolve_referrer';
  IF ref_code IS NOT NULL THEN
    SELECT id INTO referrer FROM public.profiles
    WHERE referral_code = ref_code OR bloom_id = upper(ref_code) LIMIT 1;
  END IF;

  step := 'create_profile';
  LOOP
    attempt := attempt + 1;
    new_bloom_id := public.generate_bloom_id();
    BEGIN
      INSERT INTO public.profiles (id, full_name, referral_code, bloom_id, referred_by, created_at)
      VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name',
              SUBSTRING(MD5(NEW.id::TEXT) FROM 1 FOR 8), new_bloom_id, referrer, NOW());
      EXIT;
    EXCEPTION WHEN unique_violation THEN
      IF attempt >= 5 THEN
        RAISE EXCEPTION 'Bloom ID collision could not be resolved after % attempts', attempt;
      END IF;
    END;
  END LOOP;

  step := 'record_referral';
  IF referrer IS NOT NULL THEN
    INSERT INTO public.referrals (referrer_id, referred_id) VALUES (referrer, NEW.id);
  END IF;

  step := 'assign_role';
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user')
  ON CONFLICT DO NOTHING;

  step := 'seed_wallets';
  INSERT INTO public.wallet_balances (user_id, asset_symbol, available, locked)
  SELECT NEW.id, symbol, 0, 0 FROM public.assets WHERE is_active = true
  ON CONFLICT DO NOTHING;

  step := 'welcome_notification';
  INSERT INTO public.notifications (user_id, title, message, type)
  VALUES (
    NEW.id,
    'Welcome to Bloom 🌸',
    'Your Bloom account is ready. Your transfer ID is ' || new_bloom_id || '. Complete KYC to unlock withdrawals and premium features.',
    'success'
  );

  step := 'apply_promo';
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
EXCEPTION WHEN OTHERS THEN
  RAISE EXCEPTION 'signup_step=% code=% detail=%', step, SQLSTATE, SQLERRM
    USING ERRCODE = SQLSTATE;
END;
$function$;