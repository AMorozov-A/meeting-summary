import { apiError } from "@/lib/api-error"
import { getSharedMeeting } from "@/lib/share-store"

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const meeting = await getSharedMeeting(id)

  if (!meeting) {
    return apiError(404, "share_not_found", "Такой публичной ссылки нет")
  }

  return Response.json(meeting)
}
