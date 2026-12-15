/**
 * Auth store — the session token and the signed-in user.
 *
 * Sign-in is the backend's own email/password (`POST /auth/login`, `/auth/register`), which
 * returns a session token valid for 30 days. The token is saved (lib/authToken) so a reload stays
 * signed in; `backendUser` is not, and ProtectedLayout refreshes it with `POST /users/sync`.
 *
 * Signing out — by choice, or because any request came back 401 — forgets the token and clears
 * every store and the socket, so the next account to sign in in this tab inherits nothing.
 */

import toast from "react-hot-toast"
import { create, type StoreApi } from "zustand"

import { apiRoutes, type AuthSession, type LoginBody, type RegisterBody, type User } from "@/contract"
import { clearToken, getToken, saveToken } from "@/lib/authToken"
import { resetSocket } from "@/lib/socket"
import { api, setUnauthorizedHandler } from "@/services/api"
import useBudgetStore from "./useBudgetStore"
import { useChecklistStore } from "./useCheckListStore"
import { useDiscussionStore } from "./useDiscussionStore"
import { useFileStore } from "./useFileStore"
import { useItineraryStore } from "./useItineraryStore"
import useMyTripStore from "./useMyTrip"
import useTripSettingsStore from "./useSettingStore"
import useTripDetailsStore from "./useTripDetails"

export type AuthStatus = "signedIn" | "signedOut"

interface AuthState {
  status: AuthStatus
  token: string | null
  /** The signed-in user, once sign-in or `/users/sync` has returned it. */
  backendUser: User | null

  signIn: (credentials: LoginBody) => Promise<User>
  signUp: (details: RegisterBody) => Promise<User>
  /** Forgets the session and everything loaded under it. */
  signOut: () => void
  setBackendUser: (user: User) => void
}

function resetStore<T>(store: StoreApi<T>): void {
  store.setState(store.getInitialState(), true)
}

/** Every store holding data loaded under the session, back to its initial state. */
function resetDataStores(): void {
  resetStore(useMyTripStore)
  resetStore(useTripDetailsStore)
  resetStore(useItineraryStore)
  resetStore(useChecklistStore)
  resetStore(useBudgetStore)
  resetStore(useDiscussionStore)
  resetStore(useFileStore)
  resetStore(useTripSettingsStore)
}

const useAuthStore = create<AuthState>((set) => {
  const startSession = ({ token, user }: AuthSession): User => {
    saveToken(token)
    set({ status: "signedIn", token, backendUser: user })
    return user
  }

  return {
    status: getToken() ? "signedIn" : "signedOut",
    token: getToken(),
    backendUser: null,

    signIn: async (credentials) => {
      const res = await api.call(apiRoutes.auth.login, { body: credentials })
      return startSession(res.data)
    },

    signUp: async (details) => {
      const res = await api.call(apiRoutes.auth.register, { body: details })
      return startSession(res.data)
    },

    signOut: () => {
      resetSocket()
      clearToken()
      resetDataStores()
      set({ status: "signedOut", token: null, backendUser: null })
    },

    setBackendUser: (user) => set({ backendUser: user }),
  }
})

// Any 401 on an authenticated request: the token expired or the account is gone.
setUnauthorizedHandler(() => {
  if (useAuthStore.getState().status === "signedOut") return
  useAuthStore.getState().signOut()
  toast.error("Your session has ended. Please sign in again.")
})

export default useAuthStore
