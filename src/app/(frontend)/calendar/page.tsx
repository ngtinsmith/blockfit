import { redirect } from 'next/navigation'

import { WorkoutCalendar } from '@/components/calendar/workout-calendar'
import { getCurrentUser } from '@/lib/auth'

export const metadata = { title: 'Calendar · Blockfit' }

export default async function CalendarPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  return <WorkoutCalendar email={user.email} />
}
