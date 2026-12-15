/**
 * The typed API client, driven by the backend's contract (src/contract, synced from the backend).
 *
 *   const res = await api.call(apiRoutes.trips.get, { params: { tripId } })
 *   //    ^? ResponseOf<typeof apiRoutes.trips.get>
 *
 * The route decides everything: the method, the path (filled with `buildPath`), which options are
 * required (`params` when the path has any, `body` when the route takes one, `file` for a
 * multipart upload) and the response type. Responses are parsed with the route's response schema,
 * so what a caller gets is exactly what the contract says.
 *
 * Errors throw an `ApiError` carrying the server's `message`. A 401 on a request that carried the
 * session token means it expired or the account is gone: the unauthorized handler (the auth store
 * registers one) signs out.
 */

import type { z } from "zod"

import {
  ApiErrorBody,
  buildPath,
  type BodyInputOf,
  type MultipartFieldsOf,
  type ParamsOf,
  type PathParamNames,
  type QueryInputOf,
  type ResponseOf,
  type RouteDef,
} from "@/contract"
import { getToken } from "@/lib/authToken"

const API_BASE = `${import.meta.env.VITE_API_URL ?? ""}/api`

/* ------------------------------------------------------------------ *
 * Errors
 * ------------------------------------------------------------------ */

export class ApiError extends Error {
  /** HTTP status, or 0 when the request never reached the server. */
  readonly status: number
  /** The parsed error body, when there was one. */
  readonly body: ApiErrorBody | null

  constructor(message: string, status: number, body: ApiErrorBody | null = null) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.body = body
  }
}

/** A message safe to show in a toast. */
export function errorMessage(error: unknown, fallback = "Something went wrong"): string {
  return error instanceof Error && error.message ? error.message : fallback
}

let onUnauthorized: () => void = () => {}

/** Called on a 401 from a request that carried the session token. */
export function setUnauthorizedHandler(handler: () => void): void {
  onUnauthorized = handler
}

/* ------------------------------------------------------------------ *
 * Call options, derived from the route
 * ------------------------------------------------------------------ */

type HasParams<R extends RouteDef> = R["params"] extends z.ZodType
  ? true
  : [PathParamNames<R["path"]>] extends [never]
    ? false
    : true

type ParamsOption<R extends RouteDef> = HasParams<R> extends true ? { params: ParamsOf<R> } : { params?: never }
type QueryOption<R extends RouteDef> = R["query"] extends z.ZodType ? { query?: QueryInputOf<R> } : { query?: never }
type BodyOption<R extends RouteDef> = R["body"] extends z.ZodType ? { body: BodyInputOf<R> } : { body?: never }
type MultipartOption<R extends RouteDef> = R["multipart"] extends { file: string }
  ? { file: Blob; fields?: MultipartFieldsOf<R> }
  : { file?: never; fields?: never }

export type CallOptions<R extends RouteDef> = ParamsOption<R> & QueryOption<R> & BodyOption<R> & MultipartOption<R>

/** Options may be left out only when nothing in them is required. */
type CallArgs<R extends RouteDef> = Partial<Record<string, never>> extends CallOptions<R>
  ? [options?: CallOptions<R>]
  : [options: CallOptions<R>]

/** What the implementation sees once the route-specific typing has done its job. */
interface RawOptions {
  params?: Record<string, string>
  query?: unknown
  body?: unknown
  file?: Blob
  fields?: unknown
}

/* ------------------------------------------------------------------ *
 * Request plumbing
 * ------------------------------------------------------------------ */

function toQueryString(query: unknown): string {
  if (typeof query !== "object" || query === null) return ""
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue
    search.append(key, String(value))
  }
  const text = search.toString()
  return text ? `?${text}` : ""
}

function toFormData(fileField: string, file: Blob, fields: unknown): FormData {
  const form = new FormData()
  if (typeof fields === "object" && fields !== null) {
    for (const [key, value] of Object.entries(fields)) {
      if (value === undefined || value === null) continue
      form.append(key, String(value))
    }
  }
  form.append(fileField, file)
  return form
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    // Not JSON (e.g. a plain-text 429 from the rate limiter): keep the text as the message.
    return { success: false, message: text }
  }
}

async function request(route: RouteDef, options: RawOptions = {}): Promise<unknown> {
  // buildPath is typed per route; here the route is erased to RouteDef. The public `call`
  // signature already required `params` to match ParamsOf<typeof route>.
  const path = buildPath(route, (options.params ?? {}) as ParamsOf<RouteDef>)
  const url = `${API_BASE}${path}${toQueryString(options.query)}`

  const token = getToken()
  const headers: Record<string, string> = {}
  if (token) headers.Authorization = `Bearer ${token}`

  let body: BodyInit | undefined
  if (route.multipart && options.file) {
    // The browser sets the multipart Content-Type with its boundary.
    body = toFormData(route.multipart.file, options.file, options.fields)
  } else if (options.body !== undefined) {
    headers["Content-Type"] = "application/json"
    body = JSON.stringify(options.body)
  }

  let response: Response
  try {
    response = await fetch(url, { method: route.method, headers, body })
  } catch {
    throw new ApiError("Can't reach Trip Tribe. Check your connection and try again.", 0)
  }

  const json = await readJson(response)

  if (!response.ok) {
    const parsed = ApiErrorBody.safeParse(json)
    const errorBody = parsed.success ? parsed.data : null
    if (response.status === 401 && token) onUnauthorized()
    throw new ApiError(errorBody?.message || "Something went wrong", response.status, errorBody)
  }

  const parsed = route.response.safeParse(json)
  if (!parsed.success) {
    console.error(`Response from ${route.method} ${route.path} doesn't match the contract`, parsed.error.issues)
    throw new ApiError("Unexpected response from the server", response.status)
  }
  return parsed.data
}

/* ------------------------------------------------------------------ *
 * Public API
 * ------------------------------------------------------------------ */

function call<R extends RouteDef>(route: R, ...args: CallArgs<R>): Promise<ResponseOf<R>>
function call(route: RouteDef, options?: RawOptions): Promise<unknown> {
  return request(route, options)
}

export const api = { call }
