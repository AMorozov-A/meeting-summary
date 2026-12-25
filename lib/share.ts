import { z } from "zod"

import { savedMeetingSchema, type SavedMeeting } from "@/lib/meetings"

export const SHARE_ID_PATTERN = /^[A-Za-z0-9_-]{8,32}$/

export const sharedMeetingSchema = savedMeetingSchema.omit({ id: true }).extend({
  shareId: z.string().regex(SHARE_ID_PATTERN),
})

export const createShareRequestSchema = savedMeetingSchema.omit({
  id: true,
  shareId: true,
})

export type SharedMeeting = z.infer<typeof sharedMeetingSchema>

export function isShareId(value: string) {
  return SHARE_ID_PATTERN.test(value)
}

export function toSharePayload(meeting: SavedMeeting) {
  return {
    title: meeting.title,
    createdAt: meeting.createdAt,
    transcript: meeting.transcript,
    summary: meeting.summary,
    tasks: meeting.tasks,
    participants: meeting.participants,
  }
}

export function sharedMeetingToSaved(meeting: SharedMeeting): SavedMeeting {
  return {
    id: meeting.shareId,
    title: meeting.title,
    createdAt: meeting.createdAt,
    transcript: meeting.transcript,
    summary: meeting.summary,
    tasks: meeting.tasks,
    participants: meeting.participants,
  }
}
