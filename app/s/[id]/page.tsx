import { Suspense } from "react"
import { notFound } from "next/navigation"
import { connection } from "next/server"

import { SharedMeetingView } from "@/components/shared-meeting-view"
import { getSharedMeeting } from "@/lib/share-store"

async function SharedMeetingPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await connection()
  const { id } = await params
  const meeting = await getSharedMeeting(id)

  if (!meeting) {
    notFound()
  }

  return <SharedMeetingView meeting={meeting} />
}

export default function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  return (
    <Suspense
      fallback={
        <div className="px-6 py-16 text-sm text-muted-foreground">
          Открываем встречу
        </div>
      }
    >
      <SharedMeetingPage params={params} />
    </Suspense>
  )
}
