
-- 1) Bloom ID for user-to-user transfers
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS bloom_id text UNIQUE;

CREATE OR REPLACE FUNCTION public.generate_bloom_id()
RETURNS text LANGUAGE plpgsql AS $$
DECLARE
  candidate text;
  exists_count int;
BEGIN
  LOOP
    candidate := 'BLM-' || upper(substring(replace(encode(gen_random_bytes(5),'base64'),'/','A') from 1 for 6));
    candidate := regexp_replace(candidate, '[^A-Z0-9-]', 'X', 'g');
    SELECT count(*) INTO exists_count FROM public.profiles WHERE bloom_id = candidate;
    EXIT WHEN exists_count = 0;
  END LOOP;
  RETURN candidate;
END;
$$;

-- Backfill existing users
UPDATE public.profiles SET bloom_id = public.generate_bloom_id() WHERE bloom_id IS NULL;

-- 2) Update handle_new_user: assign bloom_id + welcome notification
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  new_bloom_id text;
BEGIN
  new_bloom_id := public.generate_bloom_id();
  INSERT INTO public.profiles (id, full_name, referral_code, bloom_id, created_at)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name', SUBSTRING(MD5(NEW.id::TEXT) FROM 1 FOR 8), new_bloom_id, NOW());
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  INSERT INTO public.wallet_balances (user_id, asset_symbol, available, locked)
  SELECT NEW.id, symbol, 0, 0 FROM public.assets WHERE is_active = true
  ON CONFLICT DO NOTHING;
  -- Welcome notification
  INSERT INTO public.notifications (user_id, title, message, type)
  VALUES (
    NEW.id,
    'Welcome to Bloom 🌸',
    'Your Bloom account is ready. Your transfer ID is ' || new_bloom_id || '. Complete KYC to unlock withdrawals and premium features.',
    'success'
  );
  RETURN NEW;
END;
$$;

-- 3) Premium grant/revoke audit + protect from self-grant
CREATE OR REPLACE FUNCTION public.audit_premium_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF OLD.is_premium IS DISTINCT FROM NEW.is_premium THEN
    -- Block non-admins from changing premium status
    IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin') THEN
      RAISE EXCEPTION 'Only admins can change premium status';
    END IF;
    INSERT INTO public.ncf_action_logs (admin_id, action_key, old_value, new_value, note)
    VALUES (
      auth.uid(),
      CASE WHEN NEW.is_premium THEN 'premium.granted' ELSE 'premium.revoked' END,
      jsonb_build_object('is_premium', OLD.is_premium)::text,
      jsonb_build_object('is_premium', NEW.is_premium)::text,
      'Affected user: ' || NEW.id::text || ' (' || COALESCE(NEW.full_name,'Unnamed') || ')'
    );
    -- Notify the affected user
    INSERT INTO public.notifications (user_id, title, message, type)
    VALUES (
      NEW.id,
      CASE WHEN NEW.is_premium THEN 'Premium Access Granted 👑' ELSE 'Premium Access Revoked' END,
      CASE WHEN NEW.is_premium
        THEN 'You now have access to Earn, Advanced Trading and Withdrawals.'
        ELSE 'Your premium features have been disabled. Contact support if this was unexpected.'
      END,
      CASE WHEN NEW.is_premium THEN 'success' ELSE 'warning' END
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_audit_premium ON public.profiles;
CREATE TRIGGER profiles_audit_premium
  AFTER UPDATE OF is_premium ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.audit_premium_change();

-- 4) Internal Bloom-to-Bloom transfers (admin-controlled)
CREATE TABLE IF NOT EXISTS public.internal_transfers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_bloom_id text NOT NULL,
  amount numeric NOT NULL CHECK (amount > 0),
  currency text NOT NULL DEFAULT 'USDT',
  note text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','cancelled')),
  admin_note text,
  approved_by uuid REFERENCES auth.users(id),
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.internal_transfers TO authenticated;
GRANT ALL ON public.internal_transfers TO service_role;

ALTER TABLE public.internal_transfers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own transfers" ON public.internal_transfers
  FOR SELECT TO authenticated
  USING (auth.uid() = sender_id OR auth.uid() = recipient_id OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users create transfers as sender" ON public.internal_transfers
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = sender_id AND status = 'pending');

CREATE POLICY "Admins manage all transfers" ON public.internal_transfers
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER internal_transfers_updated_at
  BEFORE UPDATE ON public.internal_transfers
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Process approved transfer: move balance + notify both parties
CREATE OR REPLACE FUNCTION public.process_internal_transfer()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  sender_bal numeric;
BEGIN
  IF NEW.status = 'approved' AND OLD.status = 'pending' THEN
    SELECT balance INTO sender_bal FROM public.profiles WHERE id = NEW.sender_id FOR UPDATE;
    IF sender_bal < NEW.amount THEN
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
$$;

CREATE TRIGGER internal_transfers_process
  BEFORE UPDATE OF status ON public.internal_transfers
  FOR EACH ROW EXECUTE FUNCTION public.process_internal_transfer();
