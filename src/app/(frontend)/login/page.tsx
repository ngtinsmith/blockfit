import { redirect } from 'next/navigation'

import { AuthForm } from '@/components/auth-form'
import { getCurrentUser } from '@/lib/auth'

export const metadata = { title: 'Log in · Blockfit' }

export default async function LoginPage() {
  if (await getCurrentUser()) redirect('/calendar')

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <AuthForm mode="login" />
    </main>
  )
}
