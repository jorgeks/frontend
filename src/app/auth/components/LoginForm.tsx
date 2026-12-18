'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { Logo } from '@/components/brand/Logo'
import { useAuth } from '@/contexts/auth'
import { Button } from '@/components/ui/button'
import { LogoOrbit } from '@/components/auth/LogoOrbit'

// ----------------------------------------------------------------------
// GOOGLE LOGO SVG
// ----------------------------------------------------------------------

const GoogleLogo = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
  </svg>
)

// ----------------------------------------------------------------------
// SOCIAL LOGIN BUTTONS
// ----------------------------------------------------------------------

interface SocialLoginButtonsProps {
  mode: 'login' | 'register'
  onSocialLogin: (provider: string) => void
  disabled?: boolean
  showMicrosoft?: boolean
}

const MicrosoftLogo = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 21 21" xmlns="http://www.w3.org/2000/svg">
    <path fill="#f25022" d="M0 0h10v10H0z" />
    <path fill="#7fba00" d="M11 0h10v10H11z" />
    <path fill="#00a4ef" d="M0 11h10v10H0z" />
    <path fill="#ffb900" d="M11 11h10v10H11z" />
  </svg>
)

function SocialLoginButtons({ mode, onSocialLogin, disabled, showMicrosoft }: SocialLoginButtonsProps) {
  return (
    <div className="flex flex-col gap-3">
      {/* Google Button */}
      <Button
        type="button"
        onClick={() => onSocialLogin('google-oauth2')}
        disabled={disabled}
        className="h-12 w-full rounded-xl border border-input bg-card text-base font-medium text-foreground transition-colors hover:bg-secondary active:scale-[0.99]"
      >
        <GoogleLogo className="mr-3 h-5 w-5 flex-shrink-0" />
        Continue with Google
      </Button>

      {/* Microsoft Button */}
      {showMicrosoft && (
        <Button
          type="button"
          onClick={() => onSocialLogin('windowslive')}
          disabled={disabled}
          className="h-12 w-full rounded-xl border border-input bg-card text-base font-medium text-foreground transition-colors hover:bg-secondary active:scale-[0.99]"
        >
          <MicrosoftLogo className="mr-3 h-5 w-5 flex-shrink-0" />
          Continue with Microsoft
        </Button>
      )}
    </div>
  )
}

// ----------------------------------------------------------------------
// MAIN LOGIN FORM
// ----------------------------------------------------------------------

