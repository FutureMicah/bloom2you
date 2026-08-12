ALTER TABLE public.investment_plans
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS risk_level text NOT NULL DEFAULT 'moderate',
  ADD COLUMN IF NOT EXISTS management_fee_pct numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS payout_frequency text NOT NULL DEFAULT 'end_of_term',
  ADD COLUMN IF NOT EXISTS is_featured boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.create_investment(_plan_id uuid, _amount numeric)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  p public.investment_plans%ROWTYPE;
  uid uuid := auth.uid();
  bal numeric;
  new_id uuid;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  IF _amount IS NULL OR _amount <= 0 THEN
    RAISE EXCEPTION 'Amount must be greater than zero';
  END IF;

  SELECT * INTO p FROM public.investment_plans WHERE id = _plan_id AND status = true;
  IF p.id IS NULL THEN
    RAISE EXCEPTION 'Package unavailable';
  END IF;
  IF _amount < p.min_amount OR (p.max_amount > 0 AND _amount > p.max_amount) THEN
    RAISE EXCEPTION 'Amount must be between % and %', p.min_amount, p.max_amount;
  END IF;

  PERFORM 1 FROM public.profiles WHERE id = uid FOR UPDATE;
  SELECT COALESCE(balance, 0) INTO bal FROM public.profiles WHERE id = uid;
  IF bal < _amount THEN
    RAISE EXCEPTION 'Insufficient balance (% available)', bal;
  END IF;

  UPDATE public.profiles SET balance = balance - _amount WHERE id = uid;

  INSERT INTO public.investments (user_id, plan_id, amount, status, start_date, end_date)
  VALUES (uid, p.id, _amount, 'active', now(), now() + make_interval(days => p.duration_days))
  RETURNING id INTO new_id;

  INSERT INTO public.transactions (user_id, type, amount, description)
  VALUES (uid, 'investment', _amount, 'Subscribed to ' || p.name || ' management package');

  INSERT INTO public.notifications (user_id, title, message, type)
  VALUES (uid, 'Package activated', 'Your ' || p.name || ' package is now active with ' || p.roi_percent || '% projected ROI over ' || p.duration_days || ' days.', 'success');

  RETURN new_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_investment(uuid, numeric) TO authenticated;