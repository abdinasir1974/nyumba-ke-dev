'use client'

import { useState, useEffect, useCallback } from 'react'
import Map, { Marker, Popup, NavigationControl } from 'react-map-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { MAPBOX_TOKEN, MAP_STYLE } from '@/lib/mapbox/config'

function distKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLng = (lng2 - lng1) * Math.PI / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

interface ServicePlace {
  id: string
  name: string
  term: string
  groupId: string
  lat: number
  lng: number
  dist: number
}

interface CategoryGroup {
  id: string
  label: string
  color: string
  emoji: string
  term: string
}

const GROUPS: CategoryGroup[] = [
  { id: 'education', label: 'School',     color: '#3B82F6', emoji: '🏫', term: 'school' },
  { id: 'health',    label: 'Hospital',   color: '#EF4444', emoji: '🏥', term: 'hospital' },
  { id: 'shopping',  label: 'Shopping',   color: '#F59E0B', emoji: '🛍️', term: 'shopping_mall' },
  { id: 'worship',   label: 'Church',     color: '#8B5CF6', emoji: '⛪', term: 'church' },
  { id: 'transit',   label: 'Bus',        color: '#06B6D4', emoji: '🚌', term: 'bus_station' },
  { id: 'food',      label: 'Restaurant', color: '#F97316', emoji: '🍽️', term: 'restaurant' },
]

const GROUP_BY_ID = Object.fromEntries(GROUPS.map(g => [g.id, g]))

interface Props {
  lat: number
  lng: number
}

