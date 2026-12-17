import type { CollectionConfig, Where } from 'payload'

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'email',
  },
  auth: true,
  access: {
    // Only admins can open the Payload admin panel (/admin).
    admin: ({ req }) => req.user?.role === 'admin',
    // Public sign-up. The role is forced server-side in the hook below.
    create: () => true,
    // Users can only see and edit their own account; admins can see everyone.
    read: ({ req }) => {
      if (!req.user) return false
      if (req.user.role === 'admin') return true
      return { id: { equals: req.user.id } } as Where
    },
    update: ({ req }) => {
      if (!req.user) return false
      if (req.user.role === 'admin') return true
      return { id: { equals: req.user.id } } as Where
    },
    delete: ({ req }) => req.user?.role === 'admin',
  },
  hooks: {
    beforeValidate: [
      async ({ data, req, operation, originalDoc }) => {
        if (!data) return data

        if (operation === 'create') {
          // Whatever `role` the client sent is ignored, so nobody can sign up as admin.
          //  - ADMIN_EMAIL set: only that address becomes admin (use this in production).
          //  - Not set, outside production: the first account becomes admin (local dev).
          //  - Not set, in production: nobody becomes admin.
          const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
          if (adminEmail) {
            data.role = String(data.email ?? '').trim().toLowerCase() === adminEmail ? 'admin' : 'user'
          } else if (process.env.NODE_ENV !== 'production') {
            const { totalDocs } = await req.payload.count({ collection: 'users', req })
            data.role = totalDocs === 0 ? 'admin' : 'user'
          } else {
            data.role = 'user'
          }
        }

        if (operation === 'update' && req.user?.role !== 'admin') {
          // Non-admins can never change a role (including their own).
          data.role = originalDoc?.role ?? 'user'
        }

        return data
      },
    ],
  },
  fields: [
    // Email + password are added by `auth: true`.
    {
      name: 'role',
      type: 'select',
      options: [
        { label: 'User', value: 'user' },
        { label: 'Admin', value: 'admin' },
      ],
      defaultValue: 'user',
      required: true,
      saveToJWT: true,
      admin: { position: 'sidebar' },
    },
  ],
}
