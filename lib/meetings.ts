import { z } from "zod"

import {
  getMeetingTextError,
  isRejectedMeetingSummary,
} from "@/lib/meeting-text"
import { meetingSummarySchema, type MeetingSummary } from "@/lib/schema"

export const MEETINGS_STORAGE_KEY = "posle-vstrechi.meetings.v1"

export const savedMeetingSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1),
  createdAt: z.string().min(1),
  transcript: z.string().trim().min(1),
  summary: z.string().trim().min(1),
  tasks: meetingSummarySchema.shape.tasks,
  participants: z.array(z.string().trim().min(1)).optional(),
  shareId: z.string().min(1).optional(),
})

export const savedMeetingsSchema = z.array(savedMeetingSchema)

export type SavedMeeting = z.infer<typeof savedMeetingSchema>

export function createMeetingTitle(summary: string, transcript: string) {
  const source = summary.trim() || transcript.trim()
  const firstSentence = source.split(/(?<=[.!?])\s+|\n/)[0]?.trim() ?? ""
  const title = firstSentence.replace(/[.!?]+$/, "").trim()

  if (!title) {
    return "Встреча без названия"
  }

  return title.length > 72 ? `${title.slice(0, 69).trim()}...` : title
}

export function createSavedMeeting(
  transcript: string,
  result: MeetingSummary,
): SavedMeeting {
  return {
    id: crypto.randomUUID(),
    title: createMeetingTitle(result.summary, transcript),
    createdAt: new Date().toISOString(),
    transcript,
    summary: result.summary,
    tasks: result.tasks,
    participants: result.participants,
  }
}

function uniqueNames(names: Array<string | null | undefined>) {
  const seen = new Set<string>()
  const unique: string[] = []

  for (const name of names) {
    const trimmed = name?.trim()

    if (!trimmed) {
      continue
    }

    const key = trimmed.toLocaleLowerCase("ru-RU")

    if (seen.has(key)) {
      continue
    }

    seen.add(key)
    unique.push(trimmed)
  }

  return unique
}

export function getMeetingParticipants(meeting: SavedMeeting) {
  if (meeting.participants) {
    return uniqueNames(meeting.participants)
  }

  return uniqueNames(meeting.tasks.map((task) => task.assignee))
}

export function participantCountLabel(count: number) {
  const mod10 = count % 10
  const mod100 = count % 100

  if (mod10 === 1 && mod100 !== 11) {
    return "участник"
  }

  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return "участника"
  }

  return "участников"
}

export function formatParticipantCount(count: number) {
  if (count === 0) {
    return "Участники не названы"
  }

  return `${count} ${participantCountLabel(count)}`
}

const EMPTY_MEETINGS: SavedMeeting[] = []
const meetingsListeners = new Set<() => void>()

let cachedRaw: string | null = null
let cachedMeetings: SavedMeeting[] = EMPTY_MEETINGS

function isUsableMeeting(meeting: SavedMeeting) {
  return (
    !getMeetingTextError(meeting.transcript) &&
    !isRejectedMeetingSummary(meeting.summary)
  )
}

function parseMeetings(raw: string | null): {
  meetings: SavedMeeting[]
  removedInvalid: boolean
} {
  if (!raw) {
    return { meetings: EMPTY_MEETINGS, removedInvalid: false }
  }

  try {
    const parsed = savedMeetingsSchema.safeParse(JSON.parse(raw) as unknown)

    if (!parsed.success) {
      return { meetings: EMPTY_MEETINGS, removedInvalid: false }
    }

    const meetings = parsed.data.filter(isUsableMeeting)

    return {
      meetings,
      removedInvalid: meetings.length !== parsed.data.length,
    }
  } catch {
    return { meetings: EMPTY_MEETINGS, removedInvalid: false }
  }
}

function emitMeetingsChange() {
  for (const listener of meetingsListeners) {
    listener()
  }
}

export function getMeetingsSnapshot(): SavedMeeting[] {
  const raw = window.localStorage.getItem(MEETINGS_STORAGE_KEY)

  if (raw === cachedRaw) {
    return cachedMeetings
  }

  const parsed = parseMeetings(raw)
  cachedMeetings = parsed.meetings

  if (parsed.removedInvalid) {
    const cleaned = JSON.stringify(parsed.meetings)
    window.localStorage.setItem(MEETINGS_STORAGE_KEY, cleaned)
    cachedRaw = cleaned
  } else {
    cachedRaw = raw
  }

  return cachedMeetings
}

export function getServerMeetingsSnapshot(): SavedMeeting[] {
  return EMPTY_MEETINGS
}

export function subscribeMeetings(listener: () => void) {
  meetingsListeners.add(listener)
  window.addEventListener("storage", listener)

  return () => {
    meetingsListeners.delete(listener)
    window.removeEventListener("storage", listener)
  }
}

export function saveMeetings(meetings: SavedMeeting[]) {
  const raw = JSON.stringify(meetings)
  window.localStorage.setItem(MEETINGS_STORAGE_KEY, raw)
  cachedRaw = raw
  cachedMeetings = meetings
  emitMeetingsChange()
}

export function formatMeetingDate(isoDate: string) {
  const date = new Date(isoDate)

  if (Number.isNaN(date.getTime())) {
    return ""
  }

  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date)
}

export function taskCountLabel(count: number) {
  const mod10 = count % 10
  const mod100 = count % 100

  if (mod10 === 1 && mod100 !== 11) {
    return "задача"
  }

  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return "задачи"
  }

  return "задач"
}
