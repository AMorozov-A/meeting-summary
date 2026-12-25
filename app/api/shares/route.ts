import { apiError } from "@/lib/api-error"
import { consumeRateLimit, getClientId } from "@/lib/rate-limit"
import { createShareRequestSchema } from "@/lib/share"
import { getSharedMeeting, saveSharedMeeting } from "@/lib/share-store"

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

  const parsed = createShareRequestSchema.safeParse(body)

  if (!parsed.success) {
    return apiError(
      400,
      "invalid_share",
      "Не удалось подготовить ссылку. Обновите страницу и попробуйте снова",
    )
  }

  const rateLimit = consumeRateLimit(getClientId(request))

  if (!rateLimit.ok) {
    return apiError(429, "rate_limited", rateLimit.message, {
      "Retry-After": String(rateLimit.retryAfterSec),
    })
  }

  const existingId =
    body &&
    typeof body === "object" &&
    "shareId" in body &&
    typeof body.shareId === "string"
      ? body.shareId
      : null

  if (existingId) {
    const existing = await getSharedMeeting(existingId)

    if (existing) {
      return Response.json({ shareId: existing.shareId })
    }
  }

  const shared = await saveSharedMeeting(parsed.data)
  return Response.json({ shareId: shared.shareId })
}
