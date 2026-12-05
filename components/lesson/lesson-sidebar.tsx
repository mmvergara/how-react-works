"use client"

import { BookOpenIcon, LibraryBigIcon } from "lucide-react"
import { useState } from "react"

import { CourseRail } from "@/components/shell/course-rail"
import { SidebarBrand } from "@/components/shell/sidebar-brand"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

type Tab = "course" | "lesson"

/** Inactive tabs sit back on surface-0 behind a rule; the active tab takes the panel's surface and a primary top edge. */
const TRIGGER =
  "h-full flex-1 justify-start gap-2 rounded-none border-0 border-b border-border! bg-surface-0 px-6 has-data-[icon=inline-start]:pl-6 font-mono text-[11px] font-medium tracking-[0.08em] uppercase text-muted-foreground hover:bg-surface-2/60 hover:text-heading data-active:bg-surface-1 data-active:text-heading [&_svg:not([class*='size-'])]:size-3.5 data-active:[&_svg]:text-primary group-data-horizontal/tabs:after:top-0 group-data-horizontal/tabs:after:bottom-auto after:bg-primary"

/** The Lesson screen's side column: the current Lesson's guide, or the whole Course. */
export function LessonSidebar({
  slug,
  title,
  children,
}: {
  slug: string
  title: string
  children: React.ReactNode
}) {
  const [tab, setTab] = useState<Tab>("lesson")

  return (
    <Tabs value={tab} onValueChange={(value: Tab) => setTab(value)} className="min-h-0 flex-1 gap-0">
      <SidebarBrand />
      <TabsList
        variant="line"
        className="grid w-full shrink-0 grid-cols-2 gap-0 p-0 group-data-horizontal/tabs:h-10"
      >
        <TabsTrigger value="course" className={`${TRIGGER} border-r!`}>
          <LibraryBigIcon data-icon="inline-start" />
          Course
        </TabsTrigger>
        <TabsTrigger value="lesson" title={title} className={TRIGGER}>
          <BookOpenIcon data-icon="inline-start" />
          Lesson
        </TabsTrigger>
      </TabsList>
      <TabsContent value="course" className="flex min-h-0 flex-col">
        <CourseRail currentSlug={slug} onNavigate={() => setTab("lesson")} />
      </TabsContent>
      <TabsContent value="lesson" className="flex min-h-0 flex-col">
        {children}
      </TabsContent>
    </Tabs>
  )
}
