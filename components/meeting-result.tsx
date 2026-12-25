"use client"

import { useState } from "react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { taskCountLabel, type SavedMeeting } from "@/lib/meetings"
import type { MeetingTask } from "@/lib/schema"

const TABS = [
  { id: "summary", label: "Резюме" },
  { id: "tasks", label: "Задачи" },
  { id: "transcript", label: "Транскрипт" },
] as const

type MeetingTab = (typeof TABS)[number]["id"]

function formatTask(task: MeetingTask) {
  return task.assignee ? `${task.assignee} — ${task.title}` : task.title
}

export function MeetingResult({ meeting }: { meeting: SavedMeeting }) {
  const [tab, setTab] = useState<MeetingTab>("summary")

  return (
    <div className="flex flex-col gap-5">
      <div
        role="tablist"
        aria-label="Разделы встречи"
        className="flex gap-1 border-b border-border"
      >
        {TABS.map((item) => {
          const selected = tab === item.id

          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selected}
              className={`-mb-px cursor-pointer border-b-2 px-3 py-2 text-sm transition-colors ${
                selected
                  ? "border-foreground font-medium text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
              onClick={() => setTab(item.id)}
            >
              {item.label}
              {item.id === "tasks" ? (
                <span className="ml-1.5 text-xs text-muted-foreground">
                  {` ${meeting.tasks.length}`}
                </span>
              ) : null}
            </button>
          )
        })}
      </div>

      {tab === "summary" ? (
        <Card className="bg-card shadow-none">
          <CardHeader className="gap-2">
            <p className="text-xs text-muted-foreground">Итог встречи</p>
            <CardTitle className="text-lg font-medium">Резюме</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[15px] leading-7 text-foreground">
              {meeting.summary}
            </p>
          </CardContent>
        </Card>
      ) : null}

      {tab === "tasks" ? (
        <Card className="bg-card shadow-none">
          <CardHeader className="gap-2">
            <p className="text-xs text-muted-foreground">
              {meeting.tasks.length > 0
                ? `${meeting.tasks.length} ${taskCountLabel(meeting.tasks.length)}`
                : "Поручений нет"}
            </p>
            <CardTitle className="text-lg font-medium">Задачи</CardTitle>
          </CardHeader>
          <CardContent>
            {meeting.tasks.length === 0 ? (
              <p className="text-[15px] leading-7 text-muted-foreground">
                На этой встрече задачи не обсуждали
              </p>
            ) : (
              <ol className="flex flex-col">
                {meeting.tasks.map((task, index) => (
                  <li key={`${task.title}-${index}`}>
                    {index > 0 ? <Separator className="my-3" /> : null}
                    <div className="flex gap-3">
                      <span className="mt-0.5 w-5 shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[15px] leading-6 text-foreground">
                          {formatTask(task)}
                        </p>
                        {task.deadline ? (
                          <p className="mt-1 text-sm text-muted-foreground">
                            Срок: {task.deadline}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      ) : null}

      {tab === "transcript" ? (
        <Card className="bg-card shadow-none">
          <CardHeader className="gap-2">
            <p className="text-xs text-muted-foreground">Исходный текст</p>
            <CardTitle className="text-lg font-medium">Транскрипт</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="max-h-[32rem] overflow-y-auto whitespace-pre-wrap font-sans text-[15px] leading-7 text-foreground">
              {meeting.transcript}
            </pre>
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}
