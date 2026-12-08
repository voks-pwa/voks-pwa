-- Atomic server-side reward redemption with FOR UPDATE locks and Listen Live heartbeat crediting.

ALTER TABLE public.reward_redeems
  ADD COLUMN IF NOT EXISTS notes TEXT,
  ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;

CREATE OR REPLACE FUNCTION public.redeem_reward_v2(
  p_reward_id BIGINT,
  p_txn_key TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_reward RECORD;
  v_profile RECORD;
  v_user_redeems INTEGER := 0;
  v_status TEXT;
  v_redeem_id UUID;
BEGIN
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Unauthorized');
  END IF;

  IF p_txn_key IS NULL OR length(trim(p_txn_key)) = 0 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Transaction key required');
  END IF;

  SELECT * INTO v_reward
  FROM public.rewards
  WHERE id = p_reward_id
  FOR UPDATE;

  IF NOT FOUND OR NOT COALESCE(v_reward.reward_active, true) THEN
    RETURN jsonb_build_object('success', false, 'error', 'Reward unavailable');
  END IF;

  IF v_reward.expired_at IS NOT NULL AND v_reward.expired_at < NOW() THEN
    RETURN jsonb_build_object('success', false, 'error', 'Reward expired');
  END IF;

  IF COALESCE(v_reward.inventory_mode, 'limited') <> 'unlimited' AND COALESCE(v_reward.stock, 0) <= 0 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Reward sold out');
  END IF;

  IF COALESCE(v_reward.max_per_user, 0) > 0 THEN
    SELECT COUNT(*) INTO v_user_redeems
    FROM public.reward_redeems
    WHERE user_id = v_user_id
      AND reward_id = p_reward_id
      AND UPPER(COALESCE(status, '')) NOT IN ('CANCELLED', 'REJECTED');

    IF v_user_redeems >= v_reward.max_per_user THEN
      RETURN jsonb_build_object('success', false, 'error', 'Maximum redemption limit reached');
    END IF;
  END IF;

  SELECT id, current_vxp INTO v_profile
  FROM public.profiles
  WHERE id = v_user_id
  FOR UPDATE;

  IF NOT FOUND OR COALESCE(v_profile.current_vxp, 0) < COALESCE(v_reward.cost, 0) THEN
    RETURN jsonb_build_object('success', false, 'error', 'Insufficient VXP');
  END IF;

  IF COALESCE(v_reward.inventory_mode, 'limited') <> 'unlimited' THEN
    UPDATE public.rewards
    SET stock = GREATEST(0, COALESCE(stock, 0) - 1)
    WHERE id = p_reward_id;
  END IF;

  UPDATE public.profiles
  SET current_vxp = current_vxp - COALESCE(v_reward.cost, 0)
  WHERE id = v_user_id;

  INSERT INTO public.wallet_ledger (
    user_id,
    amount,
    transaction_type,
    reference_type,
    reference_id,
    description
  ) VALUES (
    v_user_id,
    -COALESCE(v_reward.cost, 0),
    'REDEEM',
    'reward',
    p_txn_key,
    'Redeem Reward: ' || COALESCE(v_reward.name, 'Reward')
  );

  v_status := CASE WHEN COALESCE(v_reward.approval_required, false) THEN 'PENDING' ELSE 'APPROVED' END;

  INSERT INTO public.reward_redeems (
    user_id,
    reward_id,
    reward_title,
    required_vxp,
    approval_required,
    status
  ) VALUES (
    v_user_id,
    p_reward_id,
    COALESCE(v_reward.name, 'Reward'),
    COALESCE(v_reward.cost, 0),
    COALESCE(v_reward.approval_required, false),
    v_status
  )
  RETURNING id INTO v_redeem_id;

  RETURN jsonb_build_object(
    'success', true,
    'redeem_id', v_redeem_id,
    'status', v_status,
    'cost', COALESCE(v_reward.cost, 0)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.redeem_reward_v2(BIGINT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.redeem_reward_v2(BIGINT, TEXT) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.credit_listening_heartbeat(p_minutes INTEGER DEFAULT 1)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_today DATE := (NOW() AT TIME ZONE 'Asia/Jakarta')::date;
  v_rate INTEGER := 1;
  v_daily_cap INTEGER := 120;
  v_earned_today INTEGER := 0;
  v_grant INTEGER := 0;
  v_req_minutes INTEGER := LEAST(GREATEST(COALESCE(p_minutes, 1), 1), 5);
BEGIN
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Unauthorized');
  END IF;

  SELECT COALESCE(xp_amount, 1) INTO v_rate
  FROM public.xp_rules
  WHERE action_key = 'LISTENING_MINUTE' AND COALESCE(active, true) = true
  LIMIT 1;

  SELECT COALESCE(SUM(amount), 0) INTO v_earned_today
  FROM public.wallet_ledger
  WHERE user_id = v_user_id
    AND transaction_type = 'LISTENING_MINUTE'
    AND (created_at AT TIME ZONE 'Asia/Jakarta')::date = v_today;

  v_grant := LEAST(v_req_minutes * v_rate, GREATEST(0, v_daily_cap - v_earned_today));

  IF v_grant <= 0 THEN
    RETURN jsonb_build_object('success', true, 'credited', 0, 'daily_earned', v_earned_today, 'daily_cap', v_daily_cap);
  END IF;

  UPDATE public.profiles
  SET current_vxp = COALESCE(current_vxp, 0) + v_grant,
      lifetime_vxp = COALESCE(lifetime_vxp, 0) + v_grant
  WHERE id = v_user_id;

  INSERT INTO public.wallet_ledger (
    user_id,
    amount,
    transaction_type,
    reference_type,
    reference_id,
    description
  ) VALUES (
    v_user_id,
    v_grant,
    'LISTENING_MINUTE',
    'listen_heartbeat',
    'listen_' || v_today::text || '_' || extract(epoch from now())::bigint::text,
    'Listen Live (' || v_req_minutes || ' min)'
  );

  RETURN jsonb_build_object(
    'success', true,
    'credited', v_grant,
    'daily_earned', v_earned_today + v_grant,
    'daily_cap', v_daily_cap
  );
END;
$$;

REVOKE ALL ON FUNCTION public.credit_listening_heartbeat(INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.credit_listening_heartbeat(INTEGER) TO authenticated, service_role;
