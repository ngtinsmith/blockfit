'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

type Mode = 'login' | 'register'

async function readError(res: Response): Promise<string> {
  try {
    const json = await res.json()
    const first = json?.errors?.[0]
    return first?.data?.errors?.[0]?.message ?? first?.message ?? json?.message ?? 'Something went wrong'
  } catch {
    return 'Something went wrong'
  }
}

const post = (url: string, body: unknown) =>
  fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setPending(true)

    const form = new FormData(e.currentTarget)
    const email = String(form.get('email') ?? '').trim()
    const password = String(form.get('password') ?? '')

    try {
      if (mode === 'register') {
        const res = await post('/api/users', { email, password })
        if (!res.ok) throw new Error(await readError(res))
      }
      const res = await post('/api/users/login', { email, password })
      if (!res.ok) throw new Error(await readError(res))

      router.push('/calendar')
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
      setPending(false)
    }
  }

  const isLogin = mode === 'login'

  return (
    <form onSubmit={onSubmit} className="w-full max-w-sm space-y-5 rounded-xl border bg-white p-6 shadow-sm">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold">{isLogin ? 'Welcome back' : 'Create your account'}</h1>
        <p className="text-sm text-neutral-500">
          {isLogin ? 'Log in to see your workout calendar.' : 'Start logging workouts in under a minute.'}
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete={isLogin ? 'current-password' : 'new-password'}
          minLength={8}
          required
        />
        {!isLogin && <p className="text-xs text-neutral-500">At least 8 characters.</p>}
      </div>

      {error && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? 'Please wait…' : isLogin ? 'Log in' : 'Create account'}
      </Button>

      <p className="text-center text-sm text-neutral-500">
        {isLogin ? (
          <>
            No account?{' '}
            <Link href="/register" className="font-medium text-neutral-900 underline">
              Register
            </Link>
          </>
        ) : (
          <>
            Already registered?{' '}
            <Link href="/login" className="font-medium text-neutral-900 underline">
              Log in
            </Link>
          </>
        )}
      </p>
    </form>
  )
}
