import { useEffect } from "react"
import { onSocketEvent, socket } from "@/lib/socket"
import toast from "react-hot-toast"
import { useItineraryStore } from "@/store/useItineraryStore"
import { useChecklistStore } from "@/store/useCheckListStore"
import useAuthStore from "@/store/useAuthStore"
import useTripDetailsStore from "@/store/useTripDetails"
import useMyTripStore from "@/store/useMyTrip"
import useBudgetStore from "@/store/useBudgetStore"
import { useDiscussionStore } from "@/store/useDiscussionStore"
import { populated, refId } from "@/lib/refs"

const useWebSocketEmmits = () => {
  const tripId = useTripDetailsStore((s) => s.selectedTripId)
  const updateTrip = useMyTripStore((s) => s.updateTrip)
  const syncDayPlan = useItineraryStore((s) => s.syncDayPlan)
  const removeActivityLocally = useItineraryStore(
    (s) => s.removeActivityLocally,
  )
  const updateChecklistItem = useChecklistStore((s) => s.updateChecklistItem)
  const setChecklist = useChecklistStore((s) => s.setChecklist)
  const addExpenseToDashboard = useBudgetStore((s) => s.addExpenseToDashboard)
  const addMessage = useDiscussionStore((s) => s.addMessage);
  const setTyping = useDiscussionStore((s) => s.updateTypingStatus);

  useEffect(() => {
    if (!tripId) return
    socket.connect()

    // Join the specific Room immediately (and again after every reconnect)
    const joinRoom = () => {
      socket.emit("join_trip", tripId)
    }
    socket.on("connect", joinRoom)

    const offs = [
      // Someone joined a trip this user is already in: refresh it with the new roster.
      onSocketEvent("member_joined", ({ populatedTrip }) => {
        updateTrip(populatedTrip)
        if (populatedTrip._id === useTripDetailsStore.getState().selectedTripId) {
          useTripDetailsStore.getState().setSelectedTrip(populatedTrip)
        }
      }),

      onSocketEvent("activity_added", (dayPlan) => {
        syncDayPlan(dayPlan)
      }),
      onSocketEvent("activity_updated", (dayPlan) => {
        syncDayPlan(dayPlan)
      }),

      // Listen for Deletions
      onSocketEvent("activity_deleted", ({ itineraryId, activityId }) => {
        removeActivityLocally(itineraryId, activityId)
      }),

      onSocketEvent("checklist_updated", (updatedCategories) => {
        // Replace the local checklist state with the fresh categories from backend
        setChecklist(updatedCategories)

        toast.success("Checklist updated!")
      }),

      onSocketEvent("task_toggled", ({ categoryId, itemId, updatedItem }) => {
        updateChecklistItem(categoryId, itemId, updatedItem)

        const lastRef = updatedItem.completedBy[updatedItem.completedBy.length - 1]

        // Read at event time, so a late-loading user doesn't reconnect the socket.
        const userId = useAuthStore.getState().backendUser?._id
        if (lastRef !== undefined && refId(lastRef) !== userId) {
          toast.success(`${populated(lastRef)?.name} completed: ${updatedItem.title}`)
        }
      }),

      onSocketEvent("expense_added", (newExpense) => {
        addExpenseToDashboard(newExpense)

        toast.success(`New expense: ${newExpense.title} (${newExpense.amount})`)
      }),

      onSocketEvent("new_discussion_message", (message) => {
        addMessage(message);
      }),

      onSocketEvent("user_typing", ({ userName, isTyping }) => {
        setTyping(userName, isTyping);
      }),
    ]

    // 4. Cleanup: Disconnect when leaving the trip details
    return () => {
      console.log(`Leaving Trip: ${tripId}`)
      socket.emit("leave_trip", tripId)
      socket.off("connect", joinRoom)
      for (const off of offs) off()
      socket.disconnect()
    }
  }, [
    tripId,
    updateTrip,
    setChecklist,
    updateChecklistItem,
    addExpenseToDashboard,
    removeActivityLocally,
    syncDayPlan,
    setTyping,
    addMessage,
  ])
}

export default useWebSocketEmmits
