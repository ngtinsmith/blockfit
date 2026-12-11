import { redirect } from 'next/navigation'

import { AuthForm } from '@/components/auth-form'
import { getCurrentUser } from '@/lib/auth'

export const metadata = { title: 'Register · Blockfit' }

export default async function RegisterPage() {
  if (await getCurrentUser()) redirect('/calendar')

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <AuthForm mode="register" />
    </main>
  )
}
