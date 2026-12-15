import { apiRoutes, type SplitType } from "@/contract"
import { api, errorMessage } from "@/services/api"
import useBudgetStore from "@/store/useBudgetStore"
import useTripDetailsStore from "@/store/useTripDetails"
import type { BudgetForm } from "@/types/budget.types"
import { useState } from "react"
import toast from "react-hot-toast"

const useBudget = () => {
  const form = useBudgetStore((state) => state.form)
  const resetForm = useBudgetStore((state) => state.resetForm)
  const closeExpenseModel = useBudgetStore((state) => state.closeExpenseModel)
  const selectedTripId = useTripDetailsStore((state) => state.selectedTripId)
  const setBudgetData = useBudgetStore((state) => state.setBudgetData)
  const closeBudgetModal = useBudgetStore((state) => state.closeBudgetModal)
  const resetBudgetForm = useBudgetStore((state) => state.resetBudgetForm)
  const setDashboardData = useBudgetStore((state) => state.setDashboardData)
  const setLoading = useBudgetStore((state) => state.setLoading)

  const [isUpdating, setIsUpdating] = useState(false)

  let splitType: SplitType

  // Determine split type
  if (form.splitEqually) {
    splitType = "equally"
  } else if (form.participants.length >= 1) {
    splitType = "selected"
  } else {
    splitType = "none"
  }
  const addBudget = async () => {
    const toastId = toast.loading("wait, adding your expense")
    try {
      // The form's date and notes aren't sent: AddExpenseBody has no field for them.
      await api.call(apiRoutes.expenses.add, {
        params: { tripId: selectedTripId },
        body: {
          selectedTripId,
          title: form.title,
          amount: form.amount,
          category: form.category,
          paidBy: form.paidBy,
          participants: form.participants,
          splitType,
        },
      })
      toast.success("Your budget added successfully")

      resetForm()
      closeExpenseModel()
    } catch (error) {
      console.log(error)
    } finally {
      toast.dismiss(toastId)
    }
  }

  // There is no `GET /expenses/balances/:tripId`; the debts route carries the balances.
  const getTravellerBalance = async () => {
    try {
      const res = await api.call(apiRoutes.expenses.debts, { params: { tripId: selectedTripId } })

      useBudgetStore.setState({
        travelerBalances: res.data.travelerBalances,
      })
      console.log("get Traveller Balance budget", res)
    } catch (error) {
      console.error("Traveller balance error:", error)
    }
  }

  const settleExpense = async (expenseId: string, userId: string) => {
    const td = toast.loading("Wait, settling your expense");
    try {
      const res = await api.call(apiRoutes.expenses.settle, {
        body: {
          expenseId,
          userId,
        },
      })

      useBudgetStore.getState().settleDebt(expenseId, userId)
      toast.success(res.message, {id: td})
    } catch (error) {
      toast.error(errorMessage(error), {id: td});
      console.error("Settle expense error:", error)
    }
  }

  const getTripDebts = async () => {
    try {
      const res = await api.call(apiRoutes.expenses.debts, { params: { tripId: selectedTripId } })
      console.log("get Trip debts", res)
      setBudgetData(res.data)
    } catch (error) {
      console.error("Get debts error:", error)
    }
  }

  // There is no `GET /expenses/summary/:tripId`; the debts route carries the same totals.
  const getTripBudgetSummary = async () => {
    try {
      const res = await api.call(apiRoutes.expenses.debts, { params: { tripId: selectedTripId } })
      console.log("getTripBudget", res)
      const data = res.data

      useBudgetStore.setState({
        totalDebt: data.totalDebt,
        yourBalance: data.yourBalance,
      })
    } catch (error) {
      console.error("Budget summary error:", error)
    }
  }


  const handleUpdateBudget = async (budgetForm: BudgetForm) => {
    if (!selectedTripId) return toast.error("Trip ID is missing")

    setIsUpdating(true)
    const toastId = toast.loading("Updating trip budget...")

    try {
      await api.call(apiRoutes.trips.setBudget, {
        params: { tripId: selectedTripId },
        body: {
          total: budgetForm.total,
          categories: budgetForm.categories,
        },
      })

      toast.success("Budget updated successfully!", { id: toastId })
      closeBudgetModal()
      resetBudgetForm();
    } catch (error) {
      console.error("Budget Update Error:", error)
      toast.error(errorMessage(error), { id: toastId })
    } finally {
      setIsUpdating(false)
    }
  }

  const getBudgetDetails = async () => {
    const toastId = toast.loading("Loading budget details")
    setLoading(true);
    try{
      const res = await api.call(apiRoutes.expenses.budgetDashboard, { params: { tripId: selectedTripId } });
      console.log(res);
      setDashboardData(res.data);
      toast.success("Budget Loaded successfully", {id: toastId});
    }catch(e){
      console.log(e);
      toast.error(errorMessage(e), {id: toastId});
    }finally{
      setLoading(false);
    }
  }

  return {
    addBudget,
    getTravellerBalance,
    settleExpense,
    getTripBudgetSummary,
    getTripDebts,
    isUpdating,
    handleUpdateBudget,
    getBudgetDetails,
  }
}

export default useBudget
