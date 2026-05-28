import { createClient } from '@/lib/supabase/server'
import Image from 'next/image'
import Link from 'next/link'
import { Shield, Star, MapPin, Phone } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { PROPERTY_TYPE_LABELS } from '@/lib/constants/kenya'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title:       'Find Property Agents in Kenya',
  description: 'Connect with verified property agents across all 47 counties of Kenya.',
}

export default async function AgentsPage() {
  const supabase = await createClient()

  const { data: agents } = await supabase
    .from('agents')
    .select(`
      *,
      profile:profiles!user_id(full_name, avatar_url, phone_number),
      _count:properties(count)
    `)
    .order('rating', { ascending: false })
    .limit(50)

  return (
    <div className="container-page py-10">
      <div className="mb-8 text-center">
        <h1 className="section-heading">Find a Property Agent</h1>
        <p className="mt-2 text-gray-500">
          Connect with verified, licensed agents across all 47 counties of Kenya.
        </p>
      </div>

      {agents && agents.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {agents.map(agent => {
            const profile = agent.profile as { full_name?: string; avatar_url?: string; phone_number?: string }
            const name    = profile?.full_name ?? 'Agent'

            return (
              <Link
                key={agent.id}
                href={`/agents/${agent.id}`}
                className="card p-5 transition-shadow hover:shadow-md flex flex-col gap-3"
              >
                {/* Avatar */}
                <div className="flex items-center gap-3">
                  {profile?.avatar_url ? (
                    <Image src={profile.avatar_url} alt={name} width={48} height={48} className="rounded-full object-cover" />
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-brand-700 font-bold text-xl">
                      {name[0]}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-900 truncate">{name}</p>
                    {agent.agency_name && <p className="text-xs text-gray-500 truncate">{agent.agency_name}</p>}
                  </div>
                </div>

                {/* Verified + rating */}
                <div className="flex items-center gap-2 flex-wrap">
                  {agent.verified && <Badge variant="verified"><Shield className="h-3 w-3 mr-1" />Verified</Badge>}
                  {agent.rating > 0 && (
                    <span className="flex items-center gap-0.5 text-xs text-savanna-700">
                      <Star className="h-3 w-3 fill-savanna-500 text-savanna-500" />
                      {agent.rating.toFixed(1)} ({agent.review_count})
                    </span>
                  )}
                </div>

                {/* Specialisations */}
                {agent.specializations?.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {agent.specializations.slice(0, 3).map((s: string) => (
                      <span key={s} className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                        {PROPERTY_TYPE_LABELS[s as keyof typeof PROPERTY_TYPE_LABELS]?.en ?? s}
                      </span>
                    ))}
                  </div>
                )}

                {/* Contact */}
                {profile?.phone_number && (
                  <div className="flex items-center gap-1.5 text-xs text-gray-500">
                    <Phone className="h-3.5 w-3.5" />
                    <span>{profile.phone_number}</span>
                  </div>
                )}
              </Link>
            )
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 py-24 text-center">
          <p className="text-gray-500">No agents registered yet.</p>
        </div>
      )}
    </div>
  )
}
