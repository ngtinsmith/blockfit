'use client'

import { useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { WORKOUT_TYPES, type WorkoutTypeValue } from '@/lib/workout-types'
import type { Workout } from '@/payload-types'

export type DialogState =
  | null
  | { mode: 'new'; date: string }
  | { mode: 'edit'; workout: Workout }

const pad = (n: number) => String(n).padStart(2, '0')
const dateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const timeKey = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`

async function readError(res: Response): Promise<string> {
  try {
    const json = await res.json()
    const first = json?.errors?.[0]
    return first?.data?.errors?.[0]?.message ?? first?.message ?? 'Something went wrong'
  } catch {
    return 'Something went wrong'
  }
}

export function WorkoutDialog({
  state,
  onClose,
  onChanged,
}: {
  state: DialogState
  onClose: () => void
  onChanged: () => void
}) {
  return (
    <Dialog open={state !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        {/* Keyed so the form re-initialises every time a different day/workout opens. */}
        {state && (
          <WorkoutForm
            key={state.mode === 'edit' ? state.workout.id : state.date}
            state={state}
            onClose={onClose}
            onChanged={onChanged}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function WorkoutForm({
  state,
  onClose,
  onChanged,
}: {
  state: NonNullable<DialogState>
  onClose: () => void
  onChanged: () => void
}) {
  const editing = state.mode === 'edit' ? state.workout : null

  const [type, setType] = useState<WorkoutTypeValue>((editing?.type as WorkoutTypeValue) ?? 'hiit')
  const [date, setDate] = useState(editing ? dateKey(new Date(editing.startAt)) : (state as { date: string }).date)
  const [start, setStart] = useState(editing ? timeKey(new Date(editing.startAt)) : '07:00')
  const [end, setEnd] = useState(editing ? timeKey(new Date(editing.endAt)) : '08:00')
  const [notes, setNotes] = useState(editing?.notes ?? '')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    // Local date + time -> UTC ISO string (so the calendar is correct in any timezone).
    const startAt = new Date(`${date}T${start}`)
    const endAt = new Date(`${date}T${end}`)
    if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) return setError('Pick a valid date and time')
    if (endAt <= startAt) return setError('End time must be after start time')

    setPending(true)
    try {
      const res = await fetch(editing ? `/api/workouts/${editing.id}` : '/api/workouts', {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, startAt: startAt.toISOString(), endAt: endAt.toISOString(), notes }),
      })
      if (!res.ok) throw new Error(await readError(res))
      onChanged()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
      setPending(false)
    }
  }

  async function remove() {
    if (!editing || !window.confirm('Delete this workout?')) return
    setPending(true)
    try {
      const res = await fetch(`/api/workouts/${editing.id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error(await readError(res))
      onChanged()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
      setPending(false)
    }
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <DialogHeader>
        <DialogTitle>{editing ? 'Edit workout' : 'Add workout'}</DialogTitle>
      </DialogHeader>

      <div className="space-y-2">
        <Label>Type</Label>
        <div className="grid grid-cols-2 gap-2">
          {WORKOUT_TYPES.map((t) => {
            const active = t.value === type
            return (
              <button
                key={t.value}
                type="button"
                aria-pressed={active}
                onClick={() => setType(t.value)}
                className="rounded-lg border px-3 py-2 text-left text-sm font-medium transition"
                style={
                  active
                    ? { backgroundColor: t.color, borderColor: t.color, color: 'white' }
                    : { borderColor: t.color, color: t.color }
                }
              >
                {t.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="space-y-1">
          <Label htmlFor="w-date">Date</Label>
          <Input id="w-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </div>
        <div className="space-y-1">
          <Label htmlFor="w-start">Start</Label>
          <Input id="w-start" type="time" value={start} onChange={(e) => setStart(e.target.value)} required />
        </div>
        <div className="space-y-1">
          <Label htmlFor="w-end">End</Label>
          <Input id="w-end" type="time" value={end} onChange={(e) => setEnd(e.target.value)} required />
        </div>
      </div>

      <div className="space-y-1">
        <Label htmlFor="w-notes">Notes</Label>
        <Textarea id="w-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
      </div>

      {error && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <DialogFooter>
        {editing && (
          <Button type="button" variant="destructive" onClick={remove} disabled={pending} className="sm:mr-auto">
            Delete
          </Button>
        )}
        <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? 'Saving…' : 'Save'}
        </Button>
      </DialogFooter>
    </form>
  )
}
