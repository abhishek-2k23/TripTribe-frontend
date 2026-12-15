import toast from "react-hot-toast"
import { apiRoutes, type UpdateTripBody } from "@/contract"
import { api, errorMessage } from "@/services/api"
import useTripDetailsStore from "@/store/useTripDetails"
import useTripSettingsStore from "@/store/useSettingStore"
import useMyTripStore from "@/store/useMyTrip"

// Deleting a trip (`DELETE /trips/:tripId`) and removing a member
// (`DELETE /trips/:tripId/members/:userId`) were called from here, but the backend has neither
// route, so those actions are gone and their UI (DangerZoneCard, DeleteMemberConfirm) is disabled.

export const useTripSettings = () => {
  const tripId = useTripDetailsStore((s) => s.selectedTripId)
  const setIsUpdatingCover = useTripSettingsStore((s) => s.setIsUpdatingCover);
  const setCoverImage = useTripSettingsStore((s) => s.setCoverImage);

  const handleCoverUpload = async (file: File) => {
    if (!file) return;

    // Start loading UI
    setIsUpdatingCover(true);
    const toastId = toast.loading("Updating your cover image...");

    try {
      // Upload to Cloudinary via the raw-upload route (multipart, part named by the contract).
      // `scope=public`: a cover image is stored on the trip and read for its lifetime.
      const res = await api.call(apiRoutes.files.uploadRaw, { file, query: { scope: "public" } });

      setCoverImage({ url: res.data.url, public_id: res.data.public_id });
      toast.success("cover image uploaded", {id: toastId})
      
    } catch (error) {
      console.error("Cover Upload Error:", error);
      toast.error(errorMessage(error, "Failed to update cover"), { id: toastId });
    } finally {
      setIsUpdatingCover(false);
    }
  };

  const saveSettings = async (settingsPayload: UpdateTripBody) => {
    const toastId = toast.loading("updating trip details ")
    console.log(tripId);
    try {
      const res = await api.call(apiRoutes.trips.update, { params: { tripId }, body: settingsPayload })
      // Update the main trips list in global state
      useMyTripStore.getState().updateTrip(res.data);
      console.log(res)
      toast.success("Settings saved!", {id: toastId})
    } catch (e) {
      console.log(e)
      toast.error(errorMessage(e), {id: toastId})
    }
  }

  return {
    saveSettings,
    handleCoverUpload
  }
}
