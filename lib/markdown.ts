import {
  formatParticipantCount,
  getMeetingParticipants,
  type SavedMeeting,
} from "@/lib/meetings"
import type { MeetingTask } from "@/lib/schema"

function escapeInline(text: string) {
  return text.replaceAll("\\", "\\\\").replaceAll("`", "\\`")
}

function formatTaskLine(task: MeetingTask, index: number) {
  const title = escapeInline(task.title)
  const assignee = task.assignee ? `**${escapeInline(task.assignee)}** — ` : ""
  const deadline = task.deadline
    ? `\n   Срок: ${escapeInline(task.deadline)}`
    : ""

  return `${index + 1}. ${assignee}${title}${deadline}`
}

export function formatMeetingMarkdown(meeting: SavedMeeting) {
  const tasks =
    meeting.tasks.length === 0
      ? "На этой встрече задачи не обсуждали."
      : meeting.tasks.map(formatTaskLine).join("\n")

  return [
    `# ${escapeInline(meeting.title)}`,
    "",
    formatParticipantCount(getMeetingParticipants(meeting).length),
    "",
    "## Резюме",
    "",
    meeting.summary.trim(),
    "",
    "## Задачи",
    "",
    tasks,
    "",
    "## Транскрипт",
    "",
    meeting.transcript.trim(),
    "",
  ].join("\n")
}

export function meetingMarkdownFilename(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")

  return `itog-vstrechi-${year}-${month}-${day}.md`
}

export function downloadMeetingMarkdown(meeting: SavedMeeting) {
  const markdown = formatMeetingMarkdown(meeting)
  const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  const createdAt = new Date(meeting.createdAt)

  link.href = url
  link.download = meetingMarkdownFilename(
    Number.isNaN(createdAt.getTime()) ? new Date() : createdAt,
  )
  link.click()
  URL.revokeObjectURL(url)
}
