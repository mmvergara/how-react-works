export type StepKind = "concept" | "under-the-hood" | "gotcha"

export type Change = {
  sign: "+" | "~" | "-" | "="
  text: string
}

export type Step<Scene = unknown> = {
  title: string
  /** Short label for the step rail. */
  label: string
  kind: StepKind
  /** Paragraphs. `code` and **emphasis** are rendered inline. */
  body: string[]
  goodToKnow?: string
  changes?: Change[]
  /** 1-based line numbers in the Lesson's code to highlight. */
  highlight: number[]
  /** Which render pass the code panel is showing, e.g. "render #2". */
  renderTag?: string
  /** When the Step's last animation ends, in ms from the Step starting. */
  motionMs: number
  scene: Scene
}

/** A primary document the Lesson's facts are checked against. */
export type Source = {
  title: string
  /** Absolute `https` URL on react.dev or React's GitHub repository. */
  url: string
}

export type Lesson<Scene = unknown> = {
  slug: string
  title: string
  subtitle: string
  minutes: number
  codeFile: string
  code: string
  steps: Step<Scene>[]
  sources: [Source, ...Source[]]
}

export type LessonEntry = {
  slug: string
  title: string
  summary: string
  /** Absent for Locked Lessons. */
  lesson?: Lesson
}

export type Module = {
  number: number
  title: string
  lessons: LessonEntry[]
}