export default function UnifiedMap({ lat, lng }: Props) {
  const [services, setServices] = useState<ServicePlace[]>([])
  const [loading, setLoading] = useState(true)
  const [activeGroups, setActiveGroups] = useState<Set<string>>(
    () => new Set(GROUPS.map(g => g.id))
  )
  const [selected, setSelected] = useState<ServicePlace | null>(null)

  useEffect(() => {
    if (!MAPBOX_TOKEN) { setLoading(false); return }
    let cancelled = false

    async function fetchAll() {
      setLoading(true)
      const seen = new Set<string>()
      const all: ServicePlace[] = []

      await Promise.allSettled(
        GROUPS.map(async group => {
          try {
            const url =
              `https://api.mapbox.com/geocoding/v5/mapbox.places/` +
              `${encodeURIComponent(group.term)}.json` +
              `?proximity=${lng},${lat}&types=poi&limit=10` +
              `&access_token=${MAPBOX_TOKEN}`
            const res = await fetch(url)
            if (!res.ok) return
            const json = await res.json()
            for (const f of (json.features ?? [])) {
              if (!f.center || f.center.length < 2) continue
              if (seen.has(f.id)) continue
              const [fLng, fLat] = f.center as [number, number]
              const d = distKm(lat, lng, fLat, fLng)
              if (d > 5) continue
              seen.add(f.id)
              all.push({
                id: f.id,
                name: (f.text as string) ?? (f.place_name as string),
                term: group.term,
                groupId: group.id,
                lat: fLat,
                lng: fLng,
                dist: d,
              })
            }
          } catch {
            // skip individual failed fetches silently
          }
        })
      )

      if (!cancelled) {
        setServices(all.sort((a, b) => a.dist - b.dist))
        setLoading(false)
      }
    }

    fetchAll()
    return () => { cancelled = true }
  }, [lat, lng])

  const toggleGroup = useCallback((id: string) => {
    setActiveGroups(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }, [])

  const visible = services.filter(s => activeGroups.has(s.groupId))

  function fmtDist(d: number) {
    return d < 1 ? `${Math.round(d * 1000)} m` : `${d.toFixed(1)} km`
  }

  return (
    <>
      <style>{`
        @keyframes pulse-diamond {
          0%, 100% { box-shadow: 0 0 0 0 rgba(22,163,74,0.55), 0 2px 6px rgba(0,0,0,0.4); }
          50%       { box-shadow: 0 0 0 9px rgba(22,163,74,0),  0 2px 6px rgba(0,0,0,0.4); }
        }
        .unified-map-property-pin { animation: pulse-diamond 2s ease-in-out infinite; }
      `}</style>

      <div className="overflow-hidden rounded-2xl border border-gray-200">

        {/* Layer toggles — above the map, not overlaid */}
        <div className="flex flex-wrap gap-2 border-b border-gray-100 bg-gray-50 p-3">
          {GROUPS.map(g => {
            const active = activeGroups.has(g.id)
            const count = services.filter(s => s.groupId === g.id).length
            return (
              <button
                key={g.id}
                onClick={() => toggleGroup(g.id)}
                style={active ? { backgroundColor: g.color, borderColor: g.color } : {}}
                className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? 'text-white'
                    : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                }`}
              >
                <span>{g.emoji}</span>
                {g.label}
                {count > 0 && (
                  <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    active ? 'bg-white/25 text-white' : 'bg-gray-100 text-gray-500'
                  }`}>
                    {count}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {/* Map + sidebar in one row, single map instance */}
        <div className="flex" style={{ height: 520 }}>

          {/* Map — fills remaining width */}
          <div className="relative flex-1">
            {!MAPBOX_TOKEN ? (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-100 text-sm text-gray-500">
                Mapbox token not configured
              </div>
            ) : (
              <Map
                initialViewState={{ latitude: lat, longitude: lng, zoom: 14 }}
                mapStyle={MAP_STYLE}
                mapboxAccessToken={MAPBOX_TOKEN}
                style={{ width: '100%', height: '100%' }}
                onClick={() => setSelected(null)}
              >
                <NavigationControl position="top-right" />

                {/* Property marker — pulsing green diamond */}
                <Marker latitude={lat} longitude={lng} anchor="center">
                  <div
                    title="This property"
                    className="unified-map-property-pin"
                    style={{
                      width: 18,
                      height: 18,
                      background: '#16a34a',
                      transform: 'rotate(45deg)',
                      border: '2.5px solid white',
                      borderRadius: 2,
                    }}
                  />
                </Marker>

                {/* Nearby service markers */}
                {visible.map(s => {
                  const g = GROUP_BY_ID[s.groupId]
                  return (
                    <Marker
                      key={s.id}
                      latitude={s.lat}
                      longitude={s.lng}
                      anchor="center"
                      onClick={e => { e.originalEvent.stopPropagation(); setSelected(s) }}
                    >
                      <div
                        style={{
                          width: 13,
                          height: 13,
                          background: g.color,
                          borderRadius: '50%',
                          border: '2px solid white',
                          boxShadow: '0 1px 4px rgba(0,0,0,0.35)',
                          cursor: 'pointer',
                          outline: selected?.id === s.id ? `3px solid ${g.color}` : undefined,
                          outlineOffset: 2,
                        }}
                      />
                    </Marker>
                  )
                })}

                {/* Info popup */}
                {selected && (
                  <Popup
                    latitude={selected.lat}
                    longitude={selected.lng}
                    anchor="bottom"
                    onClose={() => setSelected(null)}
                    closeButton={false}
                    maxWidth="210px"
                  >
                    <div className="p-2.5 text-sm">
                      <p className="font-semibold leading-tight text-gray-900">{selected.name}</p>
                      <p className="mt-0.5 text-xs capitalize text-gray-500">
                        {selected.term.replace(/_/g, ' ')}
                      </p>
                      <p
                        className="mt-1 text-xs font-medium"
                        style={{ color: GROUP_BY_ID[selected.groupId].color }}
                      >
                        {fmtDist(selected.dist)} away
                      </p>
                    </div>
                  </Popup>
                )}
              </Map>
            )}

            {/* Spinner overlay while fetching */}
            {loading && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-white/60">
                <div className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm text-gray-600 shadow">
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600" />
                  Loading nearby services…
                </div>
              </div>
            )}
          </div>

          {/* Scrollable nearby list */}
          <div className="flex w-60 flex-col border-l border-gray-100">
            <div className="border-b border-gray-100 px-3 py-2.5">
              <p className="text-xs font-semibold text-gray-700">Nearby</p>
              <p className="text-[11px] text-gray-400">
                {loading ? 'Searching…' : `${visible.length} within 5 km`}
              </p>
            </div>

            <ul className="flex-1 overflow-y-auto">
              {visible.length === 0 && !loading && (
                <li className="p-4 text-center text-xs text-gray-400">
                  No services found in visible categories
                </li>
              )}
              {visible.map(s => {
                const g = GROUP_BY_ID[s.groupId]
                return (
                  <li
                    key={s.id}
                    onClick={() => setSelected(s)}
                    className={`flex cursor-pointer items-start gap-2 border-b border-gray-50 px-3 py-2.5 transition-colors hover:bg-gray-50 ${
                      selected?.id === s.id ? 'bg-gray-50' : ''
                    }`}
                  >
                    <div
                      className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ background: g.color }}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium leading-tight text-gray-800">
                        {s.name}
                      </p>
                      <p className="mt-0.5 text-[10px] capitalize text-gray-400">
                        {s.term.replace(/_/g, ' ')} · {fmtDist(s.dist)}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      </div>
    </>
  )
}
