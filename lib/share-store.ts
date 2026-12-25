import { mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import { randomBytes } from "node:crypto"

import {
  isShareId,
  sharedMeetingSchema,
  type SharedMeeting,
} from "@/lib/share"

const SHARE_DIR = path.join(process.cwd(), ".data", "shares")

const memoryShares = new Map<string, SharedMeeting>()

function shareFilePath(shareId: string) {
  return path.join(SHARE_DIR, `${shareId}.json`)
}

export function createShareId() {
  return randomBytes(9).toString("base64url")
}

export async function saveSharedMeeting(
  meeting: Omit<SharedMeeting, "shareId">,
  shareId = createShareId(),
) {
  const shared = sharedMeetingSchema.parse({ ...meeting, shareId })
  memoryShares.set(shareId, shared)

  try {
    await mkdir(SHARE_DIR, { recursive: true })
    await writeFile(shareFilePath(shareId), JSON.stringify(shared), "utf8")
  } catch (error) {
    console.error("share file write failed", error)
  }

  return shared
}

export async function getSharedMeeting(shareId: string) {
  if (!isShareId(shareId)) {
    return null
  }

  const cached = memoryShares.get(shareId)

  if (cached) {
    return cached
  }

  try {
    const raw = await readFile(shareFilePath(shareId), "utf8")
    const parsed = sharedMeetingSchema.safeParse(JSON.parse(raw) as unknown)

    if (!parsed.success) {
      return null
    }

    memoryShares.set(shareId, parsed.data)
    return parsed.data
  } catch {
    return null
  }
}
