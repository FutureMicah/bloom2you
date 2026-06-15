
CREATE OR REPLACE FUNCTION public.sync_profile_balance_to_wallet()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.balance IS NOT DISTINCT FROM NEW.balance THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.wallet_balances (user_id, asset_symbol, available, locked)
  VALUES (NEW.id, 'USDT', COALESCE(NEW.balance, 0), 0)
  ON CONFLICT (user_id, asset_symbol)
  DO UPDATE SET available = COALESCE(NEW.balance, 0);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_sync_balance_to_wallet ON public.profiles;
CREATE TRIGGER profiles_sync_balance_to_wallet
AFTER INSERT OR UPDATE OF balance ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.sync_profile_balance_to_wallet();

-- Backfill: align USDT wallet balance to profile.balance for every existing user
INSERT INTO public.wallet_balances (user_id, asset_symbol, available, locked)
SELECT p.id, 'USDT', COALESCE(p.balance, 0), 0
FROM public.profiles p
ON CONFLICT (user_id, asset_symbol)
DO UPDATE SET available = EXCLUDED.available;
