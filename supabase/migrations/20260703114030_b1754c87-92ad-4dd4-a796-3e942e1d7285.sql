
-- 1. Address book
CREATE TABLE public.address_book (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  label text NOT NULL,
  asset_symbol text NOT NULL,
  network text,
  address text NOT NULL,
  memo text,
  is_favorite boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, asset_symbol, address)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.address_book TO authenticated;
GRANT ALL ON public.address_book TO service_role;
ALTER TABLE public.address_book ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own address book" ON public.address_book FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER trg_address_book_updated BEFORE UPDATE ON public.address_book
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 2. Address blacklist (admin controlled)
CREATE TABLE public.address_blacklist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_symbol text,
  address text NOT NULL,
  reason text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(asset_symbol, address)
);
GRANT SELECT ON public.address_blacklist TO authenticated;
GRANT ALL ON public.address_blacklist TO service_role;
ALTER TABLE public.address_blacklist ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone auth can read blacklist" ON public.address_blacklist FOR SELECT
  TO authenticated USING (true);
CREATE POLICY "admins manage blacklist" ON public.address_blacklist FOR ALL
  TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 3. Fee config (single-row style; keyed by scope)
CREATE TABLE public.fee_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scope text NOT NULL UNIQUE,
  swap_fee_pct numeric NOT NULL DEFAULT 0.005,
  withdrawal_fee numeric NOT NULL DEFAULT 1,
  min_withdrawal numeric NOT NULL DEFAULT 10,
  max_withdrawal numeric NOT NULL DEFAULT 100000,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.fee_config TO authenticated;
GRANT ALL ON public.fee_config TO service_role;
ALTER TABLE public.fee_config ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone auth reads fees" ON public.fee_config FOR SELECT
  TO authenticated USING (true);
CREATE POLICY "admins manage fees" ON public.fee_config FOR ALL
  TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TRIGGER trg_fee_config_updated BEFORE UPDATE ON public.fee_config
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
INSERT INTO public.fee_config (scope) VALUES ('global') ON CONFLICT DO NOTHING;

-- 4. Tighten internal transfer atomicity (deterministic lock order to avoid deadlocks)
CREATE OR REPLACE FUNCTION public.process_internal_transfer()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  sender_bal numeric;
  first_id uuid;
  second_id uuid;
BEGIN
  IF NEW.status = 'approved' AND OLD.status = 'pending' THEN
    -- lock rows in a deterministic order to prevent deadlocks
    IF NEW.sender_id < NEW.recipient_id THEN
      first_id := NEW.sender_id; second_id := NEW.recipient_id;
    ELSE
      first_id := NEW.recipient_id; second_id := NEW.sender_id;
    END IF;
    PERFORM 1 FROM public.profiles WHERE id = first_id FOR UPDATE;
    PERFORM 1 FROM public.profiles WHERE id = second_id FOR UPDATE;

    SELECT balance INTO sender_bal FROM public.profiles WHERE id = NEW.sender_id;
    IF sender_bal IS NULL OR sender_bal < NEW.amount THEN
      RAISE EXCEPTION 'Sender has insufficient balance (% < %)', sender_bal, NEW.amount;
    END IF;

    UPDATE public.profiles SET balance = balance - NEW.amount WHERE id = NEW.sender_id;
    UPDATE public.profiles SET balance = COALESCE(balance,0) + NEW.amount WHERE id = NEW.recipient_id;
    NEW.approved_by := auth.uid();
    NEW.approved_at := now();
    INSERT INTO public.notifications (user_id, title, message, type) VALUES
      (NEW.sender_id, 'Transfer Approved', 'Your transfer of ' || NEW.amount || ' ' || NEW.currency || ' to ' || NEW.recipient_bloom_id || ' was approved.', 'success'),
      (NEW.recipient_id, 'You received ' || NEW.amount || ' ' || NEW.currency, 'A Bloom transfer has been credited to your account.', 'success');
  ELSIF NEW.status = 'rejected' AND OLD.status = 'pending' THEN
    NEW.approved_by := auth.uid();
    NEW.approved_at := now();
    INSERT INTO public.notifications (user_id, title, message, type) VALUES
      (NEW.sender_id, 'Transfer Rejected', COALESCE('Reason: ' || NEW.admin_note, 'Your transfer request was rejected by admin.'), 'warning');
  END IF;
  RETURN NEW;
END;
$function$;

-- 5. Since Premium is removed, relax audit trigger (still logs, no longer blocks)
CREATE OR REPLACE FUNCTION public.audit_premium_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF OLD.is_premium IS DISTINCT FROM NEW.is_premium THEN
    INSERT INTO public.ncf_action_logs (admin_id, action_key, old_value, new_value, note)
    VALUES (
      auth.uid(),
      CASE WHEN NEW.is_premium THEN 'premium.granted' ELSE 'premium.revoked' END,
      jsonb_build_object('is_premium', OLD.is_premium)::text,
      jsonb_build_object('is_premium', NEW.is_premium)::text,
      'Affected user: ' || NEW.id::text
    );
  END IF;
  RETURN NEW;
END;
$function$;

-- 6. Admin resend welcome helper
CREATE OR REPLACE FUNCTION public.admin_resend_welcome(_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  target_bloom text;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Only admins can resend welcome notifications';
  END IF;
  SELECT bloom_id INTO target_bloom FROM public.profiles WHERE id = _user_id;
  IF target_bloom IS NULL THEN
    RAISE EXCEPTION 'User not found';
  END IF;
  INSERT INTO public.notifications (user_id, title, message, type)
  VALUES (
    _user_id,
    'Welcome to Bloom 🌸',
    'Your Bloom account is ready. Your transfer ID is ' || target_bloom || '. Complete KYC to unlock withdrawals and premium features.',
    'success'
  );
  INSERT INTO public.ncf_action_logs (admin_id, action_key, old_value, new_value, note)
  VALUES (auth.uid(), 'welcome.resent', null, null, 'Affected user: ' || _user_id::text);
END;
$function$;
GRANT EXECUTE ON FUNCTION public.admin_resend_welcome(uuid) TO authenticated;

-- 7. Realtime for the tables we subscribe to
ALTER PUBLICATION supabase_realtime ADD TABLE public.address_book;
ALTER PUBLICATION supabase_realtime ADD TABLE public.address_blacklist;
