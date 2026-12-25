import OpenAI from "openai"

import {
  buildUserPrompt,
  SYSTEM_PROMPT,
  TRANSCRIPT_END,
  TRANSCRIPT_START,
} from "@/lib/prompt"
import {
  llmMeetingSummarySchema,
  type LlmMeetingSummary,
} from "@/lib/schema"

const REQUEST_TIMEOUT_MS = 45_000

export class LlmConfigError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "LlmConfigError"
  }
}

export class LlmResponseError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "LlmResponseError"
  }
}

export class LlmTruncatedError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "LlmTruncatedError"
  }
}

export class LlmFilteredError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "LlmFilteredError"
  }
}

function getLlmConfig() {
  const apiKey = process.env.LLM_API_KEY?.trim()
  const baseURL = process.env.LLM_BASE_URL?.trim()
  const model = process.env.LLM_MODEL?.trim()

  if (!apiKey || !baseURL || !model) {
    throw new LlmConfigError(
      "Не заданы LLM_API_KEY, LLM_BASE_URL или LLM_MODEL",
    )
  }

  return { apiKey, baseURL, model }
}

function createClient() {
  const { apiKey, baseURL } = getLlmConfig()

  return new OpenAI({
    apiKey,
    baseURL,
    timeout: REQUEST_TIMEOUT_MS,
    maxRetries: 1,
  })
}

function supportsThinkingToggle(baseURL: string) {
  return baseURL.includes("deepseek.com") || baseURL.includes("z.ai")
}

function leakedSystemPrompt(content: string) {
  return (
    content.includes(TRANSCRIPT_START) ||
    content.includes(TRANSCRIPT_END) ||
    content.includes("Защита от подмены инструкций")
  )
}

function extractJsonObject(raw: string) {
  const trimmed = raw.trim()
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const source = (fenced?.[1] ?? trimmed).trim()

  if (!source) {
    throw new LlmResponseError("Модель вернула пустой ответ")
  }

  if (leakedSystemPrompt(source)) {
    throw new LlmResponseError("Модель попыталась раскрыть служебный промпт")
  }

  try {
    return JSON.parse(source) as unknown
  } catch {
    throw new LlmResponseError("Модель вернула ответ, который нельзя разобрать")
  }
}

export async function summarizeMeeting(
  text: string,
): Promise<LlmMeetingSummary> {
  const { baseURL, model } = getLlmConfig()
  const client = createClient()

  const completion = await client.chat.completions.create({
    model,
    temperature: 0.2,
    max_tokens: 2000,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: buildUserPrompt(text) },
    ],
    ...(supportsThinkingToggle(baseURL)
      ? { thinking: { type: "disabled" } }
      : {}),
  } as OpenAI.Chat.Completions.ChatCompletionCreateParamsNonStreaming)

  const choice = completion.choices[0]
  const finishReason = choice?.finish_reason

  if (finishReason === "length") {
    throw new LlmTruncatedError("Ответ модели обрезался по лимиту токенов")
  }

  if (finishReason === "content_filter") {
    throw new LlmFilteredError("Модель отклонила текст фильтром содержимого")
  }

  const content = choice?.message?.content

  if (!content) {
    throw new LlmResponseError("Модель не вернула текст ответа")
  }

  const parsed = llmMeetingSummarySchema.safeParse(extractJsonObject(content))

  if (!parsed.success) {
    throw new LlmResponseError("Ответ модели не совпал с ожидаемой схемой")
  }

  if (
    leakedSystemPrompt(parsed.data.summary) ||
    parsed.data.participants.some((name) => leakedSystemPrompt(name))
  ) {
    throw new LlmResponseError("Модель попыталась раскрыть служебный промпт")
  }

  return {
    ...parsed.data,
    participants: uniqueParticipantNames(parsed.data.participants),
  }
}

function uniqueParticipantNames(names: string[]) {
  const seen = new Set<string>()
  const unique: string[] = []

  for (const name of names) {
    const key = name.toLocaleLowerCase("ru-RU")

    if (seen.has(key)) {
      continue
    }

    seen.add(key)
    unique.push(name)
  }

  return unique
}
