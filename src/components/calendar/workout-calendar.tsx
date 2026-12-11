'use client'

import type { DatesSetArg, EventClickArg, EventDropArg } from '@fullcalendar/core'
import dayGridPlugin from '@fullcalendar/daygrid'
import interactionPlugin, { type DateClickArg, type EventResizeDoneArg } from '@fullcalendar/interaction'
import FullCalendar from '@fullcalendar/react'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'

import { AppHeader } from '@/components/app-header'
import { Button } from '@/components/ui/button'
import { WORKOUT_TYPES, WORKOUT_TYPE_MAP, type WorkoutTypeValue } from '@/lib/workout-types'
import type { Workout } from '@/payload-types'

import { WorkoutDialog, type DialogState } from './workout-dialog'

type Range = { start: Date; end: Date; monthStart: Date; monthEnd: Date }

const formatDuration = (minutes: number) => {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return h ? (m ? `${h}h ${m}m` : `${h}h`) : `${m}m`
}

export function WorkoutCalendar({ email }: { email: string }) {
  const router = useRouter()
  const calendarRef = useRef<FullCalendar>(null)

  const [range, setRange] = useState<Range | null>(null)
  const [workouts, setWorkouts] = useState<Workout[]>([])
  const [error, setError] = useState<string | null>(null)
  const [dialog, setDialog] = useState<DialogState>(null)
  const [title, setTitle] = useState('')

  // Bump to re-fetch after a workout is created, edited, moved or deleted.
  const [version, setVersion] = useState(0)
  const reload = () => setVersion((v) => v + 1)

  // Fetch in the browser so the visible range uses the user's own timezone.
  useEffect(() => {
    if (!range) return
    let stale = false
    const params = new URLSearchParams({
      depth: '0',
      limit: '500',
      sort: 'startAt',
      'where[startAt][greater_than_equal]': range.start.toISOString(),
      'where[startAt][less_than]': range.end.toISOString(),
    })
    fetch(`/api/workouts?${params}`)
      .then(async (res) => {
        if (res.status === 401 || res.status === 403) return router.push('/login')
        if (!res.ok) throw new Error('Could not load workouts')
        const json = await res.json()
        if (!stale) {
          setWorkouts(json.docs as Workout[])
          setError(null)
        }
      })
      .catch((err) => {
        if (!stale) setError(err instanceof Error ? err.message : 'Could not load workouts')
      })
    return () => {
      stale = true
    }
  }, [range, version, router])

  const events = useMemo(
    () =>
      workouts.map((w) => {
        const t = WORKOUT_TYPE_MAP[w.type as WorkoutTypeValue]
        return {
          id: String(w.id),
          title: t?.label ?? w.type,
          start: w.startAt,
          end: w.endAt,
          backgroundColor: t?.color,
          borderColor: t?.color,
        }
      }),
    [workouts],
  )

  // Totals for the month being viewed (not the padding days from adjacent months).
  const totals = useMemo(() => {
    const byType = new Map<string, { count: number; minutes: number }>()
    for (const w of workouts) {
      const start = new Date(w.startAt)
      if (range && (start < range.monthStart || start >= range.monthEnd)) continue
      const minutes = Math.round((new Date(w.endAt).getTime() - start.getTime()) / 60000)
      const cur = byType.get(w.type) ?? { count: 0, minutes: 0 }
      byType.set(w.type, { count: cur.count + 1, minutes: cur.minutes + minutes })
    }
    const all = [...byType.values()]
    return {
      byType,
      count: all.reduce((n, x) => n + x.count, 0),
      minutes: all.reduce((n, x) => n + x.minutes, 0),
    }
  }, [workouts, range])

  function onDatesSet(arg: DatesSetArg) {
    setTitle(arg.view.title)
    setRange({
      start: arg.start,
      end: arg.end,
      monthStart: arg.view.currentStart,
      monthEnd: arg.view.currentEnd,
    })
  }

  function onDateClick(arg: DateClickArg) {
    setDialog({ mode: 'new', date: arg.dateStr.slice(0, 10) })
  }

  function onEventClick(arg: EventClickArg) {
    const workout = workouts.find((w) => String(w.id) === arg.event.id)
    if (workout) setDialog({ mode: 'edit', workout })
  }

  // Drag to another day / resize: persist, and snap back if the server says no.
  async function persistMove(arg: EventDropArg | EventResizeDoneArg) {
    const { event } = arg
    if (!event.start || !event.end) return arg.revert()
    const res = await fetch(`/api/workouts/${event.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ startAt: event.start.toISOString(), endAt: event.end.toISOString() }),
    })
    if (!res.ok) {
      arg.revert()
      setError('Could not move that workout')
    } else {
      reload()
    }
  }

  const api = () => calendarRef.current?.getApi()

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-4 sm:p-6">
      <AppHeader email={email} />

      <section aria-label="Monthly summary" className="space-y-2">
        <p className="text-sm text-neutral-600">
          {title || 'This month'}:{' '}
          <strong className="text-neutral-900">
            {totals.count} workout{totals.count === 1 ? '' : 's'}
          </strong>
          {totals.count > 0 && <> · {formatDuration(totals.minutes)} total</>}
        </p>
        <ul className="flex flex-wrap gap-2">
          {WORKOUT_TYPES.map((t) => {
            const stat = totals.byType.get(t.value)
            return (
              <li
                key={t.value}
                className="flex items-center gap-2 rounded-full border bg-white px-3 py-1 text-sm"
                title={t.description}
              >
                <span className="size-2.5 rounded-full" style={{ backgroundColor: t.color }} />
                <span className="font-medium">{t.label}</span>
                <span className="text-neutral-500">
                  {stat ? `${stat.count} · ${formatDuration(stat.minutes)}` : '—'}
                </span>
              </li>
            )
          })}
        </ul>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{title}</h2>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => api()?.today()}>
            Today
          </Button>
          <Button variant="outline" size="sm" aria-label="Previous month" onClick={() => api()?.prev()}>
            ←
          </Button>
          <Button variant="outline" size="sm" aria-label="Next month" onClick={() => api()?.next()}>
            →
          </Button>
          <Button
            size="sm"
            onClick={() => {
              const d = new Date()
              const pad = (n: number) => String(n).padStart(2, '0')
              setDialog({ mode: 'new', date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` })
            }}
          >
            + Add workout
          </Button>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="blockfit-calendar rounded-xl border bg-white p-2 shadow-sm sm:p-4">
        <FullCalendar
          ref={calendarRef}
          plugins={[dayGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          headerToolbar={false}
          height="auto"
          fixedWeekCount={false}
          dayMaxEvents={3}
          editable
          events={events}
          datesSet={onDatesSet}
          dateClick={onDateClick}
          eventClick={onEventClick}
          eventDrop={persistMove}
          eventResize={persistMove}
          eventTimeFormat={{ hour: 'numeric', minute: '2-digit', meridiem: 'short' }}
        />
      </div>

      <WorkoutDialog state={dialog} onClose={() => setDialog(null)} onChanged={reload} />
    </div>
  )
}
