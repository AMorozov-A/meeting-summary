import { apiError } from "@/lib/api-error"
import { summarizeMeeting } from "@/lib/llm"
import { mapLlmError } from "@/lib/llm-errors"
import { getMeetingTextError } from "@/lib/meeting-text"
import {
  beginClientRequest,
  consumeRateLimit,
  endClientRequest,
  getClientId,
} from "@/lib/rate-limit"
import { summarizeRequestSchema } from "@/lib/schema"

export const maxDuration = 60

export async function POST(request: Request) {
  let body: unknown

  try {
    body = await request.json()
  } catch {
    return apiError(
      400,
      "invalid_json",
      "Некорректный запрос. Обновите страницу и попробуйте снова",
    )
  }

  const parsedRequest = summarizeRequestSchema.safeParse(body)

  if (!parsedRequest.success) {
    const issue = parsedRequest.error.issues[0]
    const message = issue?.message ?? "Введите текст встречи"
    const code =
      issue?.code === "too_big" ? "text_too_long" : "invalid_request"

    return apiError(400, code, message)
  }

  const meetingTextError = getMeetingTextError(parsedRequest.data.text)

  if (meetingTextError) {
    return apiError(400, "invalid_meeting_text", meetingTextError)
  }

  const clientId = getClientId(request)

  if (!beginClientRequest(clientId)) {
    return apiError(
      409,
      "request_in_flight",
      "Дождитесь окончания текущей обработки. Новый запрос можно отправить после ответа",
    )
  }

  try {
    const rateLimit = consumeRateLimit(clientId)

    if (!rateLimit.ok) {
      return apiError(429, "rate_limited", rateLimit.message, {
        "Retry-After": String(rateLimit.retryAfterSec),
      })
    }

    const result = await summarizeMeeting(parsedRequest.data.text)

    if (!result.isMeeting) {
      return apiError(
        422,
        "not_a_meeting",
        "Это не похоже на расшифровку встречи. Вставьте текст разговора",
      )
    }

    return Response.json({
      summary: result.summary,
      tasks: result.tasks,
      participants: result.participants,
    })
  } catch (error) {
    console.error("summarize failed", error)
    const mapped = mapLlmError(error)
    return apiError(mapped.status, mapped.code, mapped.message)
  } finally {
    endClientRequest(clientId)
  }
}
