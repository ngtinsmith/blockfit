'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'

import { Button } from '@/components/ui/button'

const LINKS = [
  { href: '/calendar', label: 'Calendar' },
  { href: '/dashboard', label: 'Dashboard' },
]

export function AppHeader({ email }: { email: string }) {
  const router = useRouter()
  const pathname = usePathname()

  async function logout() {
    await fetch('/api/users/logout', { method: 'POST' })
    router.push('/login')
    router.refresh()
  }

  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-6">
        <Link href="/" className="text-2xl font-bold tracking-tight">
          Blockfit
        </Link>
        <nav className="flex gap-4 text-sm">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={pathname === l.href ? 'page' : undefined}
              className={
                pathname === l.href ? 'font-semibold text-neutral-900' : 'text-neutral-500 hover:text-neutral-900'
              }
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="flex items-center gap-3 text-sm text-neutral-600">
        <span className="hidden sm:inline">{email}</span>
        <Button variant="outline" size="sm" onClick={logout}>
          Log out
        </Button>
      </div>
    </header>
  )
}
