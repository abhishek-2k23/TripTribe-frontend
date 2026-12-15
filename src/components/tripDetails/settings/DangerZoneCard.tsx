import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

// Deleting a trip is disabled: the backend has no `DELETE /trips/:tripId` route. (This card isn't
// mounted anywhere today either.)
export default function DangerZoneCard(){

  return(

    <Card className="p-6 border-red-200 bg-red-50">

      <div className="flex items-center justify-between">

        <div>

          <p className="font-semibold text-red-600">
            Danger Zone
          </p>

          <p className="text-sm text-red-500">
            Once you delete a trip, there is no going back.
          </p>

        </div>

        <Button
          variant="destructive"
          disabled
          title="Deleting a trip isn't available yet"
        >
          Delete Trip
        </Button>

      </div>

    </Card>

  )

}
