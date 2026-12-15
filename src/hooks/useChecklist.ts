import { apiRoutes, type UserSummary } from "@/contract"
import { refId } from "@/lib/refs"
import { api, errorMessage } from "@/services/api"
import useAuthStore from "@/store/useAuthStore"
import { useChecklistStore } from "@/store/useCheckListStore"
import useTripDetailsStore from "@/store/useTripDetails"
import toast from "react-hot-toast"


const useChecklist = () => {
  const user = useAuthStore((s) => s.backendUser) // Accessing current logged-in user
  
  const selectedTripId = useTripDetailsStore((s) => s.selectedTripId)
  const setChecklist = useChecklistStore((s) => s.setChecklist)
  const checklists = useChecklistStore((s) => s.checklists)
  const setLoading = useChecklistStore((s) => s.setLoading)
  const updateChecklistItem = useChecklistStore((s) => s.updateChecklistItem)

  const addItems = async (
    tripId: string,
    categoryName: string,
    itemNames: string[],
  ) => {
    const td = toast.loading("Adding items to tribe checklist...")
    try {
      const res = await api.call(apiRoutes.checklist.addItems, {
        params: { tripId },
        body: {
          categoryName,
          itemNames,
        },
      })
      // Backend returns the full categories array
      setChecklist(res.data.categories)
      toast.success("Items added successfully!", { id: td })
    } catch (e) {
      toast.error(errorMessage(e), { id: td })
    }
  }

  const fetchChecklist = async () => {
    setLoading(true)
    try {
      const res = await api.call(apiRoutes.checklist.forTrip, { params: { tripId: selectedTripId } })
      console.log(res);
      setChecklist(res.data.categories)
    } catch {
      toast.error("Failed to load checklist")
    } finally {
      setLoading(false)
    }
  }

  const toggleItem = async (
  categoryId: string,
  itemId: string,
  isChecked: boolean,
) => {
  const previousChecklists = [...checklists];

  // 1. OPTIMISTIC UPDATE
  if (user) {
    const currentUser: UserSummary = {
      _id: user._id,
      name: user.name,
      email: user.email,
      imageUrl: user.imageUrl,
    };

    setChecklist(
      checklists.map((cat) => {
        if (cat._id !== categoryId) return cat;
        return {
          ...cat,
          items: cat.items.map((item) => {
            if (item._id !== itemId) return item;

            const newCompletedBy = isChecked
              ? [...item.completedBy, currentUser]
              : item.completedBy.filter((u) => refId(u) !== user._id);

            return { ...item, completedBy: newCompletedBy };
          }),
        };
      }),
    );
  }

  try {
    const res = await api.call(apiRoutes.checklist.toggleItem, {
      params: { tripId: selectedTripId, categoryId, itemId },
      body: { isChecked },
    });

    updateChecklistItem(categoryId, itemId, res.data);
  } catch {
    setChecklist(previousChecklists);
    toast.error("Sync failed. Please try again.");
  }
};

  return {
    addItems,
    fetchChecklist,
    toggleItem,
  }
}

export default useChecklist
