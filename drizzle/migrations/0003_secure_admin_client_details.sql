ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS kyc_status text NOT NULL DEFAULT 'not_submitted';

UPDATE public.profiles p
SET kyc_status = COALESCE((
  SELECT kd.status::text
  FROM public.kyc_documents kd
  WHERE kd.user_id = p.id
  ORDER BY kd.submitted_at DESC NULLS LAST, kd.id DESC
  LIMIT 1
), 'not_submitted');

CREATE OR REPLACE FUNCTION public.admin_get_client_details(_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_actor uuid := auth.uid();
  v_result jsonb;
BEGIN
  IF v_actor IS NULL OR NOT COALESCE(public.has_role(v_actor, 'admin'::public.app_role), false) THEN
    RAISE EXCEPTION 'Admin access is required to view client details' USING ERRCODE = '42501';
  END IF;

  IF _user_id IS NULL THEN
    RAISE EXCEPTION 'A client account is required' USING ERRCODE = '22023';
  END IF;

  SELECT jsonb_build_object(
    'profile', jsonb_build_object(
      'id', p.id,
      'full_name', p.full_name,
      'phone', p.phone,
      'is_premium', p.is_premium,
      'premium_since', p.premium_since,
      'premium_expires', p.premium_expires,
      'balance', p.balance,
      'referral_code', p.referral_code,
      'referred_by', p.referred_by,
      'created_at', p.created_at,
      'last_login', p.last_login,
      'ip_address', p.ip_address,
      'bloom_id', p.bloom_id,
      'account_status', p.account_status,
      'status_note', p.status_note,
      'status_changed_at', p.status_changed_at,
      'status_changed_by', p.status_changed_by,
      'kyc_status', p.kyc_status
    ),
    'contact', jsonb_build_object(
      'email', u.email,
      'phone', u.phone,
      'created_at', u.created_at,
      'last_sign_in_at', u.last_sign_in_at
    ),
    'wallets', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', wb.id,
        'asset_symbol', wb.asset_symbol,
        'available', wb.available,
        'locked', wb.locked,
        'updated_at', wb.updated_at
      ) ORDER BY wb.asset_symbol)
      FROM public.wallet_balances wb
      WHERE wb.user_id = p.id
    ), '[]'::jsonb),
    'transactions', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', tx.id,
        'type', tx.type::text,
        'amount', tx.amount,
        'description', tx.description,
        'created_at', tx.created_at
      ) ORDER BY tx.created_at DESC)
      FROM (
        SELECT t.id, t.type, t.amount, t.description, t.created_at
        FROM public.transactions t
        WHERE t.user_id = p.id
        ORDER BY t.created_at DESC
        LIMIT 20
      ) tx
    ), '[]'::jsonb),
    'deposits', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', d.id,
        'amount', d.amount,
        'currency', d.currency,
        'status', d.status::text,
        'created_at', d.created_at
      ) ORDER BY d.created_at DESC)
      FROM (
        SELECT d.id, d.amount, d.currency, d.status, d.created_at
        FROM public.deposits d
        WHERE d.user_id = p.id
        ORDER BY d.created_at DESC
        LIMIT 15
      ) d
    ), '[]'::jsonb),
    'withdrawals', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', w.id,
        'amount', w.amount,
        'wallet_address', w.wallet_address,
        'status', w.status::text,
        'created_at', w.created_at
      ) ORDER BY w.created_at DESC)
      FROM (
        SELECT w.id, w.amount, w.wallet_address, w.status, w.created_at
        FROM public.withdrawals w
        WHERE w.user_id = p.id
        ORDER BY w.created_at DESC
        LIMIT 15
      ) w
    ), '[]'::jsonb),
    'swaps', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', s.id,
        'from_asset', s.from_asset,
        'to_asset', s.to_asset,
        'from_amount', s.from_amount,
        'to_amount', s.to_amount,
        'created_at', s.created_at
      ) ORDER BY s.created_at DESC)
      FROM (
        SELECT s.id, s.from_asset, s.to_asset, s.from_amount, s.to_amount, s.created_at
        FROM public.swaps s
        WHERE s.user_id = p.id
        ORDER BY s.created_at DESC
        LIMIT 15
      ) s
    ), '[]'::jsonb),
    'transfers', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', tr.id,
        'direction', tr.direction,
        'counterparty_bloom_id', tr.counterparty_bloom_id,
        'amount', tr.amount,
        'status', tr.status,
        'created_at', tr.created_at
      ) ORDER BY tr.created_at DESC)
      FROM (
        SELECT
          it.id,
          CASE WHEN it.sender_id = p.id THEN 'sent' ELSE 'received' END AS direction,
          CASE WHEN it.sender_id = p.id THEN recipient.bloom_id ELSE sender.bloom_id END AS counterparty_bloom_id,
          it.amount,
          it.status,
          it.created_at
        FROM public.internal_transfers it
        LEFT JOIN public.profiles sender ON sender.id = it.sender_id
        LEFT JOIN public.profiles recipient ON recipient.id = it.recipient_id
        WHERE it.sender_id = p.id OR it.recipient_id = p.id
        ORDER BY it.created_at DESC
        LIMIT 15
      ) tr
    ), '[]'::jsonb),
    'kyc', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', k.id,
        'doc_type', k.doc_type,
        'status', k.status::text,
        'submitted_at', k.submitted_at,
        'reviewed_at', k.reviewed_at
      ) ORDER BY k.submitted_at DESC NULLS LAST)
      FROM (
        SELECT k.id, k.doc_type, k.status, k.submitted_at, k.reviewed_at
        FROM public.kyc_documents k
        WHERE k.user_id = p.id
        ORDER BY k.submitted_at DESC NULLS LAST
        LIMIT 15
      ) k
    ), '[]'::jsonb),
    'totals', jsonb_build_object(
      'deposits_approved', COALESCE((
        SELECT SUM(d.amount) FROM public.deposits d
        WHERE d.user_id = p.id AND d.status = 'approved'::public.transaction_status
      ), 0),
      'withdrawals_approved', COALESCE((
        SELECT SUM(w.amount) FROM public.withdrawals w
        WHERE w.user_id = p.id AND w.status = 'approved'::public.transaction_status
      ), 0),
      'referrals_count', (
        SELECT COUNT(*) FROM public.referrals r WHERE r.referrer_id = p.id
      ),
      'referral_earnings', COALESCE((
        SELECT SUM(r.commission) FROM public.referrals r WHERE r.referrer_id = p.id
      ), 0)
    )
  )
  INTO v_result
  FROM public.profiles p
  LEFT JOIN auth.users u ON u.id = p.id
  WHERE p.id = _user_id;

  IF v_result IS NULL THEN
    RAISE EXCEPTION 'Client account not found' USING ERRCODE = 'P0002';
  END IF;

  RETURN v_result;
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_get_client_details(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_get_client_details(uuid) TO authenticated, service_role;