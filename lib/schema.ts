import { z } from "zod"

export const MAX_MEETING_TEXT_LENGTH = 40_000

export const summarizeRequestSchema = z.object(
  {
    text: z
      .string({ error: "Введите текст встречи" })
      .trim()
      .min(1, "Введите текст встречи")
      .max(
        MAX_MEETING_TEXT_LENGTH,
        "Текст слишком длинный. Сократите расшифровку и попробуйте снова",
      ),
  },
  { error: "Некорректный запрос. Обновите страницу и попробуйте снова" },
)

const optionalMeetingField = z
  .union([z.string(), z.null()])
  .optional()
  .transform((value) => {
    if (typeof value !== "string") {
      return null
    }

    const trimmed = value.trim()
    return trimmed.length > 0 ? trimmed : null
  })

export const meetingTaskSchema = z.object({
  title: z.string().trim().min(1),
  assignee: optionalMeetingField,
  deadline: optionalMeetingField,
})

const participantNameSchema = z.string().trim().min(1)

export const meetingSummarySchema = z.object({
  summary: z.string().trim().min(1),
  tasks: z.array(meetingTaskSchema),
  participants: z.array(participantNameSchema),
})

export const llmMeetingSummarySchema = meetingSummarySchema.extend({
  isMeeting: z.boolean(),
})

export type MeetingTask = z.infer<typeof meetingTaskSchema>
export type MeetingSummary = z.infer<typeof meetingSummarySchema>
export type LlmMeetingSummary = z.infer<typeof llmMeetingSummarySchema>
