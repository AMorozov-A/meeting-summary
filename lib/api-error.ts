export type ApiErrorBody = {
  error: string
  code: string
}

export function apiError(
  status: number,
  code: string,
  error: string,
  headers?: HeadersInit,
) {
  return Response.json({ error, code } satisfies ApiErrorBody, {
    status,
    headers,
  })
}
