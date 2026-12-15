/**
 * Sign in — email and password against the backend's own `POST /auth/login` and
 * `/auth/register`. One page does both: "Create an account" adds the name field and switches the
 * endpoint. There is no email verification yet — an account works as soon as it's created.
 *
 * Field messages come from the contract's LoginBody / RegisterBody schemas, the same ones the
 * server validates with. They appear after the first submit, then track the fields as they're
 * corrected.
 */

import { useState, type FormEvent } from "react"
import { Compass, Users, Globe, Map, Copyright, Eye, EyeOff, Loader2 } from "lucide-react"
import toast from "react-hot-toast"
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom"
import type { z } from "zod"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import heroImage from "@/assets/hero-adventure.jpg"
import { LoginBody, MIN_PASSWORD_LENGTH, RegisterBody } from "@/contract"
import { errorMessage } from "@/services/api"
import useAuthStore from "@/store/useAuthStore"

type Mode = "signIn" | "signUp"
type Field = "name" | "email" | "password"
type FieldErrors = Partial<Record<Field, string>>

/** The first message the schema gives for each field. */
function fieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {}
  for (const issue of error.issues) {
    const field = issue.path[0]
    if ((field === "name" || field === "email" || field === "password") && !errors[field]) {
      errors[field] = issue.message
    }
  }
  return errors
}

function validate(mode: Mode, name: string, email: string, password: string): FieldErrors {
  const result =
    mode === "signUp"
      ? RegisterBody.safeParse({ name, email, password })
      : LoginBody.safeParse({ email, password })
  return result.success ? {} : fieldErrors(result.error)
}

/** Where ProtectedLayout sent us from, so signing in lands back there. */
function returnPath(state: unknown): string {
  if (typeof state === "object" && state !== null && "from" in state && typeof state.from === "string") {
    return state.from
  }
  return "/home"
}

