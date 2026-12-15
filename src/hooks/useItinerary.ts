import { apiRoutes, type Activity } from "@/contract"
import { api } from "@/services/api"
import { useItineraryStore } from "@/store/useItineraryStore"
import useTripDetailsStore from "@/store/useTripDetails"
import toast from "react-hot-toast"

export const useItinerary = () => {
  const addActivity = useItineraryStore((state) => state.addActivity)
  const sectionTitle = useItineraryStore((state) => state.sectionTitle)
  const sectionDate = useItineraryStore((state) => state.sectionDate)
  const title = useItineraryStore((state) => state.title)
  const time = useItineraryStore((state) => state.time)
  const location = useItineraryStore((state) => state.location)
  const type = useItineraryStore((state) => state.type)
  const notes = useItineraryStore((state) => state.notes)
  const closeModal = useItineraryStore((state) => state.closeModal)
  const setLoading = useItineraryStore((s) => s.setLoading)
  const  customSection = useItineraryStore((s) => s.customSection)
  const  resetForm = useItineraryStore((s) => s.resetForm)
  const  addLocalSection = useItineraryStore((s) => s.addLocalSection)
  const selectedTripId = useTripDetailsStore((state) => state.selectedTripId)


  const fetchItineraries = async () => {
    try {
      const res = await api.call(apiRoutes.itinerary.tripItinerary, {
        params: { tripId: selectedTripId },
      })

      console.log(res);
      addActivity(res.data.itinerary, res.data.existingSections)
    } catch (e) {
      console.error("Failed to load itinerary:", e)
    } finally {
      setLoading(false)
    }
  }

  const createActivity = async () => {
  try {
    // 1. Determine the final section name
    // If 'NEW' is selected, we use the text from the custom input field
    const finalSection = sectionTitle === "NEW" ? customSection : sectionTitle;

    if (!finalSection || !sectionDate || !title) {
      return toast.error("Please fill in Section, Date, and Title");
    }

    if (sectionTitle === "NEW") {
      addLocalSection(finalSection);
    }
    // JSON, as AddActivityBody expects. The date goes as the ISO string JSON would make of it.
    await api.call(apiRoutes.itinerary.addActivity, {
      body: {
        tripId: selectedTripId,
        section: finalSection,
        date: sectionDate.toISOString(),
        title,
        time,
        location,
        type,
        notes,
      },
    })

    fetchItineraries() 

    resetForm() 
    closeModal()
    toast.success("Activity added to your itinerary!")
  } catch (e) {
    console.error("Failed to create activity:", e)
    toast.error("Something went wrong. Please try again.")
  }
}
const handleToggle = async (activity: Activity, itineraryId: string) => {
  try {
    await api.call(apiRoutes.itinerary.setActivityStatus, {
      body: {
        itineraryId,
        activityId: activity._id,
        isDone: !activity.isDone,
        tripId: selectedTripId,
      },
    });
  } catch (e) {
    console.log(e);
  }
};

const handleDelete = async (activityId: string, itineraryId: string) => {
    try{
      await api.call(apiRoutes.itinerary.deleteActivity, {
        params: { itineraryId, activityId, tripId: selectedTripId },
      });
    }catch(e){
      console.log(e);
    }
};



  return {
    createActivity,
    fetchItineraries,
    handleDelete,
    handleToggle
  }
}
