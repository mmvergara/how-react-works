"use client"

import { useCallback, useEffect, useRef, useState } from "react"

export type PlaybackMode = "idle" | "playing" | "paused"

/** Reading time added after a Step's last animation before Play moves on. */
export const READ_MS = 4000

type Paused = { step: number; replay: number }

/**
 * Play: each Step animates, holds for reading, then advances, stopping at the
 * last Step. Pause freezes the current Step and remembers the time left.
 */
export function usePlayback({
  step,
  total,
  motionMs,
  onAdvance,
}: {
  step: number
  total: number
  /** When the given Step's last animation ends. */
  motionMs: (step: number) => number
  onAdvance: (step: number) => void
}) {
  const [mode, setMode] = useState<PlaybackMode>("idle")
  const [replay, setReplay] = useState(0)
  const [paused, setPaused] = useState<Paused | null>(null)
  const timer = useRef<{ startedAt: number; ms: number } | null>(null)
  /** Time left on the Step when it was paused, used once on resume. */
  const resumeMs = useRef<number | null>(null)

  // A pause belongs to one Step: moving or replaying lets the new Step animate.
  const pauseStale = mode === "paused" && (paused?.step !== step || paused?.replay !== replay)
  const effectiveMode: PlaybackMode = pauseStale ? "idle" : mode

  const advance = useRef(onAdvance)
  const motion = useRef(motionMs)
  useEffect(() => {
    advance.current = onAdvance
    motion.current = motionMs
  })

  useEffect(() => {
    if (effectiveMode !== "playing") {
      timer.current = null
      return
    }
    const ms = resumeMs.current ?? motion.current(step) + READ_MS
    resumeMs.current = null
    timer.current = { startedAt: Date.now(), ms }
    const id = window.setTimeout(() => {
      if (step < total) {
        advance.current(step + 1)
      } else {
        setMode("idle")
      }
    }, ms)
    return () => window.clearTimeout(id)
  }, [effectiveMode, step, total, replay])

  const toggle = useCallback(() => {
    if (effectiveMode === "playing") {
      const running = timer.current
      resumeMs.current = running ? Math.max(0, running.ms - (Date.now() - running.startedAt)) : null
      setPaused({ step, replay })
      setMode("paused")
      return
    }
    if (effectiveMode === "idle") {
      resumeMs.current = null
      setPaused(null)
      if (step >= total) {
        advance.current(1)
      }
    }
    setMode("playing")
  }, [effectiveMode, replay, step, total])

  const restart = useCallback(() => {
    resumeMs.current = null
    setPaused(null)
    setReplay((value) => value + 1)
  }, [])

  return { mode: effectiveMode, replay, toggle, replayStep: restart }
}
