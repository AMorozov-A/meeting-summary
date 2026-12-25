import {
  APIConnectionError,
  APIConnectionTimeoutError,
  APIError,
  APIUserAbortError,
  AuthenticationError,
  BadRequestError,
  InternalServerError,
  NotFoundError,
  PermissionDeniedError,
  RateLimitError,
} from "openai"

import {
  LlmConfigError,
  LlmFilteredError,
  LlmResponseError,
  LlmTruncatedError,
} from "@/lib/llm"

export type MappedLlmError = {
  status: number
  code: string
  message: string
}

function errorText(error: APIError) {
  return `${error.code ?? ""} ${error.type ?? ""} ${error.message}`.toLowerCase()
}

function isInsufficientBalance(error: APIError) {
  if (error.status === 402) {
    return true
  }

  const text = errorText(error)
  return (
    text.includes("insufficient") ||
    text.includes("balance") ||
    text.includes("payment required") ||
    text.includes("quota")
  )
}

export function mapLlmError(error: unknown): MappedLlmError {
  if (error instanceof LlmConfigError) {
    return {
      status: 503,
      code: "llm_not_configured",
      message:
        "Сервис обработки не настроен: на сервере нет ключа или адреса модели",
    }
  }

  if (error instanceof LlmResponseError) {
    return {
      status: 502,
      code: "invalid_model_response",
      message:
        "Модель вернула ответ в неожиданном формате. Попробуйте ещё раз",
    }
  }

  if (error instanceof LlmTruncatedError) {
    return {
      status: 502,
      code: "llm_response_truncated",
      message:
        "Ответ модели обрезался. Сократите текст встречи и повторите запрос",
    }
  }

  if (error instanceof LlmFilteredError) {
    return {
      status: 502,
      code: "llm_content_filtered",
      message:
        "Модель отказалась обработать этот текст. Измените формулировки и повторите",
    }
  }

  if (error instanceof APIConnectionTimeoutError || error instanceof APIUserAbortError) {
    return {
      status: 504,
      code: "llm_timeout",
      message:
        "Модель не ответила вовремя. Подождите немного и повторите запрос",
    }
  }

  if (error instanceof APIConnectionError) {
    return {
      status: 502,
      code: "llm_unreachable",
      message:
        "Не удалось связаться с сервисом модели. Проверьте сеть и попробуйте снова",
    }
  }

  if (error instanceof AuthenticationError) {
    return {
      status: 502,
      code: "llm_invalid_key",
      message: "Ключ модели отклонён. Проверьте LLM_API_KEY на сервере",
    }
  }

  if (error instanceof PermissionDeniedError) {
    return {
      status: 502,
      code: "llm_forbidden",
      message:
        "Сервис модели отказал в доступе. Проверьте ключ и права аккаунта",
    }
  }

  if (error instanceof RateLimitError) {
    return {
      status: 429,
      code: "llm_rate_limited",
      message:
        "Сервис модели ограничил частоту запросов. Подождите минуту и повторите",
    }
  }

  if (error instanceof NotFoundError) {
    return {
      status: 502,
      code: "llm_model_not_found",
      message: "Модель не найдена. Проверьте LLM_MODEL на сервере",
    }
  }

  if (error instanceof BadRequestError) {
    if (isInsufficientBalance(error)) {
      return {
        status: 402,
        code: "llm_insufficient_balance",
        message:
          "На балансе модели недостаточно средств. Пополните счёт и повторите запрос",
      }
    }

    return {
      status: 502,
      code: "llm_bad_request",
      message:
        "Сервис модели отклонил запрос. Проверьте LLM_MODEL и повторите позже",
    }
  }

  if (error instanceof InternalServerError) {
    return {
      status: 502,
      code: "llm_unavailable",
      message:
        "Сервис модели временно недоступен. Попробуйте ещё раз через минуту",
    }
  }

  if (error instanceof APIError) {
    if (isInsufficientBalance(error)) {
      return {
        status: 402,
        code: "llm_insufficient_balance",
        message:
          "На балансе модели недостаточно средств. Пополните счёт и повторите запрос",
      }
    }

    if (error.status === 401) {
      return {
        status: 502,
        code: "llm_invalid_key",
        message: "Ключ модели отклонён. Проверьте LLM_API_KEY на сервере",
      }
    }

    if (error.status === 403) {
      return {
        status: 502,
        code: "llm_forbidden",
        message:
          "Сервис модели отказал в доступе. Проверьте ключ и права аккаунта",
      }
    }

    if (error.status === 429) {
      return {
        status: 429,
        code: "llm_rate_limited",
        message:
          "Сервис модели ограничил частоту запросов. Подождите минуту и повторите",
      }
    }

    if (error.status === 408 || error.status === 504) {
      return {
        status: 504,
        code: "llm_timeout",
        message:
          "Модель не ответила вовремя. Подождите немного и повторите запрос",
      }
    }

    if (typeof error.status === "number" && error.status >= 500) {
      return {
        status: 502,
        code: "llm_unavailable",
        message:
          "Сервис модели временно недоступен. Попробуйте ещё раз через минуту",
      }
    }
  }

  return {
    status: 502,
    code: "summarize_failed",
    message:
      "Не удалось обработать текст встречи. Попробуйте ещё раз через минуту",
  }
}
