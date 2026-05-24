'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import { Menu, X, Heart, Bell, User, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/Button'
import { createClient } from '@/lib/supabase/client'
import type { User as SupabaseUser } from '@supabase/supabase-js'

const NAV_LINKS = [
  { href: '/buy',    label: 'Buy',    labelSw: 'Nunua'   },
  { href: '/rent',   label: 'Rent',   labelSw: 'Kodi'    },
  { href: '/agents', label: 'Agents', labelSw: 'Mawakala' },
]

interface HeaderProps {
  user: SupabaseUser | null
}

export function Header({ user }: HeaderProps) {
  const pathname  = usePathname()
  const router    = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.refresh()
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-white/90 backdrop-blur-md" style={{ borderColor: '#EDE8DF' }}>
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">

        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl text-white font-bold text-lg" style={{ background: '#2D6A4F' }}>
            N
          </div>
          <span className="text-xl font-display font-bold text-gray-900">
            Nyumba<span className="text-brand-600">.ke</span>
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map(link => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                'rounded-lg px-4 py-2 text-sm font-medium transition-colors',
                pathname.startsWith(link.href)
                  ? 'text-[#2D6A4F] bg-[#E8F3EC]'
                  : 'text-[#78716C] hover:bg-[#F5F0E8] hover:text-[#1C1917]'
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Right side */}
        <div className="flex items-center gap-2">
          {user ? (
            <>
              <Link href="/account/saved" className="hidden rounded-lg p-2 text-gray-500 hover:bg-gray-100 sm:block">
                <Heart className="h-5 w-5" />
              </Link>
              <button className="hidden rounded-lg p-2 text-gray-500 hover:bg-gray-100 sm:block">
                <Bell className="h-5 w-5" />
              </button>

              {/* User dropdown */}
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(v => !v)}
                  className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  <User className="h-4 w-4" />
                  <span className="hidden max-w-[120px] truncate sm:block">
                    {user.user_metadata?.full_name?.split(' ')[0] ?? 'Account'}
                  </span>
                  <ChevronDown className="h-3 w-3" />
                </button>
                {userMenuOpen && (
                  <div className="absolute right-0 top-full mt-1 w-52 rounded-xl border border-gray-100 bg-white py-1 shadow-lg">
                    <Link href="/dashboard"         className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-50" onClick={() => setUserMenuOpen(false)}>Dashboard</Link>
                    <Link href="/dashboard/listings" className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-50" onClick={() => setUserMenuOpen(false)}>My Listings</Link>
                    <Link href="/account"            className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-50" onClick={() => setUserMenuOpen(false)}>Profile</Link>
                    <hr className="my-1 border-gray-100" />
                    <button onClick={handleSignOut} className="flex w-full items-center px-4 py-2 text-sm text-red-600 hover:bg-red-50">
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost" size="sm">Log in</Button>
              </Link>
              <Link href="/register" className="hidden sm:block">
                <Button size="sm">List Property</Button>
              </Link>
            </>
          )}

          {/* Mobile hamburger */}
          <button
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 md:hidden"
            onClick={() => setMobileOpen(v => !v)}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="border-t border-gray-100 px-4 py-3 md:hidden">
          {NAV_LINKS.map(link => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                'block rounded-lg px-4 py-2.5 text-sm font-medium',
                pathname.startsWith(link.href)
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-gray-600 hover:bg-gray-50'
              )}
            >
              {link.label}
            </Link>
          ))}
          {!user && (
            <Link href="/register" onClick={() => setMobileOpen(false)}>
              <Button className="mt-3 w-full" size="sm">List your property</Button>
            </Link>
          )}
        </div>
      )}
    </header>
  )
}