export function LoginForm() {
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const { loginWithRedirect, login, register } = useAuth()

  const handleSocialLogin = async (provider: string) => {
    setError('')
    setIsLoading(true)

    try {
      await loginWithRedirect(provider)
    } catch (err) {
      console.error('Social login error:', err)
      setIsLoading(false)
      setError(`Failed to sign in with ${provider}`)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)
    try {
      if (mode === 'register') {
        await register({ email, password, name })
      } else {
        await login(email, password)
      }
      // login/register navigate to /dashboard on success
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
      setIsLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* LEFT PANEL — Branding (hidden on mobile) */}
      <div className="relative hidden flex-col overflow-hidden border-r border-border bg-muted md:flex md:w-[45%] lg:w-[48%]">
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(var(--grid-line)_1px,transparent_1px),linear-gradient(90deg,var(--grid-line)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />

        <div className="relative z-10 flex h-full flex-col p-12 lg:p-16">
          <Link href="/" aria-label="ConFuse home" className="w-fit">
            <Logo />
          </Link>

          <div className="flex max-w-lg flex-1 flex-col justify-center">
            <h1 className="mb-6 font-display text-4xl font-bold leading-[1.05] tracking-[-0.03em] lg:text-5xl">
              Your context,<br />
              finally understood.
            </h1>

            <p className="max-w-md text-base leading-relaxed text-muted-foreground lg:text-lg">
              ConFuse connects your GitHub, Notion, BitBucket, docs and many more into one
              knowledge layer your AI agents can actually understand. Ask
              questions in natural language from any IDE — no vendor lock-in.
            </p>
          </div>

          <div className="flex justify-center py-8">
            <LogoOrbit />
          </div>

          <p className="mt-auto pt-8 text-xs text-subtle">
            Building a microservice architecture?{' '}
            <a
              href="/docs"
              className="text-muted-foreground underline decoration-foreground/20 underline-offset-2 transition-colors hover:text-foreground hover:decoration-foreground"
            >
              Read the docs
            </a>
          </p>
        </div>
      </div>

      {/* RIGHT PANEL — Auth card */}
      <div className="flex w-full items-center justify-center p-6 md:w-[55%] md:p-8 lg:w-[52%]">
        <div className="w-full max-w-[420px]">
          {/* Mobile: compact logo + tagline */}
          <div className="mb-8 md:hidden">
            <Link href="/" aria-label="ConFuse home" className="mb-3 inline-flex">
              <Logo markClassName="h-5" wordClassName="text-lg" />
            </Link>
            <p className="text-sm text-muted-foreground">
              Your context, finally understood.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-8 shadow-showcase md:p-10">
            <div className="mb-8">
              <h2 className="mb-1.5 text-2xl font-bold tracking-[-0.02em]">
                Log In/Create Account
              </h2>
              <p className="text-sm text-muted-foreground">
                Sign in/up to access your knowledge layer.
              </p>
            </div>

            {error && (
              <div data-testid="login-error" role="alert" className="mb-6 rounded-xl border border-destructive/20 bg-destructive/[0.06] p-3 text-sm text-destructive">
                {error}
              </div>
            )}

            {isLoading && (
              <div className="mb-6 flex items-center gap-2 text-sm text-muted-foreground">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-border border-t-foreground" />
                Redirecting to your account...
              </div>
            )}

            <form data-testid="login-form" onSubmit={handleSubmit} className="space-y-3">
              {mode === 'register' && (
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
                  autoComplete="name"
                  required
                  className="h-12 w-full rounded-xl border border-input bg-card px-4 text-base text-foreground placeholder:text-muted-foreground transition-colors focus:border-foreground/40 focus:outline-none focus:ring-4 focus:ring-foreground/[0.06]"
                />
              )}
              <input
                type="email"
                data-testid="email-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                autoComplete="email"
                required
                className="h-12 w-full rounded-xl border border-input bg-card px-4 text-base text-foreground placeholder:text-muted-foreground transition-colors focus:border-foreground/40 focus:outline-none focus:ring-4 focus:ring-foreground/[0.06]"
              />
              <input
                type="password"
                data-testid="password-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                required
                minLength={mode === 'register' ? 8 : undefined}
                className="h-12 w-full rounded-xl border border-input bg-card px-4 text-base text-foreground placeholder:text-muted-foreground transition-colors focus:border-foreground/40 focus:outline-none focus:ring-4 focus:ring-foreground/[0.06]"
              />
              {mode === 'login' && (
                <div className="flex justify-end">
                  <Link href="/auth/forgot-password" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                    Forgot password?
                  </Link>
                </div>
              )}
              <Button
                type="submit"
                data-testid="login-button"
                disabled={isLoading}
                className="!mt-5 h-12 w-full text-base font-medium"
              >
                {mode === 'register' ? 'Create Account' : 'Log In'}
              </Button>
            </form>

            <div className="mt-4 text-center text-sm text-muted-foreground">
              {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
              <button
                type="button"
                onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}
                className="font-medium text-brand-soft transition-colors hover:text-brand"
              >
                {mode === 'login' ? 'Sign up' : 'Log in'}
              </button>
            </div>

            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-border" />
              <span className="text-xs tracking-[0.12em] text-subtle">OR</span>
              <div className="h-px flex-1 bg-border" />
            </div>

            <SocialLoginButtons
              mode={mode}
              onSocialLogin={handleSocialLogin}
              disabled={isLoading}
              showMicrosoft
            />

            <div className="mt-6 text-center">
              <p className="text-xs text-subtle">
                By continuing, you agree to our{' '}
                <Link href="/terms" className="text-muted-foreground underline underline-offset-2 transition-colors hover:text-foreground">
                  Terms
                </Link>{' '}
                and{' '}
                <Link href="/privacy" className="text-muted-foreground underline underline-offset-2 transition-colors hover:text-foreground">
                  Privacy Policy
                </Link>
              </p>
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-subtle">
            &copy; 2025 ConFuse. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  )
}

export default LoginForm
