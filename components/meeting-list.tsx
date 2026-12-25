"use client"

import {
  formatMeetingDate,
  formatParticipantCount,
  getMeetingParticipants,
  taskCountLabel,
  type SavedMeeting,
} from "@/lib/meetings"

export function MeetingList({
  meetings,
  onOpen,
}: {
  meetings: SavedMeeting[]
  onOpen: (id: string) => void
}) {
  if (meetings.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-card/70 px-6 py-8">
        <h2 className="text-xl font-medium text-foreground">Пока нет встреч</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Создайте первую встречу и вставьте расшифровку
        </p>
      </div>
    )
  }

  return (
    <ul className="grid gap-3">
      {meetings.map((meeting) => {
        const participantCount = getMeetingParticipants(meeting).length

        return (
          <li key={meeting.id}>
            <button
              type="button"
              onClick={() => onOpen(meeting.id)}
              className="flex w-full cursor-pointer flex-col gap-2 rounded-xl bg-card px-5 py-4 text-left ring-1 ring-foreground/10 transition-colors hover:bg-accent/60"
            >
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4">
                <h2 className="min-w-0 text-base font-medium text-foreground">
                  {meeting.title}
                </h2>
                <p className="shrink-0 pt-0.5 text-xs whitespace-nowrap text-muted-foreground">
                  {formatMeetingDate(meeting.createdAt)}
                </p>
              </div>
              <p className="line-clamp-2 text-sm leading-6 text-muted-foreground">
                {meeting.summary}
              </p>
              <p className="text-xs text-muted-foreground">
                {formatParticipantCount(participantCount)}
                {" · "}
                {meeting.tasks.length === 0
                  ? "Без задач"
                  : `${meeting.tasks.length} ${taskCountLabel(meeting.tasks.length)}`}
              </p>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
