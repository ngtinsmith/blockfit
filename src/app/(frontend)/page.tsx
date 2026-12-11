import Link from 'next/link'

import { buttonVariants } from '@/components/ui/button'
import { getCurrentUser } from '@/lib/auth'
import { WORKOUT_TYPES } from '@/lib/workout-types'

export default async function HomePage() {
  const user = await getCurrentUser()

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center gap-8 p-6 text-center">
      <div className="space-y-3">
        <h1 className="text-5xl font-bold tracking-tight">Blockfit</h1>
        <p className="text-lg text-neutral-600">
          A calendar for your workouts. Log what you did, see your week at a glance.
        </p>
      </div>

      <ul className="flex flex-wrap justify-center gap-2">
        {WORKOUT_TYPES.map((t) => (
          <li
            key={t.value}
            className="rounded-full px-3 py-1 text-sm font-medium text-white"
            style={{ backgroundColor: t.color }}
          >
            {t.label}
          </li>
        ))}
      </ul>

      <div className="flex gap-3">
        {user ? (
          <Link href="/calendar" className={buttonVariants({ size: 'lg' })}>
            Open calendar
          </Link>
        ) : (
          <>
            <Link href="/register" className={buttonVariants({ size: 'lg' })}>
              Get started
            </Link>
            <Link href="/login" className={buttonVariants({ size: 'lg', variant: 'outline' })}>
              Log in
            </Link>
          </>
        )}
      </div>
    </main>
  )
}
