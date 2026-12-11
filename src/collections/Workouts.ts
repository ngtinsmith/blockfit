import type { Access, CollectionConfig, Where } from 'payload'

import { WORKOUT_TYPES } from '@/lib/workout-types'

/** Admins see everything; regular users only see rows they own. */
const ownOrAdmin: Access = ({ req }) => {
  if (!req.user) return false
  if (req.user.role === 'admin') return true
  return { user: { equals: req.user.id } } as Where
}

export const Workouts: CollectionConfig = {
  slug: 'workouts',
  admin: {
    useAsTitle: 'type',
    defaultColumns: ['type', 'user', 'startAt', 'endAt'],
  },
  access: {
    create: ({ req }) => Boolean(req.user),
    read: ownOrAdmin,
    update: ownOrAdmin,
    delete: ownOrAdmin,
  },
  hooks: {
    beforeValidate: [
      ({ data, req, operation, originalDoc }) => {
        if (!data || !req.user) return data
        const isAdmin = req.user.role === 'admin'

        if (operation === 'create') {
          // Owner is always the logged-in user, never taken from the client
          // (admins may assign a workout to someone else from the admin panel).
          if (!isAdmin || !data.user) data.user = req.user.id
        }

        if (operation === 'update' && !isAdmin) {
          // Regular users can't hand a workout to somebody else.
          const owner = originalDoc?.user
          data.user = typeof owner === 'object' && owner !== null ? owner.id : owner
        }

        return data
      },
    ],
  },
  fields: [
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      index: true,
      admin: { position: 'sidebar' },
    },
    {
      name: 'type',
      type: 'select',
      required: true,
      options: WORKOUT_TYPES.map(({ label, value }) => ({ label, value })),
    },
    {
      name: 'startAt',
      type: 'date',
      required: true,
      index: true,
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'endAt',
      type: 'date',
      required: true,
      admin: { date: { pickerAppearance: 'dayAndTime' } },
      validate: (value, { siblingData }) => {
        const start = (siblingData as { startAt?: string })?.startAt
        if (value && start && new Date(value) <= new Date(start)) {
          return 'End time must be after start time'
        }
        return true
      },
    },
    {
      name: 'notes',
      type: 'textarea',
    },
  ],
}
