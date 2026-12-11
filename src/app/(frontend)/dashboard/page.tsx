import { redirect } from 'next/navigation'

import { Dashboard } from '@/components/dashboard/dashboard'
import { getCurrentUser } from '@/lib/auth'

export const metadata = { title: 'Dashboard · Blockfit' }

export default async function DashboardPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  return <Dashboard email={user.email} />
}
