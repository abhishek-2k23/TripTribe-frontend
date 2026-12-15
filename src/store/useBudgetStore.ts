import { create } from "zustand"
import type { BudgetState } from "../types/budget.types"

const useBudgetStore = create<BudgetState>((set, get) => ({
  expenseModel: false,

  openExpenseModel: () => set({ expenseModel: true }),

  closeExpenseModel: () => set({ expenseModel: false }),

  budgetModal: false,
  openBudgetModal: () => set({ budgetModal: true }),
  closeBudgetModal: () => set({ budgetModal: false }),

  budgetForm: {
    total: 0,
    categories: {
      Food: 0,
      Transport: 0,
      Activities: 0,
      Hotel: 0,
      Shopping: 0,
      Other: 0,
    },
  },
  setBudgetTotal: (v) =>
    set((state) => ({
      budgetForm: { ...state.budgetForm, total: Math.max(0, v) },
    })),

  setCategoryBudget: (category, v) =>
    set((state) => ({
      budgetForm: {
        ...state.budgetForm,
        categories: {
          ...state.budgetForm.categories,
          [category]: Math.max(0, v),
        },
      },
    })),
  resetBudgetForm: () =>
    set(() => ({
      budgetForm: {
        total: 0,
        categories: {
          Food: 0,
          Transport: 0,
          Activities: 0,
          Hotel: 0,
          Shopping: 0,
          Other: 0,
        },
      },
    })),
  form: {
    amount: 0,
    title: "",
    category: "Food",
    date: null,
    paidBy: "",
    participants: [],
    splitEqually: true,
    notes: "",
  },

  dashboard: null,
  setDashboardData: (v) => set({ dashboard: v }),
  addExpenseToDashboard: (newExpense) => set((state) => {
  if (!state.dashboard) return state;

  const data = state.dashboard;
  const amount = newExpense.amount;

  // 2. Recalculate global totals, the way the server does (contract BudgetDashboard)
  const newTotalSpent = data.totalSpent + amount;
  // Never below zero, as the server reports it.
  const newRemaining = Math.max(0, data.totalBudget - newTotalSpent);
  const newUtilization = data.totalBudget > 0 
    ? (newTotalSpent / data.totalBudget) * 100 
    : 0;

  const updatedCategories = data.categories.map((cat) => {
    
    if (cat.category === newExpense.category) {
      const updatedSpent = cat.spent + amount;
      return {
        ...cat,
        spent: updatedSpent,
        // Clamped to 0..100, as the server reports it.
        percentage: cat.limit > 0 ? Math.min(100, (updatedSpent / cat.limit) * 100) : 0,
      };
    }
    return cat;
  });

  // The server sends at most five recent expenses.
  const updatedRecent = [newExpense, ...data.recentExpenses].slice(0, 5);

  // 5. Return the update to the 'dashboard' key
  return {
    dashboard: {
      ...data,
      totalSpent: newTotalSpent,
      remaining: newRemaining,
      utilization: newUtilization,
      categories: updatedCategories,
      recentExpenses: updatedRecent,
    }
  };
}),

  showSettleMentScreen: false,
  setShowSettleMentScreen: (v) => set({ showSettleMentScreen: v }),

  setAmount: (v) =>
    set((state) => ({
      form: { ...state.form, amount: v },
    })),

  setTitle: (v) =>
    set((state) => ({
      form: { ...state.form, title: v },
    })),

  setCategory: (v) =>
    set((state) => ({
      form: { ...state.form, category: v },
    })),

  setDate: (v) =>
    set((state) => ({
      form: { ...state.form, date: v },
    })),

  setPaidBy: (v) =>
    set((state) => ({
      form: { ...state.form, paidBy: v },
    })),

  setParticipants: (v) =>
    set((state) => ({
      form: { ...state.form, participants: v },
    })),

  toggleParticipant: (id) => {
    const participants = get().form.participants

    if (participants.includes(id)) {
      set((state) => ({
        form: {
          ...state.form,
          participants: participants.filter((p) => p !== id),
        },
      }))
    } else {
      set((state) => ({
        form: {
          ...state.form,
          participants: [...participants, id],
        },
      }))
    }
  },

  setSplitEqually: (v) =>
    set((state) => ({
      form: { ...state.form, splitEqually: v },
    })),

  setNotes: (v) =>
    set((state) => ({
      form: { ...state.form, notes: v },
    })),

  resetForm: () =>
    set({
      form: {
        amount: 0,
        title: "",
        category: "Food",
        date: null,
        paidBy: "",
        participants: [],
        splitEqually: true,
        notes: "",
      },
    }),

  totalDebt: 0,
  yourBalance: 0,
  debts: [],
  travelerBalances: [],

  setBudgetData: (data) =>
    set({
      totalDebt: data.totalDebt,
      yourBalance: data.yourBalance,
      debts: data.debts,
      travelerBalances: data.travelerBalances,
    }),

  loading: false,

  setLoading: (v) => set({ loading: v }),

  settleDebt: (expenseId, userId) => {
    const debts = get().debts

    const updated = debts.filter(
      (d) => !(d.expenseId === expenseId && d.from._id === userId),
    )

    set({ debts: updated })
  },
}))

export default useBudgetStore
