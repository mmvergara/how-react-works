import { act, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { READ_MS, usePlayback } from "./use-playback"

const MOTION_MS = 1000
const HOLD_MS = MOTION_MS + READ_MS

function setup(total = 3) {
  const onAdvance = vi.fn()
  const hook = renderHook(
    ({ step }) => usePlayback({ step, total, motionMs: () => MOTION_MS, onAdvance }),
    { initialProps: { step: 1 } }
  )
  return { ...hook, onAdvance }
}

describe("usePlayback", () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it("advances after the Step's motion plus reading time", () => {
    const { result, onAdvance } = setup()
    act(() => result.current.toggle())
    act(() => vi.advanceTimersByTime(HOLD_MS - 1))
    expect(onAdvance).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(1))
    expect(onAdvance).toHaveBeenCalledWith(2)
  })

  it("resumes a paused Step with only the time that was left", () => {
    const { result, onAdvance } = setup()
    act(() => result.current.toggle())
    act(() => vi.advanceTimersByTime(3000))
    act(() => result.current.toggle())
    expect(result.current.mode).toBe("paused")
    act(() => vi.advanceTimersByTime(60_000))
    expect(onAdvance).not.toHaveBeenCalled()
    act(() => result.current.toggle())
    act(() => vi.advanceTimersByTime(HOLD_MS - 3000))
    expect(onAdvance).toHaveBeenCalledWith(2)
  })

  it("stops on the last Step", () => {
    const { result, rerender, onAdvance } = setup(2)
    act(() => result.current.toggle())
    act(() => vi.advanceTimersByTime(HOLD_MS))
    rerender({ step: 2 })
    act(() => vi.advanceTimersByTime(HOLD_MS))
    expect(onAdvance).toHaveBeenCalledTimes(1)
    expect(result.current.mode).toBe("idle")
  })

  it("starts over when Play is pressed on the last Step", () => {
    const { result, rerender, onAdvance } = setup(2)
    rerender({ step: 2 })
    act(() => result.current.toggle())
    expect(onAdvance).toHaveBeenCalledWith(1)
  })

  it("lets a new Step animate after moving away from a paused one", () => {
    const { result, rerender } = setup()
    act(() => result.current.toggle())
    act(() => result.current.toggle())
    rerender({ step: 2 })
    expect(result.current.mode).toBe("idle")
  })
})
