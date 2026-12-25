"use client"

import { useState, useSyncExternalStore } from "react"
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Download,
  Link2,
  List,
  Plus,
  Trash2,
} from "lucide-react"

import { DeleteMeetingDialog } from "@/components/delete-meeting-dialog"
import { MeetingForm } from "@/components/meeting-form"
import { MeetingList } from "@/components/meeting-list"
import { MeetingResult } from "@/components/meeting-result"
import { Button } from "@/components/ui/button"
import { downloadMeetingMarkdown } from "@/lib/markdown"
import { toSharePayload } from "@/lib/share"
import {
  formatMeetingDate,
  formatParticipantCount,
  getMeetingParticipants,
  getMeetingsSnapshot,
  getServerMeetingsSnapshot,
  saveMeetings,
  subscribeMeetings,
  type SavedMeeting,
} from "@/lib/meetings"

type View = "list" | "compose" | "detail"

export function MeetingApp() {
  const meetings = useSyncExternalStore(
    subscribeMeetings,
    getMeetingsSnapshot,
    getServerMeetingsSnapshot,
  )
  const [view, setView] = useState<View>("list")
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [meetingsOpen, setMeetingsOpen] = useState(true)
  const [busy, setBusy] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [shareState, setShareState] = useState<"idle" | "working" | "copied">(
    "idle",
  )
  const [shareError, setShareError] = useState<string | null>(null)
  const [shareUrl, setShareUrl] = useState<string | null>(null)

  const selected = meetings.find((meeting) => meeting.id === selectedId) ?? null

  function persist(updater: (current: SavedMeeting[]) => SavedMeeting[]) {
    saveMeetings(updater(getMeetingsSnapshot()))
  }

  function openList() {
    if (busy) {
      return
    }

    setView("list")
    setSelectedId(null)
    setMeetingsOpen(true)
    setShareState("idle")
    setShareError(null)
    setShareUrl(null)
  }

  function toggleMeetings() {
    if (busy) {
      return
    }

    setMeetingsOpen((open) => !open)
  }

  function openCompose() {
    if (busy) {
      return
    }

    setView("compose")
    setSelectedId(null)
    setShareState("idle")
    setShareError(null)
    setShareUrl(null)
  }

  function openMeeting(id: string) {
    if (busy) {
      return
    }

    setSelectedId(id)
    setView("detail")
    setMeetingsOpen(true)
    setShareState("idle")
    setShareError(null)
    setShareUrl(null)
  }

  function handleCreated(meeting: SavedMeeting) {
    persist((current) => [meeting, ...current])
    setSelectedId(meeting.id)
    setView("detail")
    setMeetingsOpen(true)
  }

  function requestDelete() {
    if (!selected || busy) {
      return
    }

    setDeleteOpen(true)
  }

  async function shareSelected() {
    if (!selected || busy || shareState === "working") {
      return
    }

    setShareState("working")
    setShareError(null)
    setShareUrl(null)

    try {
      const response = await fetch("/api/shares", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...toSharePayload(selected),
          shareId: selected.shareId,
        }),
      })

      const payload: unknown = await response.json().catch(() => null)

      if (
        !response.ok ||
        !payload ||
        typeof payload !== "object" ||
        !("shareId" in payload) ||
        typeof payload.shareId !== "string"
      ) {
        const message =
          payload &&
          typeof payload === "object" &&
          "error" in payload &&
          typeof payload.error === "string"
            ? payload.error
            : "Не удалось создать ссылку. Попробуйте ещё раз"
        setShareError(message)
        setShareState("idle")
        return
      }

      const shareId = payload.shareId
      persist((current) =>
        current.map((meeting) =>
          meeting.id === selected.id ? { ...meeting, shareId } : meeting,
        ),
      )

      const url = `${window.location.origin}/s/${shareId}`
      setShareUrl(url)

      try {
        await navigator.clipboard.writeText(url)
        setShareState("copied")
        window.setTimeout(() => setShareState("idle"), 2000)
      } catch {
        setShareState("idle")
      }
    } catch {
      setShareError("Не удалось создать ссылку. Попробуйте ещё раз")
      setShareState("idle")
    }
  }

  function confirmDelete() {
    if (!selected || busy) {
      return
    }

    persist((current) =>
      current.filter((meeting) => meeting.id !== selected.id),
    )
    setDeleteOpen(false)
    setShareState("idle")
    setShareError(null)
    setShareUrl(null)
    setSelectedId(null)
    setView("list")
  }

  return (
    <div className="flex min-h-full flex-1 flex-col bg-background md:flex-row">
      <aside className="flex flex-col border-b border-border bg-card md:sticky md:top-0 md:h-screen md:w-64 md:overflow-hidden md:border-r md:border-b-0">
        <div className="flex items-center gap-3 px-4 py-4 md:px-5">
          <span
            aria-hidden="true"
            className="flex size-8 items-center justify-center rounded-md bg-primary text-xs font-medium text-primary-foreground"
          >
            Пв
          </span>
          <p className="text-sm font-medium text-foreground">После встречи</p>
        </div>

        <nav
          aria-label="Разделы"
          className="flex min-h-0 flex-1 flex-col gap-1 px-3 pb-3 md:overflow-hidden md:pb-4"
        >
          <div className="flex min-h-0 flex-col">
            <div
              className={`flex h-9 items-center rounded-lg ${
                view === "list" || view === "detail"
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <button
                type="button"
                className="flex h-9 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg px-3 text-left text-sm font-medium transition-colors hover:text-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50"
                disabled={busy}
                onClick={openList}
              >
                <List className="size-4 shrink-0" />
                <span className="truncate">Встречи</span>
              </button>
              <button
                type="button"
                className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors hover:text-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50"
                aria-expanded={meetingsOpen}
                aria-controls="sidebar-meetings"
                aria-label={
                  meetingsOpen
                    ? "Свернуть список встреч"
                    : "Развернуть список встреч"
                }
                disabled={busy}
                onClick={toggleMeetings}
              >
                <ChevronRight
                  className={`size-4 transition-transform ${
                    meetingsOpen ? "rotate-90" : ""
                  }`}
                />
              </button>
            </div>

            {meetingsOpen ? (
              <ul
                id="sidebar-meetings"
                className="mt-1 flex max-h-56 flex-col gap-0.5 overflow-y-auto py-0.5 pl-3 md:max-h-[calc(100vh-14rem)]"
              >
                {meetings.length === 0 ? (
                  <li className="px-3 py-2 text-xs text-muted-foreground">
                    Пока нет встреч
                  </li>
                ) : (
                  meetings.map((meeting) => {
                    const selectedMeeting =
                      view === "detail" && meeting.id === selectedId

                    return (
                      <li key={meeting.id}>
                        <button
                          type="button"
                          className={`flex h-8 w-full cursor-pointer items-center rounded-md px-3 text-left text-sm transition-colors disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 ${
                            selectedMeeting
                              ? "bg-muted text-foreground"
                              : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                          }`}
                          aria-current={selectedMeeting ? "page" : undefined}
                          disabled={busy}
                          onClick={() => openMeeting(meeting.id)}
                        >
                          <span className="truncate">{meeting.title}</span>
                        </button>
                      </li>
                    )
                  })
                )}
              </ul>
            ) : null}
          </div>

          <Button
            type="button"
            variant="ghost"
            className={`h-9 justify-start px-3 ${
              view === "compose"
                ? "bg-muted text-foreground"
                : "text-muted-foreground"
            }`}
            disabled={busy}
            onClick={openCompose}
          >
            <Plus data-icon="inline-start" />
            Новая встреча
          </Button>
        </nav>

        <p className="mt-auto hidden px-5 py-4 text-xs text-muted-foreground md:block">
          {meetings.length === 0
            ? "Список пуст"
            : `${meetings.length} на этом устройстве`}
        </p>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col">
        {view === "list" ? (
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-8">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-4">
                <h1 className="text-2xl font-medium tracking-tight text-foreground">
                  Встречи
                </h1>
                <Button
                  type="button"
                  className="h-10 shrink-0 px-4"
                  onClick={openCompose}
                >
                  <Plus data-icon="inline-start" />
                  Новая встреча
                </Button>
              </div>
              <p className="text-sm leading-6 text-muted-foreground">
                Откройте встречу, чтобы посмотреть итоги
              </p>
            </div>
            <MeetingList meetings={meetings} onOpen={openMeeting} />
          </div>
        ) : view === "compose" ? (
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-8">
            <div>
              <h1 className="text-2xl font-medium tracking-tight text-foreground">
                Новая встреча
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
                Вставьте расшифровку целиком, как она осталась после встречи
              </p>
            </div>
            <MeetingForm onCreated={handleCreated} onBusyChange={setBusy} />
          </div>
        ) : selected ? (
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-8">
            <div className="flex flex-col gap-4">
              <button
                type="button"
                className="inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-md px-2 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                onClick={openList}
              >
                <ArrowLeft className="size-4" />
                Назад к списку
              </button>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <h1 className="text-2xl font-medium tracking-tight text-foreground">
                    {selected.title}
                  </h1>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {formatMeetingDate(selected.createdAt)}
                    {" · "}
                    {formatParticipantCount(
                      getMeetingParticipants(selected).length,
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 px-3"
                    disabled={shareState === "working"}
                    onClick={() => void shareSelected()}
                  >
                    {shareState === "copied" ? (
                      <Check data-icon="inline-start" />
                    ) : (
                      <Link2 data-icon="inline-start" />
                    )}
                    {shareState === "copied"
                      ? "Ссылка скопирована"
                      : shareState === "working"
                        ? "Создаём ссылку"
                        : "Скопировать ссылку"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 px-3"
                    onClick={() => downloadMeetingMarkdown(selected)}
                  >
                    <Download data-icon="inline-start" />
                    Скачать Markdown
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    className="h-10 px-3"
                    onClick={requestDelete}
                  >
                    <Trash2 data-icon="inline-start" />
                    Удалить
                  </Button>
                </div>
              </div>
            </div>
            {shareError ? (
              <p className="text-sm text-destructive" role="alert">
                {shareError}
              </p>
            ) : null}
            {shareUrl ? (
              <p className="text-sm leading-6 text-muted-foreground">
                Публичная ссылка:{" "}
                <a
                  href={shareUrl}
                  className="break-all text-foreground underline-offset-4 hover:underline"
                >
                  {shareUrl}
                </a>
              </p>
            ) : null}
            <MeetingResult key={selected.id} meeting={selected} />
            <DeleteMeetingDialog
              open={deleteOpen}
              meetingTitle={selected.title}
              onOpenChange={setDeleteOpen}
              onConfirm={confirmDelete}
            />
          </div>
        ) : (
          <div className="px-6 py-8">
            <p className="text-sm text-muted-foreground">
              Этой встречи уже нет в списке
            </p>
            <Button
              type="button"
              className="mt-4 h-10 px-4"
              onClick={openList}
            >
              <List data-icon="inline-start" />
              К списку
            </Button>
          </div>
        )}
      </main>
    </div>
  )
}
