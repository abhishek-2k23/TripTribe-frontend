"use client"


import { Button } from "@/components/ui/button"
import { useTripSettings } from "@/hooks/useSetting"
import GeneralInfoCard from "../settings/GeneralInfoCard"
import CollaborationCard from "../settings/CollaborationCard"
import useTripDetailsStore from "@/store/useTripDetails"
import useMyTripStore from "@/store/useMyTrip"
import useTripSettingsStore from "@/store/useSettingStore"
import { useEffect } from "react"
import { populated, refId } from "@/lib/refs"

export default function SettingsPage(){
    // 1. Get IDs and Data from existing stores
  const selectedTripId = useTripDetailsStore((s) => s.selectedTripId);
  const trips = useMyTripStore((s) => s.trips);
  
  // 2. Get Setters from the Settings store
  const settings = useTripSettingsStore();

  useEffect(() => {
    // Find the specific trip detail from our list
    const trip = trips.find((t) => t._id === selectedTripId);

    if (trip) {
      // Sync basic info
      settings.setTripName(trip.name);
      settings.setStartDate(new Date(trip.startDate));
      settings.setEndDate(new Date(trip.endDate));
      settings.setCoverImage({url: trip.image?.url || "https://images.unsplash.com/photo-1507525428034-b723cf961d3e", public_id: "public_id123"});
      settings.setTripDescription(trip.description ?? "");
      settings.setTripLocation(trip.location);

      // Map TripMember (nested user object) to your Setting's Member structure
      const formattedMembers = trip.members.map((m) => {
        const user = populated(m.user);
        return {
          _id: refId(m.user),
          name: user?.name ?? null,
          email: user?.email ?? null,
          imageUrl: user?.imageUrl ?? null,
          role: m.role,
        };
      });

      settings.setMembers(formattedMembers);
    }
  }, [selectedTripId, trips]);
  const {saveSettings} = useTripSettings()

  const handleSave = () => {
    const {tripName, startDate, endDate, members, coverImage} = settings ;
    // Dates go as the ISO strings JSON would make of them.
    saveSettings({
      tripName,
      startDate: startDate?.toISOString() ?? null,
      endDate: endDate?.toISOString() ?? null,
      members,
      coverImage,
    });
  }
  return (

    <div className="space-y-6 p-6">

      <GeneralInfoCard />

      <CollaborationCard />

      <div className="flex justify-end gap-4">

        <Button variant="outline">
          Cancel
        </Button>

        <Button
          className="bg-orange-500 hover:bg-orange-600"
          onClick={handleSave}
        >
          Save Changes
        </Button>

      </div>

    </div>

  )

}