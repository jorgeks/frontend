'use client'

import { Logo } from '@/components/brand/Logo'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Mail, ArrowRight, ArrowLeft, CheckCircle } from 'lucide-react'
import Link from 'next/link'
import { apiClient, unwrapResponse } from '@/lib/api'

export function ForgotPasswordForm() {
  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      try {
        const resp = await apiClient.post('/api/auth/forgot-password', { email })
        const result = unwrapResponse<{ success?: boolean; error?: string; message?: string }>(resp) ?? resp
        if (result && (result as Record<string, unknown>)['success']) {
          setIsSubmitted(true)
        } else {
          setError((result && (result as Record<string, unknown>)['error']) as string || (result && (result as Record<string, unknown>)['message']) as string || '')
          setIsSubmitted(true)
        }
      } catch (err) {
        setError('Network error')
        setIsSubmitted(true)
      }
    } finally {
      setIsLoading(false)
    }
  }

  if (isSubmitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground relative overflow-hidden">
        {}
        <div className="absolute inset-0 hidden"></div>

        
        <div className="relative z-10 w-full max-w-md mx-4">
          {}
          <div className="text-center mb-8">
            <Link href="/" className="inline-flex items-center space-x-2 group">
<Logo markClassName="h-9" wordClassName="text-3xl" />
            </Link>
          </div>

          <Card className="rounded-2xl border border-border bg-card shadow-showcase">
            <CardHeader className="space-y-1 text-center pb-6">
              <div className="flex justify-center mb-4">
                <CheckCircle className="w-16 h-16 text-success" />
              </div>
              <CardTitle className="text-3xl font-bold text-foreground">Check your email</CardTitle>
              <CardDescription className="text-muted-foreground">
                We&apos;ve sent a password reset link to
              </CardDescription>
              <p className="text-brand-soft font-medium">{email}</p>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="text-center space-y-4">
                <p className="text-muted-foreground text-sm">
                  Didn&apos;t receive the email? Check your spam folder or try again.
                </p>
                
                <Button
                  onClick={() => setIsSubmitted(false)}
                  variant="outline"
                  className="w-full h-12 border-input text-foreground hover:bg-secondary"
                >
                  Try different email
                </Button>

                <Link href="/auth/login">
                  <Button
                    variant="ghost"
                    className="w-full h-12 text-muted-foreground hover:text-foreground hover:bg-transparent"
                  >
                    <ArrowLeft className="w-5 h-5 mr-2" />
                    Back to sign in
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          <div className="text-center mt-8">
            <p className="text-subtle text-sm">
              Password reset email powered by ConFuse
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background text-foreground relative overflow-hidden">
      {}
      <div className="absolute inset-0 hidden"></div>

      
      <div className="relative z-10 w-full max-w-md mx-4">
        {}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center space-x-2 group">
<Logo markClassName="h-9" wordClassName="text-3xl" />
          </Link>
        </div>

        <Card className="rounded-2xl border border-border bg-card shadow-showcase">
          <CardHeader className="space-y-1 text-center pb-6">
            <CardTitle className="text-3xl font-bold text-foreground">Reset your password</CardTitle>
            <CardDescription className="text-muted-foreground">
              Enter your email address and we&apos;ll send you a link to reset your password
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="p-4 text-sm text-destructive bg-destructive/[0.06] border border-destructive/20 rounded-xl">
                  {error}
                </div>
              )}
              
              <div className="space-y-2">
                <Label htmlFor="email" className="text-foreground font-medium">Email Address</Label>
                <div className="relative group">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-subtle h-5 w-5 group-focus-within:text-foreground transition-colors" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-11 rounded-xl bg-card border-input text-foreground placeholder:text-muted-foreground focus-visible:ring-foreground/10 focus-visible:ring-offset-0 h-12"
                    required
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="w-full h-12 font-medium group"
                disabled={isLoading}
              >
                {isLoading ? (
                  <div className="flex items-center space-x-2">
                    <div className="w-5 h-5 border-2 border-current/30 border-t-current rounded-full animate-spin"></div>
                    <span>Sending reset email...</span>
                  </div>
                ) : (
                  <div className="flex items-center justify-center space-x-2">
                    <span>Send reset email</span>
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </div>
                )}
              </Button>

              <div className="text-center">
                <Link href="/auth/login">
                  <Button
                    variant="ghost"
                    className="text-muted-foreground hover:text-foreground hover:bg-transparent"
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back to sign in
                  </Button>
                </Link>
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="text-center mt-8">
          <p className="text-subtle text-sm">
            Secure password reset powered by ConFuse
          </p>
        </div>
      </div>
    </div>
  )
}