import type { TripRole } from "@/contract"

/** A trip member flattened for the settings form (from the contract's TripMember). */
export interface Member {
  _id: string
  name: string | null
  email: string | null
  imageUrl: string | null
  role: TripRole
}

export interface TripSettingsState {

  tripName: string
  tripDescription: string
  tripLocation: string
  startDate: Date | null
  endDate: Date | null
  coverImage: {url: string, public_id: string}

  members: Member[]

  inviteEmail: string
  inviteRole: "editor" | "viewer"

  isUpdatingCover: boolean

  removeMember: (userId: string) => void;
  isDeletingMember: string | null;
  setDeletingMember: (userId: string | null) => void;
  setTripName: (v:string)=>void
  setStartDate: (v:Date | null)=>void
  setEndDate: (v:Date | null)=>void
  setCoverImage: (v:{url: string, public_id: string})=>void
  setTripDescription: (v:string) => void
  setTripLocation: (v:string) => void

  setMembers: (v:Member[])=>void
  updateMemberRole: (userId:string,role:Member["role"])=>void

  setInviteEmail: (v:string)=>void
  setInviteRole: (v:"editor"|"viewer")=>void

  reset: ()=>void
  setIsUpdatingCover: (v:boolean) => void
}
