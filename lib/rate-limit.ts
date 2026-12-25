const MINUTE_MS = 60_000
const HOUR_MS = 60 * MINUTE_MS

export const RATE_LIMIT_PER_MINUTE = 8
export const RATE_LIMIT_PER_HOUR = 40

type ClientState = {
  minuteHits: number[]
  hourHits: number[]
  inFlight: boolean
}

const clients = new Map<string, ClientState>()

function getClientState(clientId: string) {
  const existing = clients.get(clientId)

  if (existing) {
    return existing
  }

  const created: ClientState = {
    minuteHits: [],
    hourHits: [],
    inFlight: false,
  }

  clients.set(clientId, created)
  return created
}

function prune(hits: number[], windowMs: number, now: number) {
  return hits.filter((timestamp) => now - timestamp < windowMs)
}

function pruneIdleClients(now: number) {
  if (clients.size < 500) {
    return
  }

  for (const [clientId, state] of clients) {
    state.minuteHits = prune(state.minuteHits, MINUTE_MS, now)
    state.hourHits = prune(state.hourHits, HOUR_MS, now)

    if (!state.inFlight && state.hourHits.length === 0) {
      clients.delete(clientId)
    }
  }
}

export function getClientId(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")

  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "local"
  }

  return request.headers.get("x-real-ip")?.trim() || "local"
}

export function consumeRateLimit(clientId: string) {
  const now = Date.now()
  pruneIdleClients(now)

  const state = getClientState(clientId)

  state.minuteHits = prune(state.minuteHits, MINUTE_MS, now)
  state.hourHits = prune(state.hourHits, HOUR_MS, now)

  if (state.minuteHits.length >= RATE_LIMIT_PER_MINUTE) {
    const retryAfterMs = MINUTE_MS - (now - state.minuteHits[0]!)
    const retryAfterSec = Math.max(1, Math.ceil(retryAfterMs / 1000))

    return {
      ok: false as const,
      retryAfterSec,
      message: `Слишком много запросов за минуту. Подождите ${retryAfterSec} с и попробуйте снова`,
    }
  }

  if (state.hourHits.length >= RATE_LIMIT_PER_HOUR) {
    const retryAfterMs = HOUR_MS - (now - state.hourHits[0]!)
    const retryAfterSec = Math.max(1, Math.ceil(retryAfterMs / 1000))
    const retryAfterMin = Math.max(1, Math.ceil(retryAfterSec / 60))

    return {
      ok: false as const,
      retryAfterSec,
      message: `Слишком много запросов за час. Подождите около ${retryAfterMin} мин и попробуйте снова`,
    }
  }

  state.minuteHits.push(now)
  state.hourHits.push(now)

  return { ok: true as const }
}

export function beginClientRequest(clientId: string) {
  const state = getClientState(clientId)

  if (state.inFlight) {
    return false
  }

  state.inFlight = true
  return true
}

export function endClientRequest(clientId: string) {
  const state = clients.get(clientId)

  if (state) {
    state.inFlight = false
  }
}
