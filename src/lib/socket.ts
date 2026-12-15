// src/lib/socket.ts
//
// The socket.io connection for live trip updates. The server emits to a trip's room; the payloads
// aren't part of the HTTP contract, so they arrive as `unknown` and each listener parses its
// payload with the schemas in ./socketPayloads before using it.

import { io, type Socket } from "socket.io-client"
import type { z } from "zod"

import { socketPayloads, type SocketEvent, type SocketPayload } from "./socketPayloads"

type ServerToClientEvents = { [E in SocketEvent]: (payload: unknown) => void }

interface ClientToServerEvents {
  join_trip: (tripId: string) => void
  /** No server handler; kept for forward compatibility. */
  leave_trip: (tripId: string) => void
  typing_start: (payload: { tripId: string; userName: string | null | undefined }) => void
  typing_stop: (payload: { tripId: string }) => void
}

// Use your backend URL from environment variables
const SOCKET_URL = import.meta.env.VITE_API_URL || "http://localhost:3000"

// Export a single socket instance
export const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io(SOCKET_URL, {
  autoConnect: false,
  withCredentials: true,
  transports: ["websocket"],
})

/**
 * Listens for one server event, handing the handler a parsed payload. A payload that doesn't
 * match is logged and dropped. Returns the remover.
 */
export function onSocketEvent<E extends SocketEvent>(
  event: E,
  handler: (payload: SocketPayload<E>) => void,
): () => void
export function onSocketEvent(event: SocketEvent, handler: (payload: unknown) => void): () => void {
  // The overload above ties `handler` to `event`; this parses with that same event's schema.
  const schema: z.ZodType = socketPayloads[event]
  const listener = (payload: unknown) => {
    const parsed = schema.safeParse(payload)
    if (parsed.success) handler(parsed.data)
    else console.error(`Unexpected "${event}" payload`, parsed.error.issues)
  }
  socket.on(event, listener)
  return () => {
    socket.off(event, listener)
  }
}

/** Drops the connection — used on sign-out. */
export function resetSocket(): void {
  socket.disconnect()
}
