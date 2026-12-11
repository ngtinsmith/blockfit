'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'

import { AppHeader } from '@/components/app-header'
import { WORKOUT_TYPES } from '@/lib/workout-types'
import type { Workout } from '@/payload-types'

const DAY = 24 * 60 * 60 * 1000
const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const minutesOf = (w: Workout) => Math.max(0, Math.round((+new Date(w.endAt) - +new Date(w.startAt)) / 60000))

const formatDuration = (minutes: number) => {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return h ? (m ? `${h}h ${m}m` : `${h}h`) : `${m}m`
}

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

type Summary = {
  count: number
  minutes: number
  activeDays: number
  byType: Record<string, { count: number; minutes: number }>
}

function summarize(workouts: Workout[], from: Date, to: Date): Summary {
  const byType: Summary['byType'] = {}
  const days = new Set<string>()
  let count = 0
  let minutes = 0
  for (const w of workouts) {
    const start = new Date(w.startAt)
    if (start < from || start >= to) continue
    const m = minutesOf(w)
    count += 1
    minutes += m
    days.add(startOfDay(start).toDateString())
    const cur = byType[w.type] ?? { count: 0, minutes: 0 }
    byType[w.type] = { count: cur.count + 1, minutes: cur.minutes + m }
  }
  return { count, minutes, activeDays: days.size, byType }
}

export function Dashboard({ email }: { email: string }) {
  const router = useRouter()
  const [workouts, setWorkouts] = useState<Workout[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Week = Sunday..Saturday (same as the calendar). Month = calendar month. All in local time.
  const periods = useMemo(() => {
    const now = new Date()
    const today = startOfDay(now)
    const weekStart = new Date(today.getTime() - today.getDay() * DAY)
    const weekEnd = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + 7)
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1)
    return { today, weekStart, weekEnd, monthStart, monthEnd }
  }, [])

  useEffect(() => {
    const from = new Date(Math.min(+periods.weekStart, +periods.monthStart))
    const to = new Date(Math.max(+periods.weekEnd, +periods.monthEnd))
    const params = new URLSearchParams({
      depth: '0',
      limit: '1000',
      sort: 'startAt',
      'where[startAt][greater_than_equal]': from.toISOString(),
      'where[startAt][less_than]': to.toISOString(),
    })
    fetch(`/api/workouts?${params}`)
      .then(async (res) => {
        if (res.status === 401 || res.status === 403) return router.push('/login')
        if (!res.ok) throw new Error('Could not load workouts')
        setWorkouts((await res.json()).docs as Workout[])
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load workouts'))
  }, [periods, router])

  const week = useMemo(
    () => (workouts ? summarize(workouts, periods.weekStart, periods.weekEnd) : null),
    [workouts, periods],
  )
  const month = useMemo(
    () => (workouts ? summarize(workouts, periods.monthStart, periods.monthEnd) : null),
    [workouts, periods],
  )

  // Minutes per day (stacked by type) for the current week.
  const weekDays = useMemo(() => {
    return DAY_LABELS.map((label, i) => {
      const day = new Date(periods.weekStart.getFullYear(), periods.weekStart.getMonth(), periods.weekStart.getDate() + i)
      const next = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1)
      const parts = WORKOUT_TYPES.map((t) => ({
        ...t,
        minutes: (workouts ?? [])
          .filter((w) => w.type === t.value && new Date(w.startAt) >= day && new Date(w.startAt) < next)
          .reduce((n, w) => n + minutesOf(w), 0),
      })).filter((p) => p.minutes > 0)
      return { label, day, parts, total: parts.reduce((n, p) => n + p.minutes, 0) }
    })
  }, [workouts, periods])

  const maxDay = Math.max(60, ...weekDays.map((d) => d.total))
  const monthLabel = periods.monthStart.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
  const weekLabel = `${periods.weekStart.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – ${new Date(
    +periods.weekEnd - DAY,
  ).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <AppHeader email={email} />

      {error && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {!workouts && !error && <p className="text-sm text-neutral-500">Loading…</p>}

      {week && month && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <StatCard title="This week" subtitle={weekLabel} summary={week} />
            <StatCard title="This month" subtitle={monthLabel} summary={month} />
          </div>

          <section className="rounded-xl border bg-white p-4 shadow-sm sm:p-6">
            <h2 className="mb-4 font-semibold">Minutes per day · this week</h2>
            <div className="flex h-48 items-end gap-2 sm:gap-4">
              {weekDays.map((d) => {
                const isToday = +d.day === +periods.today
                return (
                  <div key={d.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                    <span className="text-xs text-neutral-500">{d.total ? formatDuration(d.total) : ''}</span>
                    <div
                      className="flex w-full max-w-14 flex-col-reverse overflow-hidden rounded-t-md"
                      style={{ height: `${(d.total / maxDay) * 100}%` }}
                      title={d.parts.map((p) => `${p.label}: ${formatDuration(p.minutes)}`).join(', ')}
                    >
                      {d.parts.map((p) => (
                        <div key={p.value} style={{ backgroundColor: p.color, flexGrow: p.minutes }} />
                      ))}
                    </div>
                    <span className={isToday ? 'text-xs font-semibold' : 'text-xs text-neutral-500'}>{d.label}</span>
                  </div>
                )
              })}
            </div>
            <Legend />
          </section>
        </>
      )}
    </div>
  )
}

function StatCard({ title, subtitle, summary }: { title: string; subtitle: string; summary: Summary }) {
  const max = Math.max(1, ...Object.values(summary.byType).map((t) => t.minutes))
  return (
    <section className="space-y-4 rounded-xl border bg-white p-4 shadow-sm sm:p-6">
      <div>
        <h2 className="font-semibold">{title}</h2>
        <p className="text-sm text-neutral-500">{subtitle}</p>
      </div>

      <dl className="grid grid-cols-3 gap-2 text-center">
        <Metric label="Workouts" value={String(summary.count)} />
        <Metric label="Total time" value={summary.minutes ? formatDuration(summary.minutes) : '0m'} />
        <Metric label="Active days" value={String(summary.activeDays)} />
      </dl>

      <ul className="space-y-2">
        {WORKOUT_TYPES.map((t) => {
          const stat = summary.byType[t.value]
          return (
            <li key={t.value} className="space-y-1">
              <div className="flex justify-between text-sm">
                <span className="font-medium">{t.label}</span>
                <span className="text-neutral-500">
                  {stat ? `${stat.count} · ${formatDuration(stat.minutes)}` : '—'}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-neutral-100">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${stat ? (stat.minutes / max) * 100 : 0}%`, backgroundColor: t.color }}
                />
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-neutral-50 p-3">
      <dd className="text-xl font-semibold">{value}</dd>
      <dt className="text-xs text-neutral-500">{label}</dt>
    </div>
  )
}

function Legend() {
  return (
    <ul className="mt-4 flex flex-wrap gap-3 text-xs text-neutral-600">
      {WORKOUT_TYPES.map((t) => (
        <li key={t.value} className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full" style={{ backgroundColor: t.color }} />
          {t.label}
        </li>
      ))}
    </ul>
  )
}
