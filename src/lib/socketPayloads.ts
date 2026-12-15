// src/lib/socketPayloads.ts
//
// What the server emits to a trip's socket.io room (controllers/*, index.ts in the backend). These
// payloads aren't part of the HTTP contract, so they're described here from the contract's own
// types and every listener parses its payload before using it (lib/socket.ts).

import { z } from "zod"

import { ChecklistCategory, ChecklistItem, Expense, ItineraryDay, Message, Trip } from "../contract/index.ts"

export const socketPayloads = {
  /** POST /trips/join: the joined trip, populated, and the new member's name. */
  member_joined: z.object({ populatedTrip: Trip, name: z.string().nullish() }),
  activity_added: ItineraryDay,
  activity_updated: ItineraryDay,
  activity_deleted: z.object({ itineraryId: z.string(), activityId: z.string() }),
  /** The checklist's categories; `completedBy` holds bare ids here. */
  checklist_updated: z.array(ChecklistCategory),
  task_toggled: z.object({ categoryId: z.string(), itemId: z.string(), updatedItem: ChecklistItem }),
  expense_added: Expense,
  new_discussion_message: Message,
  /** `typing_stop` is rebroadcast without a `userName`. */
  user_typing: z.object({ userName: z.string().nullish(), isTyping: z.boolean() }),
}

type SocketPayloads = typeof socketPayloads
export type SocketEvent = keyof SocketPayloads
export type SocketPayload<E extends SocketEvent> = z.infer<SocketPayloads[E]>

