"use client"

import { useId, useRef, useState } from "react"
import {
  AlertCircle,
  ClipboardCheck,
  FileText,
  RotateCcw,
} from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { getMeetingTextError } from "@/lib/meeting-text"
import { createSavedMeeting, type SavedMeeting } from "@/lib/meetings"
import { SAMPLE_WITHOUT_TASKS, SAMPLE_WITH_TASKS } from "@/lib/samples"
import { meetingSummarySchema } from "@/lib/schema"

const GENERIC_ERROR =
  "Не удалось обработать текст встречи. Попробуйте ещё раз"
const NETWORK_ERROR =
  "Нет связи с сервером. Проверьте интернет и повторите запрос"

function readErrorMessage(payload: unknown) {
  if (
    payload &&
    typeof payload === "object" &&
    "error" in payload &&
    typeof payload.error === "string" &&
    payload.error.trim()
  ) {
    return payload.error
  }

  return GENERIC_ERROR
}

export function MeetingForm({
  onCreated,
  onBusyChange,
}: {
  onCreated: (meeting: SavedMeeting) => void
  onBusyChange?: (busy: boolean) => void
}) {
  const textareaId = useId()
  const inFlightRef = useRef(false)
  const [text, setText] = useState("")
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [requestError, setRequestError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  function setBusy(busy: boolean) {
    setIsLoading(busy)
    onBusyChange?.(busy)
  }

  async function submit() {
    if (inFlightRef.current) {
      return
    }

    const trimmed = text.trim()
    const meetingTextError = getMeetingTextError(trimmed)

    if (meetingTextError) {
      setFieldError(meetingTextError)
      setRequestError(null)
      return
    }

    inFlightRef.current = true
    setFieldError(null)
    setRequestError(null)
    setBusy(true)

    try {
      const response = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed }),
      })

      const payload: unknown = await response.json().catch(() => null)

      if (!response.ok) {
        setRequestError(readErrorMessage(payload))
        return
      }

      const parsed = meetingSummarySchema.safeParse(payload)

      if (!parsed.success) {
        setRequestError(
          "Сервер вернул ответ в неожиданном формате. Попробуйте ещё раз",
        )
        return
      }

      onCreated(createSavedMeeting(trimmed, parsed.data))
    } catch {
      setRequestError(NETWORK_ERROR)
    } finally {
      inFlightRef.current = false
      setBusy(false)
    }
  }

  function fillSample(sample: string) {
    if (inFlightRef.current) {
      return
    }

    setText(sample)
    setFieldError(null)
    setRequestError(null)
  }

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor={textareaId}>Текст встречи</Label>
        <Textarea
          id={textareaId}
          value={text}
          onChange={(event) => {
            setText(event.target.value)
            if (fieldError) {
              setFieldError(null)
            }
          }}
          onKeyDown={(event) => {
            if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
              event.preventDefault()
              void submit()
            }
          }}
          placeholder="Вставьте расшифровку разговора"
          aria-invalid={fieldError ? true : undefined}
          aria-describedby={fieldError ? `${textareaId}-error` : undefined}
          disabled={isLoading}
          className="field-sizing-fixed h-64 max-h-64 resize-none overflow-y-auto bg-card px-4 py-3 text-[15px] leading-7 md:h-96 md:max-h-96 md:text-[15px]"
        />
        {fieldError ? (
          <p
            id={`${textareaId}-error`}
            className="text-sm text-destructive"
            role="alert"
          >
            {fieldError}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-10 px-3"
            disabled={isLoading}
            onClick={() => fillSample(SAMPLE_WITH_TASKS)}
          >
            <FileText data-icon="inline-start" />
            Пример с задачами
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-10 px-3"
            disabled={isLoading}
            onClick={() => fillSample(SAMPLE_WITHOUT_TASKS)}
          >
            <FileText data-icon="inline-start" />
            Пример без задач
          </Button>
        </div>

        <Button
          type="button"
          className="h-10 w-full px-5 sm:w-auto"
          disabled={isLoading}
          onClick={() => void submit()}
        >
          {isLoading ? (
            <>
              <Spinner data-icon="inline-start" aria-label="Загрузка" />
              Собираем итоги
            </>
          ) : (
            <>
              <ClipboardCheck data-icon="inline-start" />
              Собрать итоги
            </>
          )}
        </Button>
      </div>

      {isLoading ? (
        <div className="rounded-xl border border-dashed border-border bg-card/60 px-5 py-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Spinner aria-label="Загрузка" />
            Читаем расшифровку и собираем договорённости
          </div>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
            Обычно это занимает несколько секунд. Текст встречи останется на
            месте, если запрос не удастся
          </p>
        </div>
      ) : null}

      {requestError ? (
        <Alert variant="destructive" className="px-3 py-3">
          <AlertCircle />
          <AlertTitle>Не получилось обработать встречу</AlertTitle>
          <AlertDescription className="flex flex-col gap-3">
            <span>{requestError}</span>
            <Button
              type="button"
              variant="outline"
              className="h-9 w-fit px-3"
              disabled={isLoading}
              onClick={() => void submit()}
            >
              <RotateCcw data-icon="inline-start" />
              Повторить
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}
    </div>
  )
}
