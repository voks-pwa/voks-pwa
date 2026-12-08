-- Security hardening: revoke public/anon/authenticated EXECUTE on internal/admin SECURITY DEFINER RPCs,
-- tighten RLS on progression/grant/referral tables, and add atomic server-side RPCs.

DO $$
DECLARE
  fn_sig TEXT;
  internal_fns TEXT[] := ARRAY[
    'public.credit_wallet(uuid, integer, text, text, text, text)',
    'public.debit_wallet(uuid, integer, text, text, text, text)',
    'public.create_transaction(uuid, integer, text, text, text, text)',
    'public.commit_transaction(uuid)',
    'public.rollback_transaction(uuid, text)',
    'public.retry_transaction(uuid)',
    'public.fail_transaction(uuid, text)',
    'public.get_transactions_admin(integer, integer, text)',
    'public.create_payment(uuid, uuid, integer, text, text)',
    'public.update_payment_status(uuid, text, text)',
    'public.reserve_stock(integer, integer)',
    'public.deduct_stock(integer, integer)',
    'public.release_reservation(integer, integer)',
    'public.assign_voucher(integer, uuid)',
    'public.admin_update_economy_config(text, jsonb)',
    'public.admin_update_xp_rule(text, integer, integer, boolean)',
    'public.admin_update_multiplier(text, numeric, boolean)',
    'public.claim_mission_reward(uuid, text, integer)'
  ];
BEGIN
  FOREACH fn_sig IN ARRAY internal_fns LOOP
    BEGIN
      EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', fn_sig);
      EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', fn_sig);
    EXCEPTION WHEN undefined_function THEN
      NULL;
    END;
  END LOOP;
END $$;

-- Ensure reward_grants cannot be inserted/updated directly by clients
DROP POLICY IF EXISTS "Users can insert own reward grants" ON public.reward_grants;
DROP POLICY IF EXISTS "Users can update own reward grants" ON public.reward_grants;
DROP POLICY IF EXISTS "Authenticated users can insert reward_grants" ON public.reward_grants;

-- Ensure referrals has referred_id unique constraint for multi-referral support
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'referrals') THEN
    ALTER TABLE public.referrals ADD COLUMN IF NOT EXISTS referred_id UUID REFERENCES auth.users(id);
    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint WHERE conname = 'referrals_referred_id_key'
    ) THEN
      ALTER TABLE public.referrals ADD CONSTRAINT referrals_referred_id_key UNIQUE (referred_id);
    END IF;
  END IF;
END $$;

-- Atomic server-side referral attribution RPC (prevents self-referral and duplicate attribution)
CREATE OR REPLACE FUNCTION public.apply_referral_code(p_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_referrer_id UUID;
BEGIN
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Unauthorized');
  END IF;

  IF p_code IS NULL OR length(trim(p_code)) = 0 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Invalid referral code');
  END IF;

  SELECT id INTO v_referrer_id
  FROM public.profiles
  WHERE referral_code = trim(p_code)
  LIMIT 1;

  IF v_referrer_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Referral code not found');
  END IF;

  IF v_referrer_id = v_user_id THEN
    RETURN jsonb_build_object('success', false, 'error', 'Cannot refer yourself');
  END IF;

  UPDATE public.profiles
  SET referred_by = v_referrer_id
  WHERE id = v_user_id
    AND referred_by IS NULL;

  INSERT INTO public.referrals (referrer_id, referred_id, referral_code, status)
  VALUES (v_referrer_id, v_user_id, trim(p_code), 'completed')
  ON CONFLICT (referred_id) DO NOTHING;

  RETURN jsonb_build_object('success', true, 'referrer_id', v_referrer_id);
END;
$$;

REVOKE ALL ON FUNCTION public.apply_referral_code(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.apply_referral_code(TEXT) TO authenticated, service_role;
