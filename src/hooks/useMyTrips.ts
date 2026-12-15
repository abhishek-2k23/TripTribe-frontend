import { apiRoutes, type Trip } from "@/contract"
import { api, errorMessage } from "../services/api"
import useMyTripStore from "@/store/useMyTrip"
import useTripDetailsStore from "@/store/useTripDetails"
import toast from "react-hot-toast"

/** The "Create New Trip" form. Dates are the `YYYY-MM-DD` values of the date inputs. */
export interface CreateTripForm {
  name: string
  location: string
  description: string
  startDate: string
  endDate: string
  image: File | null
}

const useMyTrips = () => {
  const { setTrip, addTrip, setIsLoading } = useMyTripStore()
  const selectedTripId = useTripDetailsStore((state) => state.selectedTripId)
  const setSelectedTrip = useTripDetailsStore((state) => state.setSelectedTrip)
  const createTrip = async (tripData: CreateTripForm): Promise<Trip | undefined> => {
    const toastId = toast.loading("Preparing your trip...")
    try {
      const imageUrl = { url: "", public_id: "" }

      // Phase 1: Upload Image to Cloudinary if it exists
      if (tripData.image instanceof File) {
        toast.loading("Uploading trip cover...", { id: toastId })

        try {
          // Using your existing upload-raw route
          // `scope=public` keeps the cover on a permanent URL; without it the upload is stored as an
          // authenticated asset whose URL expires, and `trip.image.url` would go dead in minutes.
          const uploadRes = await api.call(apiRoutes.files.uploadRaw, {
            file: tripData.image,
            query: { scope: "public" },
          })
          console.log("cover image upload: ", uploadRes)
          imageUrl.url = uploadRes.data.url
          imageUrl.public_id = uploadRes.data.public_id
        } catch (e) {
          toast.error(errorMessage(e, "Failed to upload the cover image. Using dummy image"))
        }
      }

      // Phase 2: Create the Trip with the URL
      toast.loading("Finalizing trip details...", { id: toastId })

      const response = await api.call(apiRoutes.trips.create, {
        body: {
          name: tripData.name,
          location: tripData.location,
          description: tripData.description,
          startDate: tripData.startDate,
          endDate: tripData.endDate,
          image: imageUrl,
        },
      })

      toast.success("Trip created successfully", { id: toastId })
      addTrip(response.data)
      return response.data
    } catch (error) {
      console.error("Error creating trip:", error)
      toast.error(errorMessage(error, "Failed to create trip"), { id: toastId })
      throw error
    }
  }
  const fetchTrips = async () => {
    setIsLoading(true)
    console.log("fetching trip")
    try {
      const response = await api.call(apiRoutes.trips.myTrips)
      setTrip(response.data)
    } catch (error) {
      console.error("Error fetching trips:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const fetchOneTrip = async (tripId: string) => {
    const toastId = toast.loading("loading the trip details")
    try {
      console.log(selectedTripId)
      const res = await api.call(apiRoutes.trips.get, { params: { tripId } })
      toast.success("Trip data loaded successfully", { id: toastId })
      setSelectedTrip(res.data)
      console.log(res)
    } catch (e) {
      console.log(errorMessage(e))
      toast.error(errorMessage(e), { id: toastId })
    }
  }
  const joinTrip = async (inviteCode: string) => {
    const toastId = toast.loading("joining the trip")
    try {
      const response = await api.call(apiRoutes.trips.join, { body: { inviteCode } })
      console.log(response)
      addTrip(response.data)
      toast.dismiss(toastId)
      toast.success("Joined Trip successfully")
    } catch (error) {
      console.log("error in joining trips: ", error)
      toast.dismiss(toastId)
      toast.error(errorMessage(error))
    }
  }
  return {
    fetchTrips,
    createTrip,
    joinTrip,
    fetchOneTrip,
  }
}

export default useMyTrips
