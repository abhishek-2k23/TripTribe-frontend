// Client-only state for the trip list. Trip data itself is the contract's `Trip` (@/contract).
import type { Trip } from "@/contract"

// Interface for the Zustand Store state
export interface TripState {
  trips: Trip[];
  isLoading: boolean;
  error: string | null;
  isJoinTripOpen: boolean;
  isCreateTripModalOpen: boolean;

  // Actions
  setIsCreateTripModalOpen: (open: boolean) => void;
  setIsJoinTripOpen: (open: boolean) => void;
  setTrip: (trip: Trip[]) => void;
  setIsLoading: (v: boolean) => void;
  addTrip: (trip: Trip) => void;
  updateTrip: (updatedTrip: Trip) => void;
  clearTrip: () => void;
}
