import { useEffect } from 'react'

import { supabase } from '@/lib/supabase'
import {
  track,
} from '@/core/action-engine'

import {
  finishListeningSession,
  startListening,
  addListeningSecond,
} from '../services/missionRuntime'

export function useListenMission(
  userId?: string,
  isPlaying?: boolean
) {

  useEffect(() => {

    if (!userId) return

    if (isPlaying) {

      startListening(userId)

    }

  }, [userId, isPlaying])

  useEffect(() => {

    if (!userId) return

    if (!isPlaying) return

    let lastTickMs = Date.now()
    let pendingTrackSeconds = 0
    let pendingHeartbeatSeconds = 0

    const timer = window.setInterval(() => {
      const now = Date.now()
      const elapsedSec = Math.max(1, Math.round((now - lastTickMs) / 1000))
      lastTickMs = now

      for (let i = 0; i < elapsedSec; i++) {
        addListeningSecond(userId)
      }

      pendingTrackSeconds += elapsedSec
      if (pendingTrackSeconds >= 10) {
        track("LISTEN_TICK", userId, { seconds: pendingTrackSeconds }, 1)
        pendingTrackSeconds = 0
      }

      pendingHeartbeatSeconds += elapsedSec
      if (pendingHeartbeatSeconds >= 60) {
        const minutes = Math.min(5, Math.floor(pendingHeartbeatSeconds / 60))
        pendingHeartbeatSeconds = pendingHeartbeatSeconds % 60
        void supabase.functions.invoke("listen-heartbeat", {
          body: { minutes },
        })
      }
    }, 1000)

    return () => {
      clearInterval(timer)
      if (pendingTrackSeconds > 0) {
        track("LISTEN_TICK", userId, { seconds: pendingTrackSeconds }, 1)
      }
      finishListeningSession(userId)
    }

  }, [userId, isPlaying])

  useEffect(() => {

    if (!userId) return

    const handleStop = () => {
      finishListeningSession(userId)
    }

    window.addEventListener(
      'beforeunload',
      handleStop
    )

    return () => {

      window.removeEventListener(
        'beforeunload',
        handleStop
      )

    }

  }, [userId])

}
