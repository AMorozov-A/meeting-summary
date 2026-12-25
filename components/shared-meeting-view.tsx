"use client"

import Link from "next/link"
import { Download } from "lucide-react"

import { MeetingResult } from "@/components/meeting-result"
import { Button } from "@/components/ui/button"
import { downloadMeetingMarkdown } from "@/lib/markdown"
import {
  formatMeetingDate,
  formatParticipantCount,
  getMeetingParticipants,
} from "@/lib/meetings"
import { sharedMeetingToSaved, type SharedMeeting } from "@/lib/share"

export function SharedMeetingView({ meeting }: { meeting: SharedMeeting }) {
  const saved = sharedMeetingToSaved(meeting)

  return (
    <div className="flex min-h-full flex-1 flex-col bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex size-8 items-center justify-center rounded-md bg-primary text-xs font-medium text-primary-foreground"
            >
              Пв
            </span>
            <p className="text-sm font-medium text-foreground">После встречи</p>
          </div>
          <Link
            href="/"
            className="cursor-pointer text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Открыть приложение
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-medium tracking-tight text-foreground">
              {meeting.title}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {formatMeetingDate(meeting.createdAt)}
              {" · "}
              {formatParticipantCount(getMeetingParticipants(saved).length)}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            className="h-10 px-3"
            onClick={() => downloadMeetingMarkdown(saved)}
          >
            <Download data-icon="inline-start" />
            Скачать Markdown
          </Button>
        </div>
        <MeetingResult meeting={saved} />
      </main>
    </div>
  )
}