const SignIn = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const status = useAuthStore((s) => s.status)
  const signIn = useAuthStore((s) => s.signIn)
  const signUp = useAuthStore((s) => s.signUp)

  const [mode, setMode] = useState<Mode>("signIn")
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [busy, setBusy] = useState(false)

  const isSignUp = mode === "signUp"
  const errors = submitted ? validate(mode, name, email, password) : {}

  if (status === "signedIn" && !busy) {
    return <Navigate to={returnPath(location.state)} replace />
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    setSubmitted(true)
    if (Object.keys(validate(mode, name, email, password)).length > 0) return

    setBusy(true)
    const toastId = toast.loading(isSignUp ? "Creating your account..." : "Signing in...")
    try {
      if (isSignUp) await signUp({ name, email, password })
      else await signIn({ email, password })
      toast.dismiss(toastId)
      navigate(returnPath(location.state), { replace: true })
    } catch (error) {
      toast.error(errorMessage(error), { id: toastId })
      setBusy(false)
    }
  }

  const switchMode = () => {
    setMode(isSignUp ? "signIn" : "signUp")
    setSubmitted(false)
  }

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      {/* Left Panel - Login */}
      <div className="flex w-full flex-col justify-between bg-card px-8 py-8 lg:w-105 lg:px-12">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy text-white">
            <Compass className="w-6 h-6"/>
          </div>
          <span className="text-lg font-bold text-foreground">Trip Tribe</span>
        </div>

        {/* Login Content */}
        <div className="my-8 flex-1 flex flex-col justify-center">
          <h1 className="text-3xl font-bold text-foreground">
            {isSignUp ? "Create your account" : "Welcome Back"}
          </h1>
          <p className="mt-2 text-muted-foreground">
            {isSignUp
              ? "Join your tribe and start planning your next adventure."
              : "Sign in to pick up where you left off."}
          </p>

          <form onSubmit={submit} noValidate className="mt-8 flex flex-col gap-4">
            {isSignUp && (
              <FormField error={errors.name}>
                <Input
                  placeholder="Your name"
                  aria-label="Your name"
                  aria-invalid={errors.name ? true : undefined}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  disabled={busy}
                  className="h-12 rounded-full px-5"
                />
              </FormField>
            )}

            <FormField error={errors.email}>
              <Input
                type="email"
                placeholder="Email"
                aria-label="Email"
                aria-invalid={errors.email ? true : undefined}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete={isSignUp ? "email" : "username"}
                disabled={busy}
                className="h-12 rounded-full px-5"
              />
            </FormField>

            <FormField error={errors.password}>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder={isSignUp ? `Password (at least ${MIN_PASSWORD_LENGTH} characters)` : "Password"}
                  aria-label="Password"
                  aria-invalid={errors.password ? true : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={isSignUp ? "new-password" : "current-password"}
                  disabled={busy}
                  className="h-12 rounded-full px-5 pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((shown) => !shown)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </FormField>

            <Button type="submit" variant="hero" disabled={busy} className="mt-2 w-full py-6">
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {isSignUp ? "Create account" : "Sign in"}
            </Button>
          </form>

          <p className="mt-4 text-center text-sm text-muted-foreground">
            {isSignUp ? "Already have an account? " : "New to Trip Tribe? "}
            <button
              type="button"
              onClick={switchMode}
              disabled={busy}
              className="font-semibold text-primary hover:underline"
            >
              {isSignUp ? "Sign in" : "Create an account"}
            </button>
          </p>

          <p className="mt-4 text-center text-xs text-muted-foreground">
            By continuing, you agree to Trip Tribe's{" "}
            <Link to="/terms" className="text-primary hover:underline">Terms of Service</Link>{" "}
            and{" "}
            <Link to="/privacy" className="text-primary hover:underline">Privacy Policy</Link>
          </p>
        </div>

        {/* Footer */}
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <p><Copyright className="w-3 h-3"/>  </p>
          <p>Designed & Developed by abhishek kumar</p>
        </div>
      </div>

      {/* Right Panel - Dark with hero */}
      <div className="flex flex-1 flex-col bg-[#0B111E] p-6 lg:p-10">
        {/* Hero Image Card */}
        <div className="mx-auto w-full max-w-xl animate-fade-in">
          <div className="relative overflow-hidden rounded-2xl">
            <img
              src={heroImage}
              alt="Swiss Alps Expedition"
              className="h-56 w-full object-cover sm:h-72 lg:h-80"
            />
            <div className="absolute inset-0 bg-linear-to-t from-navy to-transparent" />
            <div className="absolute bottom-4 left-4">
              <p className="text-xs text-secondary-foreground/70">Next Adventure</p>
              <h3 className="text-lg font-bold text-secondary-foreground">Swiss Alps Expedition</h3>
            </div>
            <div className="absolute bottom-4 right-4 flex -space-x-2">
              <div className="h-8 w-8 rounded-full border-2 border-secondary bg-muted-foreground" />
              <div className="h-8 w-8 rounded-full border-2 border-secondary bg-muted" />
              <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-primary bg-primary text-xs font-bold text-primary-foreground">
                +5
              </div>
            </div>
          </div>
        </div>

        {/* Feature Icons */}
        <div className="mt-8 flex justify-center gap-10" style={{ animationDelay: "0.2s" }}>
          {[
            { icon: Users, label: "Collaborate" },
            { icon: Globe, label: "Explore" },
            { icon: Map, label: "Plan" },
          ].map(({ icon: Icon, label }) => (
            <div key={label} className="flex flex-col items-center gap-2">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-secondary-foreground/20 text-secondary-foreground">
                <Icon className="h-5 w-5" />
              </div>
              <span className="text-xs text-secondary-foreground/70">{label}</span>
            </div>
          ))}
        </div>

        {/* Tagline */}
        <div className="mt-auto flex flex-col items-center pb-6 pt-10 text-center">
          <h2 className="text-2xl font-bold text-primary lg:text-3xl">
            Plan Together,
            <br />
            <span className="font-Roboto text-emerald">Travel Further.</span>
          </h2>
          <p className="mt-3 max-w-md text-sm text-primary-foreground/60">
            Your Collaborative Travel Hub for organizing unforgettable journeys with your favorite people.
          </p>
          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary/20 px-4 py-1.5">
            <span className="h-2 w-2 rounded-full bg-primary" />
            <span className="text-xs font-semibold text-primary">12K+ ACTIVE TRIBES</span>
          </div>
        </div>
      </div>
    </div>
  );
};

function FormField({ error, children }: { error: string | undefined; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      {children}
      {error && <p className="px-5 text-xs text-destructive">{error}</p>}
    </div>
  )
}

export default SignIn;