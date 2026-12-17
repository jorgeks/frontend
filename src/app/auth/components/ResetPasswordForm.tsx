'use client'

import { Logo } from '@/components/brand/Logo'

import { useState, useMemo } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Eye, EyeOff, Lock, ArrowRight, CheckCircle, AlertCircle } from 'lucide-react'
import Link from 'next/link'
import { apiClient, unwrapResponse } from '@/lib/api'
import { useRouter, useSearchParams } from 'next/navigation'


const calculatePasswordStrength = (password: string): { score: number; label: string; color: string } => {
  let score = 0
  
  
  if (password.length >= 8) score += 20
  if (password.length >= 12) score += 10
  
  
  if (/[a-z]/.test(password)) score += 20
  if (/[A-Z]/.test(password)) score += 20
  if (/[0-9]/.test(password)) score += 15
  if (/[^A-Za-z0-9]/.test(password)) score += 15
  
  
  if (score < 30) return { score, label: 'Very Weak', color: 'bg-destructive' }
  if (score < 50) return { score, label: 'Weak', color: 'bg-orange-500' }
  if (score < 70) return { score, label: 'Fair', color: 'bg-yellow-500' }
  if (score < 90) return { score, label: 'Good', color: 'bg-foreground' }
  return { score: 100, label: 'Strong', color: 'bg-success' }
}


const PasswordStrengthIndicator = ({ password }: { password: string }) => {
  const strength = useMemo(() => calculatePasswordStrength(password), [password])
  const filledDots = Math.ceil((strength.score / 100) * 10) 
  
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs text-subtle">Password Strength</span>
        {password && (
          <span className={`text-xs font-medium ${
            strength.score < 30 ? 'text-destructive' :
            strength.score < 50 ? 'text-orange-400' :
            strength.score < 70 ? 'text-yellow-400' :
            strength.score < 90 ? 'text-info' : 'text-success'
          }`}>
            {strength.label}
          </span>
        )}
      </div>
      <div className="flex space-x-1">
        {Array.from({ length: 10 }, (_, i) => (
          <div
            key={i}
            className={`h-1.5 w-6 rounded-full transition-all duration-300 ${
              i < filledDots && password
                ? strength.color
                : 'bg-secondary'
            }`}
          />
        ))}
      </div>
    </div>
  )
}

export function ResetPasswordForm() {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [isSuccess, setIsSuccess] = useState(false)
  
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get('token')

  
  if (!token && typeof window !== 'undefined') {
    router.push('/auth/forgot-password')
    return null
  }

  const validateForm = () => {
    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return false
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long')
      return false
    }
    return true
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!validateForm()) return

    setIsLoading(true)

    try {
      const resp = await apiClient.post('/api/auth/reset-password', {
        token,
        new_password: password,
      })

      const result = unwrapResponse<{ success?: boolean; error?: string; message?: string }>(resp) ?? resp
      if (result && (result as Record<string, unknown>)['success']) {
        setIsSuccess(true)
      } else {
        setError((result && (result as Record<string, unknown>)['error']) as string || (result && (result as Record<string, unknown>)['message']) as string || 'Failed to reset password')
      }
    } catch (err) {
      setError('Network error. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  if (isSuccess) {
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
              <div className="mx-auto w-16 h-16 bg-success/10 rounded-full flex items-center justify-center mb-4">
                <CheckCircle className="w-8 h-8 text-success" />
              </div>
              <CardTitle className="text-3xl font-bold text-foreground">Password Reset Successful</CardTitle>
              <CardDescription className="text-muted-foreground">
                Your password has been successfully updated
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6 text-center">
              <p className="text-muted-foreground">
                You can now sign in with your new password.
              </p>
              
              <Button
                onClick={() => router.push('/auth/login')}
                className="w-full h-12 font-medium group"
              >
                <div className="flex items-center justify-center space-x-2">
                  <span>Continue to Sign In</span>
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </div>
              </Button>
            </CardContent>
          </Card>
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
            <div className="mx-auto w-16 h-16 bg-secondary rounded-full flex items-center justify-center mb-4">
              <Lock className="w-8 h-8 text-foreground" />
            </div>
            <CardTitle className="text-3xl font-bold text-foreground">Reset Your Password</CardTitle>
            <CardDescription className="text-muted-foreground">
              Enter your new password below
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="p-4 text-sm text-destructive bg-destructive/[0.06] border border-destructive/20 rounded-xl flex items-start space-x-3">
                  <AlertCircle className="w-5 h-5 text-destructive mt-0.5 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}
              
              <div className="space-y-2">
                <Label htmlFor="password" className="text-foreground font-medium">New Password</Label>
                <div className="relative group">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-subtle h-5 w-5 group-focus-within:text-foreground transition-colors" />
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your new password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-11 pr-12 rounded-xl bg-card border-input text-foreground placeholder:text-muted-foreground focus-visible:ring-foreground/10 focus-visible:ring-offset-0 h-12"
                    required
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 text-subtle hover:text-foreground hover:bg-transparent"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </Button>
                </div>
                <PasswordStrengthIndicator password={password} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword" className="text-foreground font-medium">Confirm New Password</Label>
                <div className="relative group">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-subtle h-5 w-5 group-focus-within:text-foreground transition-colors" />
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Confirm your new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="pl-11 pr-12 rounded-xl bg-card border-input text-foreground placeholder:text-muted-foreground focus-visible:ring-foreground/10 focus-visible:ring-offset-0 h-12"
                    required
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 text-subtle hover:text-foreground hover:bg-transparent"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </Button>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full h-12 font-medium group mt-8"
                disabled={isLoading}
              >
                {isLoading ? (
                  <div className="flex items-center space-x-2">
                    <div className="w-5 h-5 border-2 border-current/30 border-t-current rounded-full animate-spin"></div>
                    <span>Resetting password...</span>
                  </div>
                ) : (
                  <div className="flex items-center justify-center space-x-2">
                    <span>Reset Password</span>
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </div>
                )}
              </Button>

              <div className="text-center">
                <Link 
                  href="/auth/login" 
                  className="text-subtle hover:text-foreground transition-colors hover:underline text-sm"
                >
                  Back to Sign In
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