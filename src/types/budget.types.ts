// Client-only state for the budget screens. API data uses the contract's types (@/contract).
import type {
  BudgetCategories,
  BudgetDashboard,
  Debt,
  DebtSummary,
  Expense,
  ExpenseCategory,
  TravelerBalance,
} from "@/contract"

/** The "Edit Budget" form; sent as `PATCH /trips/:tripId/budget`. */
export interface BudgetForm {
  total: number
  categories: BudgetCategories
}

/** The "Add Expense" form; its contract fields are sent as `POST /expenses/add/:tripId`. */
export interface ExpenseForm {
  amount: number
  title: string
  category: ExpenseCategory
  /** Not part of AddExpenseBody: the server dates an expense itself. */
  date: Date | null
  /** A trip member's user id; empty means the signed-in user. */
  paidBy: string
  participants: string[]
  splitEqually: boolean
  /** Not part of AddExpenseBody: the server doesn't store it. */
  notes: string
}

export interface BudgetState {
  /* ------------------------
     MODAL STATE
  -------------------------*/

  expenseModel: boolean
  openExpenseModel: () => void
  closeExpenseModel: () => void

  budgetModal: boolean
  openBudgetModal: () => void
  closeBudgetModal: () => void

  showSettleMentScreen: boolean
  setShowSettleMentScreen: (v: boolean) => void

  budgetForm: BudgetForm
  setBudgetTotal: (amount: number) => void
  setCategoryBudget: (category: keyof BudgetCategories, amount: number) => void
  resetBudgetForm: () => void
  addExpenseToDashboard: (v: Expense) => void
  /* ------------------------
     EXPENSE FORM
  -------------------------*/

  form: ExpenseForm

  setAmount: (v: number) => void
  setTitle: (v: string) => void
  setCategory: (v: ExpenseCategory) => void
  setDate: (v: Date | null) => void
  setPaidBy: (v: string) => void
  setParticipants: (v: string[]) => void
  toggleParticipant: (id: string) => void
  setSplitEqually: (v: boolean) => void
  setNotes: (v: string) => void
  resetForm: () => void

  /* ------------------------
     BUDGET DATA
  -------------------------*/

  totalDebt: number
  yourBalance: number
  debts: Debt[]
  travelerBalances: TravelerBalance[]

  dashboard: BudgetDashboard | null
  setDashboardData: (data: BudgetDashboard) => void

  setBudgetData: (data: DebtSummary) => void

  /* ------------------------
     LOADING STATE
  -------------------------*/

  loading: boolean
  setLoading: (v: boolean) => void

  /* ------------------------
     SETTLE PAYMENT
  -------------------------*/

  settleDebt: (expenseId: string, userId: string) => void
}
