/**
 * Predefined workout types. Single source of truth for the Payload `select`
 * options AND the colors used by the calendar/dashboard UI.
 */
export const WORKOUT_TYPES = [
  { value: 'hiit', label: 'HIIT', description: 'Full body, minimal equipment', color: '#ef4444' },
  { value: 'treadmill', label: 'Treadmill', description: 'Walking or running', color: '#3b82f6' },
  { value: 'cycling', label: 'Cycling', description: 'Indoor or outdoor', color: '#22c55e' },
  { value: 'weights', label: 'Weight training', description: 'Strength work', color: '#a855f7' },
] as const

export type WorkoutTypeValue = (typeof WORKOUT_TYPES)[number]['value']

export const WORKOUT_TYPE_MAP = Object.fromEntries(WORKOUT_TYPES.map((t) => [t.value, t])) as Record<
  WorkoutTypeValue,
  (typeof WORKOUT_TYPES)[number]
>
