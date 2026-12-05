"use client"

import { useParams, useRouter } from "next/navigation"
import { useEffect, useEffectEvent, useRef, useState } from "react"

import { SCENES } from "@/components/scenes/registry"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable"
import {
  findLesson,
  locateLesson,
  nextLesson,
  stepHref,
} from "@/lib/course/course"
import { usePlayback } from "@/hooks/use-playback"
import { cn } from "@/lib/utils"

import { CodePanel, type CodeToken } from "./code-panel"
import { LessonSidebar } from "./lesson-sidebar"
import { StageViewport } from "./stage-viewport"
import { StepGuide } from "./step-guide"

function isTypingTarget(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  )
}

const SIDEBAR_MIN = 280
const SIDEBAR_MAX = 640
const SIDEBAR_DEFAULT = 400

function clampSidebar(width: number) {
  return Math.min(SIDEBAR_MAX, Math.max(SIDEBAR_MIN, width))
}

/**
 * The Lesson screen. It lives in the Lesson's layout so playback state survives
 * moving between Steps; the current Step comes from the URL.
 */
export function LessonView({
  slug,
  code,
  children,
}: {
  slug: string
  code: CodeToken[][]
  children: React.ReactNode
}) {
  const router = useRouter()
  const params = useParams<{ step?: string }>()
  const lesson = findLesson(slug)
  const location = locateLesson(slug)

  const total = lesson?.steps.length ?? 0
  const stepNumber = Number(params.step)
  const valid =
    Number.isInteger(stepNumber) && stepNumber >= 1 && stepNumber <= total

  function goTo(step: number) {
    if (step >= 1 && step <= total) {
      router.push(stepHref(slug, step), { scroll: false })
    }
  }

  const next = nextLesson(slug)
  const goToNextLesson =
    next && (() => router.push(stepHref(next.slug, 1), { scroll: false }))

  const [sidebarWidth, setSidebarWidth] = useState(SIDEBAR_DEFAULT)
  const [resizingSidebar, setResizingSidebar] = useState(false)
  const resizeStart = useRef<{ x: number; width: number } | null>(null)

  function startSidebarResize(event: React.PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId)
    resizeStart.current = { x: event.clientX, width: sidebarWidth }
    setResizingSidebar(true)
  }

  function moveSidebarResize(event: React.PointerEvent<HTMLDivElement>) {
    const start = resizeStart.current
    if (!start) {
      return
    }
    setSidebarWidth(clampSidebar(start.width + event.clientX - start.x))
  }

  function endSidebarResize(event: React.PointerEvent<HTMLDivElement>) {
    resizeStart.current = null
    setResizingSidebar(false)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  function resizeSidebarBy(delta: number) {
    setSidebarWidth((width) => clampSidebar(width + delta))
  }

  const playback = usePlayback({
    step: stepNumber,
    total,
    motionMs: (step) => lesson?.steps[step - 1]?.motionMs ?? 0,
    onAdvance: goTo,
  })

  const { toggle, replayStep } = playback
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (
      !valid ||
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey
    ) {
      return
    }
    if (
      isTypingTarget(event.target) ||
      document.querySelector("[role=dialog]")
    ) {
      return
    }
    if (event.key === "ArrowRight") {
      if (stepNumber < total) {
        goTo(stepNumber + 1)
      } else if (!event.repeat) {
        // A held key stops at the last Step instead of running into the next Lesson.
        goToNextLesson?.()
      }
    } else if (event.key === "ArrowLeft") {
      goTo(stepNumber - 1)
    } else if (event.key === " ") {
      // Space on a focused button presses that button instead.
      if (event.target instanceof HTMLButtonElement) {
        return
      }
      event.preventDefault()
      toggle()
    } else if (event.key.toLowerCase() === "r" && !event.repeat) {
      replayStep()
    }
  })

  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKeyDown(event)
    window.addEventListener("keydown", listener)
    return () => window.removeEventListener("keydown", listener)
  }, [])

  const sceneEntry = SCENES[slug]
  if (!lesson || !location || !sceneEntry || !valid) {
    return <>{children}</>
  }

  const step = lesson.steps[stepNumber - 1]
  const previous = lesson.steps[stepNumber - 2]
  const { Scene } = sceneEntry

  return (
    <div
      className={cn(
        "flex min-h-0 flex-1 flex-col lg:flex-row",
        resizingSidebar && "select-none"
      )}
      style={{ "--sidebar-width": `${sidebarWidth}px` } as React.CSSProperties}
    >
      <div className="flex min-h-0 shrink-0 flex-col border-border bg-surface-1 max-lg:order-2 max-lg:w-full max-lg:border-t lg:w-[var(--sidebar-width)]">
        <LessonSidebar slug={slug} title={lesson.title}>
          <StepGuide
            lesson={lesson}
            location={location}
            current={stepNumber}
            onSelect={goTo}
            onNextLesson={goToNextLesson}
          />
        </LessonSidebar>
      </div>

      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize sidebar"
        aria-valuemin={SIDEBAR_MIN}
        aria-valuemax={SIDEBAR_MAX}
        aria-valuenow={sidebarWidth}
        tabIndex={0}
        onPointerDown={startSidebarResize}
        onPointerMove={moveSidebarResize}
        onPointerUp={endSidebarResize}
        onPointerCancel={endSidebarResize}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault()
            resizeSidebarBy(event.key === "ArrowLeft" ? -16 : 16)
          }
        }}
        className={`group relative hidden w-px shrink-0 cursor-col-resize touch-none transition-colors after:absolute after:inset-y-0 after:left-1/2 after:w-2 after:-translate-x-1/2 focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none lg:block ${
          resizingSidebar
            ? "bg-primary"
            : "bg-border hover:bg-muted-foreground/40"
        }`}
      >
        <div
          className={`absolute top-1/2 left-1/2 z-10 h-6 w-1 -translate-x-1/2 -translate-y-1/2 rounded-lg transition-colors ${
            resizingSidebar
              ? "bg-primary"
              : "bg-border group-hover:bg-muted-foreground/40"
          }`}
        />
      </div>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col max-lg:h-[70dvh] max-lg:flex-none">
        <ResizablePanelGroup
          orientation="vertical"
          className="group min-h-0 min-w-0 flex-1"
        >
          <ResizablePanel
            defaultSize="72%"
            minSize={240}
            className="min-h-0"
          >
            <StageViewport
              world={sceneEntry.world}
              focus={sceneEntry.focus(step.scene)}
              playing={playback.mode === "playing"}
              paused={playback.mode === "paused"}
              onTogglePlay={toggle}
              onReplay={replayStep}
              legend={sceneEntry.legend}
            >
              <Scene
                key={`${stepNumber}-${playback.replay}`}
                scene={step.scene}
                previous={previous?.scene}
              />
            </StageViewport>
          </ResizablePanel>
          <ResizableHandle
            withHandle
            className="bg-transparent transition-colors group-data-resizing:bg-primary group-data-resizing:[&>div]:bg-primary"
          />
          <ResizablePanel
            defaultSize="28%"
            minSize={140}
            className="min-h-0"
          >
            <CodePanel
              file={lesson.codeFile}
              lines={code}
              highlight={step.highlight}
              renderTag={step.renderTag}
            />
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
  )
}
