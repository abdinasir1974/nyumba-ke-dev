import { redirect } from 'next/navigation'
import Link from 'next/link'
import { LayoutDashboard, Home, PlusCircle, MessageSquare, BarChart2, Settings } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { cn } from '@/lib/utils'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Dashboard' }

const NAV = [
  { href: '/dashboard',          icon: LayoutDashboard, label: 'Overview'    },
  { href: '/dashboard/listings', icon: Home,            label: 'My Listings' },
  { href: '/dashboard/new',      icon: PlusCircle,      label: 'Add Listing' },
  { href: '/dashboard/enquiries',icon: MessageSquare,   label: 'Enquiries'   },
  { href: '/dashboard/analytics',icon: BarChart2,       label: 'Analytics'   },
  { href: '/account',            icon: Settings,        label: 'Settings'    },
]

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/?auth=login&redirect=/dashboard')

  return (
    <div className="flex min-h-[calc(100vh-64px)]">
      {/* Sidebar */}
      <aside className="hidden w-56 shrink-0 border-r border-gray-200 bg-white lg:block">
        <div className="sticky top-16 p-4">
          <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wide text-gray-400">Dashboard</p>
          <nav className="space-y-1">
            {NAV.map(item => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                )}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </aside>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        <div className="container-page py-8">
          {children}
        </div>
      </div>
    </div>
  )
}
