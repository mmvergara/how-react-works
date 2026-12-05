import { CourseShell } from "@/components/shell/course-shell"

export default function CourseLayout({ children }: LayoutProps<"/">) {
  return <CourseShell>{children}</CourseShell>
}
