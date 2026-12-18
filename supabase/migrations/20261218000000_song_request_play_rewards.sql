-- Played song requests: track RadioDJ request id and award the "song request
-- played" mission once per request when RadioDJ marks it played=1.

ALTER TABLE public.song_requests
  ADD COLUMN IF NOT EXISTS song_id BIGINT,
  ADD COLUMN IF NOT EXISTS radiodj_request_id BIGINT,
  ADD COLUMN IF NOT EXISTS played_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_song_requests_radiodj
  ON public.song_requests (radiodj_request_id);

CREATE INDEX IF NOT EXISTS idx_song_requests_unplayed_radiodj
  ON public.song_requests (user_id)
  WHERE played_at IS NULL AND radiodj_request_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.mark_song_request_played(
  p_request_id UUID,
  p_mission_id BIGINT DEFAULT NULL,
  p_reward_vxp INTEGER DEFAULT 0,
  p_period TEXT DEFAULT 'daily'
) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_request RECORD;
  v_progress RECORD;
  v_today DATE := (now() AT TIME ZONE 'Asia/Jakarta')::DATE;
  v_grant_id BIGINT;
  v_reward INTEGER := GREATEST(COALESCE(p_reward_vxp, 0), 0);
  v_current_vxp INTEGER;
  v_period TEXT := COALESCE(NULLIF(p_period, ''), 'daily');
BEGIN
  SELECT * INTO v_request
  FROM public.song_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Request not found');
  END IF;

  IF v_request.played_at IS NOT NULL THEN
    RETURN jsonb_build_object('success', true, 'already_played', true, 'reward', 0);
  END IF;

  UPDATE public.song_requests
  SET status = 'played',
      played_at = now()
  WHERE id = p_request_id;

  IF p_mission_id IS NULL OR v_reward <= 0 THEN
    RETURN jsonb_build_object('success', true, 'played', true, 'reward', 0);
  END IF;

  -- One reward per song request, even if two callers race.
  SELECT id INTO v_grant_id
  FROM public.reward_grants
  WHERE user_id = v_request.user_id
    AND source = 'mission'
    AND reference_id = 'song_request_' || p_request_id::TEXT;

  IF v_grant_id IS NOT NULL THEN
    RETURN jsonb_build_object('success', true, 'played', true, 'reward', 0, 'already_claimed', true);
  END IF;

  SELECT * INTO v_progress
  FROM public.missions_progress
  WHERE user_id = v_request.user_id AND mission_id = p_mission_id
  FOR UPDATE;

  IF FOUND AND v_progress.claimed THEN
    -- Daily missions allow one claim per WIB day; other periods one claim total.
    IF v_period <> 'daily'
       OR (v_progress.claimed_at AT TIME ZONE 'Asia/Jakarta')::DATE = v_today THEN
      RETURN jsonb_build_object('success', true, 'played', true, 'reward', 0, 'already_claimed', true);
    END IF;
  END IF;

  INSERT INTO public.reward_grants (user_id, source, reference_id, amount, reason)
  VALUES (
    v_request.user_id,
    'mission',
    'song_request_' || p_request_id::TEXT,
    v_reward,
    'Mission: ' || p_mission_id::TEXT || ' (song request played)'
  )
  ON CONFLICT (user_id, source, reference_id) DO NOTHING;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', true, 'played', true, 'reward', 0, 'already_claimed', true);
  END IF;

  IF v_progress.id IS NOT NULL THEN
    UPDATE public.missions_progress
    SET progress = 1,
        completed = true,
        claimed = true,
        mission_state = 'CLAIMED',
        period = v_period,
        completed_at = now(),
        claimed_at = now(),
        updated_at = now()
    WHERE id = v_progress.id;
  ELSE
    INSERT INTO public.missions_progress (
      user_id, mission_id, progress, completed, claimed, period,
      completed_at, claimed_at, mission_state
    ) VALUES (
      v_request.user_id, p_mission_id, 1, true, true, v_period,
      now(), now(), 'CLAIMED'
    );
  END IF;

  UPDATE public.profiles
  SET current_vxp = COALESCE(current_vxp, 0) + v_reward,
      lifetime_vxp = COALESCE(lifetime_vxp, 0) + v_reward
  WHERE id = v_request.user_id
  RETURNING current_vxp INTO v_current_vxp;

  INSERT INTO public.wallet_ledger (
    user_id, amount, transaction_type, reference_type, reference_id, description
  ) VALUES (
    v_request.user_id,
    v_reward,
    'MISSION_REWARD',
    'mission',
    'mission_' || p_mission_id::TEXT || '_' || to_char(v_today, 'YYYY-MM-DD'),
    'Mission: ' || p_mission_id::TEXT || ' (song request played)'
  );

  INSERT INTO public.mission_completions (user_id, mission_id, reward_vxp)
  VALUES (v_request.user_id, p_mission_id, v_reward);

  RETURN jsonb_build_object(
    'success', true,
    'played', true,
    'reward', v_reward,
    'current_vxp', v_current_vxp
  );
END;
$$;

REVOKE ALL ON FUNCTION public.mark_song_request_played(uuid, bigint, integer, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.mark_song_request_played(uuid, bigint, integer, text) TO service_role;
