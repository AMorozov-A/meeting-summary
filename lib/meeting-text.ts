import { MAX_MEETING_TEXT_LENGTH } from "@/lib/schema"

export const MIN_MEETING_WORD_COUNT = 4

const LETTER_PATTERN = /\p{L}/u

export function getMeetingTextError(text: string) {
  const trimmed = text.trim()

  if (!trimmed) {
    return "Введите текст встречи"
  }

  if (trimmed.length > MAX_MEETING_TEXT_LENGTH) {
    return "Текст слишком длинный. Сократите расшифровку и попробуйте снова"
  }

  const letters = trimmed.match(/\p{L}/gu) ?? []

  if (letters.length === 0) {
    return "В тексте нет слов. Вставьте расшифровку встречи"
  }

  const uniqueLetters = new Set(
    letters.map((letter) => letter.toLocaleLowerCase("ru-RU")),
  )

  if (uniqueLetters.size < 2) {
    return "Текст слишком короткий для расшифровки встречи"
  }

  const words = trimmed.split(/\s+/).filter((word) => LETTER_PATTERN.test(word))

  if (words.length < MIN_MEETING_WORD_COUNT) {
    return "Текст слишком короткий для расшифровки встречи"
  }

  return null
}

export function isRejectedMeetingSummary(summary: string) {
  return /не похож[аеи]? на расшифровку встречи/i.test(summary)
}
