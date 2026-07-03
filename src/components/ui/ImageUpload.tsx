'use client'

import { useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import toast from 'react-hot-toast'

const BUCKET = 'property-images'
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/avif']
const MAX_BYTES = 50 * 1024 * 1024 // 50 MB — matches bucket file_size_limit
const MAX_IMAGES = 15

interface ImageUploadProps {
  /** Current image URLs. First entry is treated as the cover image. */
  value: string[]
  onChange: (urls: string[]) => void
  /** Auth user id — used as the storage path prefix so the delete RLS policy matches. */
  userId: string
}

export function ImageUpload({ value, onChange, userId }: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return

    const selected = Array.from(files)
    const room = MAX_IMAGES - value.length
    if (room <= 0) {
      toast.error(`You can upload up to ${MAX_IMAGES} images`)
      return
    }
    const batch = selected.slice(0, room)
    if (selected.length > room) {
      toast.error(`Only ${room} more image${room === 1 ? '' : 's'} allowed — extra files skipped`)
    }

    setUploading(true)
    const supabase = createClient()
    const uploaded: string[] = []

    for (const file of batch) {
      if (!ACCEPTED.includes(file.type)) {
        toast.error(`${file.name}: unsupported format`)
        continue
      }
      if (file.size > MAX_BYTES) {
        toast.error(`${file.name}: exceeds 50 MB`)
        continue
      }

      const ext = file.name.split('.').pop()?.toLowerCase() ?? 'jpg'
      const path = `${userId}/${crypto.randomUUID()}.${ext}`

      const { error } = await supabase.storage
        .from(BUCKET)
        .upload(path, file, { cacheControl: '3600', upsert: false })

      if (error) {
        toast.error(`${file.name}: ${error.message}`)
        continue
      }

      const { data } = supabase.storage.from(BUCKET).getPublicUrl(path)
      uploaded.push(data.publicUrl)
    }

    if (uploaded.length) {
      onChange([...value, ...uploaded])
      toast.success(`${uploaded.length} image${uploaded.length === 1 ? '' : 's'} uploaded`)
    }
    setUploading(false)
    if (inputRef.current) inputRef.current.value = ''
  }

  async function removeAt(index: number) {
    const url = value[index]
    onChange(value.filter((_, i) => i !== index))

    // Best-effort delete from storage. Path is everything after the bucket name.
    const marker = `/${BUCKET}/`
    const idx = url.indexOf(marker)
    if (idx !== -1) {
      const path = url.slice(idx + marker.length)
      const supabase = createClient()
      await supabase.storage.from(BUCKET).remove([path])
    }
  }

  function makeCover(index: number) {
    if (index === 0) return
    const next = [...value]
    const [picked] = next.splice(index, 1)
    next.unshift(picked)
    onChange(next)
  }

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED.join(',')}
        multiple
        hidden
        onChange={e => handleFiles(e.target.files)}
      />

      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {value.map((url, i) => (
          <div
            key={url}
            className="group relative aspect-square overflow-hidden rounded-lg border border-gray-200 bg-gray-50"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt={`Property image ${i + 1}`} className="h-full w-full object-cover" />

            {i === 0 && (
              <span className="absolute left-1.5 top-1.5 rounded bg-brand-600 px-1.5 py-0.5 text-[10px] font-medium text-white">
                Cover
              </span>
            )}

            <div className="absolute inset-x-0 bottom-0 flex justify-between gap-1 bg-gradient-to-t from-black/60 to-transparent p-1.5 opacity-0 transition-opacity group-hover:opacity-100">
              {i !== 0 && (
                <button
                  type="button"
                  onClick={() => makeCover(i)}
                  className="rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-medium text-gray-700 hover:bg-white"
                >
                  Make cover
                </button>
              )}
              <button
                type="button"
                onClick={() => removeAt(i)}
                className="ml-auto rounded bg-red-600/90 px-1.5 py-0.5 text-[10px] font-medium text-white hover:bg-red-600"
              >
                Remove
              </button>
            </div>
          </div>
        ))}

        {value.length < MAX_IMAGES && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className={cn(
              'flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-gray-300 text-gray-400 transition-colors',
              'hover:border-brand-400 hover:text-brand-500 disabled:pointer-events-none disabled:opacity-60'
            )}
          >
            {uploading ? (
              <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
              </svg>
            ) : (
              <>
                <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                <span className="text-xs font-medium">Add photos</span>
              </>
            )}
          </button>
        )}
      </div>

      <p className="text-xs text-gray-400">
        JPEG, PNG, WebP or AVIF — up to 50 MB each, {MAX_IMAGES} max. The first image is used as the cover.
      </p>
    </div>
  )
}
