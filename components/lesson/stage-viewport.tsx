"use client"

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react"
import {
  MaximizeIcon,
  MinusIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  RotateCcwIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"

type View = { x: number; y: number; k: number }
export type Box = { x: number; y: number; w: number; h: number }

/** Below this Stage width, the view frames the focused Zone instead of the whole world. */
const NARROW_PX = 640

const MIN_ZOOM = 0.3
const MAX_ZOOM = 2.5
const GRID = 28

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

export function StageViewport({
  world,
  focus,
  playing,
  paused,
  onTogglePlay,
  onReplay,
  legend,
  children,
}: {
  world: { width: number; height: number }
  /** The part of the world the current Step is about. */
  focus?: Box
  playing: boolean
  paused: boolean
  onTogglePlay: () => void
  onReplay: () => void
  legend?: React.ReactNode
  children: React.ReactNode
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [view, setView] = useState<View | null>(null)
  const [smooth, setSmooth] = useState(false)
  const userMoved = useRef(false)
  const drag = useRef<{ id: number; x: number; y: number; view: View } | null>(
    null
  )

  const fitView = useCallback((): View | null => {
    const el = containerRef.current
    if (!el) {
      return null
    }
    const { clientWidth: cw, clientHeight: ch } = el
    const narrow = cw < NARROW_PX && focus
    const box: Box = narrow
      ? focus
      : { x: 0, y: 0, w: world.width, h: world.height }
    const pad = narrow ? 32 : 0
    const k = clamp(
      Math.min((cw - 24) / (box.w + pad), (ch - 96) / (box.h + pad)),
      MIN_ZOOM,
      1.25
    )
    return {
      k,
      x: (cw - box.w * k) / 2 - box.x * k,
      y: Math.max(44, (ch - 52 - box.h * k) / 2 + 8) - box.y * k,
    }
    // Refit only when the framed area actually changes, not on every new object.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [world.height, world.width, focus?.x, focus?.y, focus?.w, focus?.h])

  const fit = useCallback(() => {
    userMoved.current = false
    setSmooth(true)
    setView(fitView())
  }, [fitView])

  // Follow the focused Zone from Step to Step unless the learner has moved the view.
  useEffect(() => {
    if (!userMoved.current) {
      const next = fitView()
      const id = window.requestAnimationFrame(() => {
        setSmooth(true)
        setView(next)
      })
      return () => window.cancelAnimationFrame(id)
    }
  }, [fitView])

  useLayoutEffect(() => {
    const el = containerRef.current
    if (!el) {
      return
    }
    const observer = new ResizeObserver(() => {
      if (!userMoved.current) {
        // The Stage is refit on every frame while a panel is dragged; smoothing
        // would let it trail the new size and scatter the scene mid-drag.
        setSmooth(false)
        setView(fitView())
      }
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [fitView])

  const zoomAt = useCallback((factor: number, px: number, py: number) => {
    userMoved.current = true
    setSmooth(false)
    setView((current) => {
      if (!current) {
        return current
      }
      const k = clamp(current.k * factor, MIN_ZOOM, MAX_ZOOM)
      const ratio = k / current.k
      return {
        k,
        x: px - (px - current.x) * ratio,
        y: py - (py - current.y) * ratio,
      }
    })
  }, [])

  useEffect(() => {
    const el = containerRef.current
    if (!el) {
      return
    }
    function onWheel(event: WheelEvent) {
      event.preventDefault()
      const rect = el!.getBoundingClientRect()
      zoomAt(
        Math.exp(-event.deltaY * 0.0015),
        event.clientX - rect.left,
        event.clientY - rect.top
      )
    }
    el.addEventListener("wheel", onWheel, { passive: false })
    return () => el.removeEventListener("wheel", onWheel)
  }, [zoomAt])

  function zoomCenter(factor: number) {
    const el = containerRef.current
    if (el) {
      zoomAt(factor, el.clientWidth / 2, el.clientHeight / 2)
    }
  }

  function onPointerDown(event: React.PointerEvent) {
    if (
      !view ||
      event.button !== 0 ||
      (event.target as HTMLElement).closest("[data-stage-ui]")
    ) {
      return
    }
    event.currentTarget.setPointerCapture(event.pointerId)
    setSmooth(false)
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      view,
    }
  }

  function onPointerMove(event: React.PointerEvent) {
    const start = drag.current
    if (!start || start.id !== event.pointerId) {
      return
    }
    userMoved.current = true
    setView({
      k: start.view.k,
      x: start.view.x + event.clientX - start.x,
      y: start.view.y + event.clientY - start.y,
    })
  }

  function onPointerUp(event: React.PointerEvent) {
    if (drag.current?.id === event.pointerId) {
      drag.current = null
    }
  }

  const gridSize = GRID * (view?.k ?? 1)

  return (
    <div
      ref={containerRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onDoubleClick={(event) => {
        if (!(event.target as HTMLElement).closest("[data-stage-ui]")) {
          fit()
        }
      }}
      className="stage-surface relative h-full min-h-0 cursor-grab touch-none overflow-hidden border-0 bg-surface-1 select-none active:cursor-grabbing"
      style={{
        backgroundImage:
          "linear-gradient(to right, var(--grid) 1px, transparent 1px), linear-gradient(to bottom, var(--grid) 1px, transparent 1px)",
        backgroundSize: `${gridSize}px ${gridSize}px`,
        backgroundPosition: `${view?.x ?? 0}px ${view?.y ?? 0}px`,
      }}
    >
      <div
        data-motion={paused || !view ? "paused" : "running"}
        className={cn(
          "absolute top-0 left-0 origin-top-left",
          smooth && "transition-transform duration-700 ease-out-soft",
          !view && "invisible"
        )}
        style={{
          width: world.width,
          height: world.height,
          transform: view
            ? `translate(${view.x}px, ${view.y}px) scale(${view.k})`
            : undefined,
        }}
      >
        {children}
      </div>

      {legend && (
        <div
          data-stage-ui
          className="absolute top-3 right-3 flex flex-wrap items-center gap-1.5"
        >
          {legend}
        </div>
      )}

      <p className="pointer-events-none absolute bottom-4 left-4 hidden font-mono text-[11px] text-muted-foreground/80 md:block">
        drag to pan · scroll to zoom · double-click to fit
      </p>

      <div
        data-stage-ui
        className="absolute right-3 bottom-3 flex items-center gap-0.5 rounded-none border border-border bg-surface-1 p-1 shadow-[0_6px_14px_-4px_rgb(0_0_0/0.22)]"
      >
        <ControlButton
          label={playing ? "Pause" : "Play"}
          onClick={onTogglePlay}
          active={playing}
        >
          {playing ? (
            <PauseIcon className="size-4" />
          ) : (
            <PlayIcon className="size-4" />
          )}
        </ControlButton>
        <ControlButton label="Replay step" onClick={onReplay}>
          <RotateCcwIcon className="size-4" />
        </ControlButton>
        <span className="mx-1 h-5 w-px bg-border" />
        <ControlButton label="Zoom out" onClick={() => zoomCenter(1 / 1.2)}>
          <MinusIcon className="size-4" />
        </ControlButton>
        <ControlButton label="Fit to view" onClick={fit}>
          <MaximizeIcon className="size-3.5" />
        </ControlButton>
        <ControlButton label="Zoom in" onClick={() => zoomCenter(1.2)}>
          <PlusIcon className="size-4" />
        </ControlButton>
      </div>
    </div>
  )
}

function ControlButton({
  label,
  onClick,
  active,
  children,
}: {
  label: string
  onClick: () => void
  active?: boolean
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        "grid size-8 place-items-center rounded-none transition-colors",
        active
          ? "bg-primary text-primary-foreground hover:bg-primary-hover"
          : "text-foreground hover:bg-surface-3"
      )}
    >
      {children}
    </button>
  )
}
