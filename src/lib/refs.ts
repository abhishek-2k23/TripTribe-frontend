/**
 * Helpers for contract `ref(...)` fields: a reference the server may send as a bare id or as the
 * populated document (`string | { _id, ... }`).
 */

/** The referenced id, whichever form the reference arrived in. */
export function refId<T extends { _id: string }>(ref: string | T): string
export function refId<T extends { _id: string }>(ref: string | T | null | undefined): string | null
export function refId<T extends { _id: string }>(ref: string | T | null | undefined): string | null {
  if (ref === null || ref === undefined) return null
  return typeof ref === "string" ? ref : ref._id
}

/** The populated document, or null when only the id was sent. */
export function populated<T extends { _id: string }>(ref: string | T | null | undefined): T | null {
  return typeof ref === "object" && ref !== null ? ref : null
}

/** Up to two initials for an avatar fallback. */
export function initials(name: string | null | undefined, fallback = "?"): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return fallback
  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("")
}

/** Narrows a free string (a Select's value) to one of a contract enum's options. */
export function isOneOf<T extends string>(options: readonly T[], value: string): value is T {
  return options.some((option) => option === value)
}
