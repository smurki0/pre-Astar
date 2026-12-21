'use client'

import * as React from 'react'
import { Upload, X, Image as ImageIcon, Loader2, Link, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { useToast } from '@/hooks/use-toast'
import { uploadImage, cleanupUploadedImages } from '@/lib/upload-image'
import { MAX_PRODUCT_IMAGES } from '@/lib/constants'

const RASTER_FOLDERS = new Set(['products', 'banners', 'categories'])
const MAX_FILE_BYTES = 25 * 1024 * 1024

/** Arabic, folder-aware file validation shared by single/multi uploaders. */
function validateImageFile(file: File, folder: string): string | null {
  const name = file.name.toLowerCase()
  if (file.type === 'image/heic' || file.type === 'image/heif' || /\.(heic|heif)$/.test(name)) {
    return 'صور HEIC/HEIF غير مدعومة. حوّلي الصورة إلى JPG أو PNG ثم ارفعيها.'
  }
  if (!file.type.startsWith('image/')) return 'الرجاء اختيار ملف صورة صالح'
  if (RASTER_FOLDERS.has(folder) && (file.type === 'image/svg+xml' || file.type.includes('icon') || /\.(svg|ico)$/.test(name))) {
    return 'صور SVG وICO غير مدعومة هنا. استخدمي JPG أو PNG أو WEBP.'
  }
  if (file.size > MAX_FILE_BYTES) return 'حجم الملف كبير جداً (الحد الأقصى 25 ميجابايت)'
  return null
}

function isAnimated(file: File): boolean {
  return file.type === 'image/gif' || file.type === 'image/webp'
}

function validateImageUrl(raw: string, folder: string): string | null {
  const url = raw.trim()
  if (!url) return 'الرجاء إدخال رابط الصورة'
  if (/\s/.test(url)) return 'رابط الصورة غير صالح'
  if (url.startsWith('/') && !url.startsWith('//')) {
    // local path allowed
  } else {
    try {
      const parsed = new URL(url)
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return 'رابط الصورة يجب أن يبدأ بـ https://'
      }
    } catch {
      return 'الرجاء إدخال رابط صحيح يبدأ بـ https://'
    }
  }
  if (RASTER_FOLDERS.has(folder) && /\.(svg|ico)(\?|#|$)/i.test(url)) {
    return 'روابط SVG وICO غير مدعومة هنا. استخدمي JPG أو PNG أو WEBP.'
  }
  return null
}

interface ImageUploaderProps {
  value?: string
  onChange: (url: string) => void
  folder?: string
  className?: string
  placeholder?: string
  /** Delete this session's unsaved uploads when the form closes (server skips referenced files). */
  cleanupOnUnmount?: boolean
}

export function ImageUploader({
  value,
  onChange,
  folder = 'general',
  className,
  placeholder = 'Upload image',
  cleanupOnUnmount = false,
}: ImageUploaderProps) {
  const { toast } = useToast()
  const [uploading, setUploading] = React.useState(false)
  const [dragOver, setDragOver] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const sessionUploads = React.useRef<string[]>([])

  React.useEffect(() => {
    if (!cleanupOnUnmount) return
    const uploads = sessionUploads
    return () => { void cleanupUploadedImages(uploads.current) }
  }, [cleanupOnUnmount])

  const handleUpload = async (file: File) => {
    const invalid = validateImageFile(file, folder)
    if (invalid) { setError(invalid); return }
    setUploading(true)
    setError(null)
    try {
      const previous = value
      const url = await uploadImage(file, folder)
      sessionUploads.current.push(url)
      onChange(url)
      if (previous && sessionUploads.current.includes(previous)) {
        sessionUploads.current = sessionUploads.current.filter(u => u !== previous)
        void cleanupUploadedImages([previous])
      }
      toast({
        title: 'تم الرفع',
        description: isAnimated(file)
          ? 'تم رفع الصورة. ملحوظة: قد تظهر الصور المتحركة كصورة ثابتة في بعض الأماكن.'
          : 'تم رفع الصورة بنجاح',
      })
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'فشل رفع الصورة'
      setError(errorMessage)
      toast({ title: 'خطأ في الرفع', description: errorMessage, variant: 'destructive' })
    } finally {
      setUploading(false)
    }
  }

  const handleRemove = () => {
    if (value && sessionUploads.current.includes(value)) {
      sessionUploads.current = sessionUploads.current.filter(u => u !== value)
      void cleanupUploadedImages([value])
    }
    onChange('')
    setError(null)
  }

  return (
    <div className={cn('relative', className)}>
      {value ? (
        <div className="relative group">
          <div className="relative w-full h-40 rounded-lg overflow-hidden border border-gray-200 bg-gray-50">
            <img
              src={value}
              alt="الصورة المرفوعة"
              className="w-full h-full object-cover"
              onError={(e) => { e.currentTarget.src = '/placeholder-product.png' }}
            />
          </div>
          <Button
            type="button"
            variant="destructive"
            size="icon"
            aria-label="حذف الصورة"
            className="absolute top-2 left-2 h-8 w-8 opacity-90 hover:opacity-100 transition-opacity"
            onClick={handleRemove}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      ) : (
        <div
          className={cn(
            'w-full h-40 rounded-lg border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-colors',
            dragOver ? 'border-primary bg-primary/10' : 'border-gray-300 hover:border-gray-400 bg-gray-50 hover:bg-gray-100'
          )}
          onClick={() => inputRef.current?.click()}
          onDrop={(e) => {
            e.preventDefault(); setDragOver(false)
            const file = e.dataTransfer.files?.[0]
            if (file) void handleUpload(file)
          }}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
        >
          {uploading ? (
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="h-8 w-8 text-primary animate-spin" />
              <span className="text-sm text-gray-500">جاري الرفع...</span>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <div className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center">
                <Upload className="h-6 w-6 text-gray-400" />
              </div>
              <span className="text-sm text-gray-500">{placeholder}</span>
              <span className="text-xs text-gray-400">أو اسحب وأفلت الصورة هنا</span>
            </div>
          )}
        </div>
      )}
      {error && (
        <div className="flex items-center gap-2 mt-2 text-red-500 text-sm">
          <AlertCircle className="h-4 w-4" />
          <span>{error}</span>
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept={RASTER_FOLDERS.has(folder) ? 'image/jpeg,image/png,image/webp,image/gif' : 'image/*'}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) void handleUpload(file)
          e.target.value = ''
        }}
        disabled={uploading}
      />
    </div>
  )
}

interface MultiImageUploaderProps {
  value: { url: string; alt?: string }[]
  onChange: (images: { url: string; alt?: string }[]) => void
  folder?: string
  maxImages?: number
  cleanupOnUnmount?: boolean
  /** Reports upload start/end so the form can block saving mid-upload. */
  onUploadingChange?: (uploading: boolean) => void
}

export function MultiImageUploader({
  value,
  onChange,
  folder = 'products',
  maxImages = MAX_PRODUCT_IMAGES,
  cleanupOnUnmount = false,
  onUploadingChange,
}: MultiImageUploaderProps) {
  const { toast } = useToast()
  const [uploading, setUploading] = React.useState(false)
  const [dragOver, setDragOver] = React.useState(false)
  const [addMode, setAddMode] = React.useState<'upload' | 'url'>('upload')
  const [urlInput, setUrlInput] = React.useState('')
  const [urlError, setUrlError] = React.useState('')
  // Latest value/onChange refs: concurrent uploads never overwrite each other.
  const valueRef = React.useRef(value)
  const onChangeRef = React.useRef(onChange)
  React.useEffect(() => { valueRef.current = value }, [value])
  React.useEffect(() => { onChangeRef.current = onChange }, [onChange])
  const sessionUploads = React.useRef<string[]>([])

  React.useEffect(() => {
    if (!cleanupOnUnmount) return
    const uploads = sessionUploads
    return () => { void cleanupUploadedImages(uploads.current) }
  }, [cleanupOnUnmount])

  const appendImages = (urls: string[]) => {
    const current = valueRef.current
    const room = Math.max(0, maxImages - current.length)
    const accepted = urls.filter(u => !current.some(img => img.url === u)).slice(0, room)
    if (accepted.length > 0) {
      const next = [...current, ...accepted.map(url => ({ url }))]
      valueRef.current = next
      onChangeRef.current(next)
    }
    return accepted.length
  }

  const handleUploadFiles = async (files: File[]) => {
    if (files.length === 0) return
    const room = maxImages - valueRef.current.length
    if (room <= 0) {
      toast({ title: 'تنبيه', description: `الحد الأقصى ${maxImages} صور`, variant: 'destructive' })
      return
    }
    const selected = files.slice(0, room)
    const skipped = files.length - selected.length
    setUploading(true)
    onUploadingChange?.(true)
    let added = 0
    const failures: string[] = []
    let animated = false
    // Sequential: preserves selection order and avoids state races.
    // Each image is appended to form state as soon as ITS upload finishes,
    // not after the whole batch — a save/tab-switch mid-batch can no longer
    // silently drop the images that already uploaded.
    for (const file of selected) {
      const invalid = validateImageFile(file, folder)
      if (invalid) { failures.push(`${file.name}: ${invalid}`); continue }
      try {
        const url = await uploadImage(file, folder)
        sessionUploads.current.push(url)
        added += appendImages([url])
        if (isAnimated(file)) animated = true
      } catch (err) {
        failures.push(`${file.name}: ${err instanceof Error ? err.message : 'فشل الرفع'}`)
      }
    }
    setUploading(false)
    onUploadingChange?.(false)
    if (added > 0) {
      toast({
        title: 'تم الرفع',
        description: `تم رفع ${added} صورة بنجاح${animated ? '. ملحوظة: قد تظهر الصور المتحركة كصورة ثابتة في بعض الأماكن.' : ''}`,
      })
    }
    if (skipped > 0) {
      toast({ title: 'تنبيه', description: `تم تخطي ${skipped} صورة لتجاوز الحد الأقصى ${maxImages}`, variant: 'destructive' })
    }
    if (failures.length > 0) {
      toast({ title: 'بعض الصور لم تُرفع', description: failures.slice(0, 3).join(' • '), variant: 'destructive' })
    }
  }

  const handleAddUrl = () => {
    const trimmedUrl = urlInput.trim()
    const invalid = validateImageUrl(trimmedUrl, folder)
    if (invalid) { setUrlError(invalid); return }
    if (valueRef.current.length >= maxImages) { setUrlError(`الحد الأقصى ${maxImages} صور`); return }
    if (valueRef.current.some(img => img.url === trimmedUrl)) { setUrlError('هذه الصورة موجودة بالفعل'); return }
    appendImages([trimmedUrl])
    setUrlInput('')
    setUrlError('')
    toast({ title: 'تمت الإضافة', description: 'تمت إضافة الصورة بنجاح' })
  }

  const handleRemove = (index: number) => {
    const removed = valueRef.current[index]
    const next = valueRef.current.filter((_, i) => i !== index)
    valueRef.current = next
    onChangeRef.current(next)
    if (removed && sessionUploads.current.includes(removed.url)) {
      sessionUploads.current = sessionUploads.current.filter(u => u !== removed.url)
      void cleanupUploadedImages([removed.url])
    }
  }

  const handleMove = (from: number, to: number) => {
    const current = valueRef.current
    if (to < 0 || to >= current.length) return
    const next = [...current]
    const [removed] = next.splice(from, 1)
    next.splice(to, 0, removed)
    valueRef.current = next
    onChangeRef.current(next)
  }

  return (
    <div className="space-y-4">
      {value.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {value.map((img, index) => (
            <div key={`${img.url}-${index}`} className="relative group">
              <div className="relative aspect-square rounded-lg overflow-hidden border border-gray-200 bg-gray-50">
                    <img
                  src={img.url}
                  alt={img.alt || `صورة ${index + 1}`}
                  className="w-full h-full object-cover"
                  onError={(e) => { e.currentTarget.src = '/placeholder-product.png' }}
                />
                {index === 0 && (
                  <span className="absolute bottom-1 right-1 bg-primary text-white text-xs px-2 py-0.5 rounded">الرئيسية</span>
                )}
              </div>
              <div className="absolute top-1 left-1 flex gap-1 opacity-90 hover:opacity-100 transition-opacity">
                <Button type="button" variant="secondary" size="icon" className="h-7 w-7 bg-white/90 hover:bg-white"
                  onClick={() => handleMove(index, index - 1)} disabled={index === 0}
                  title="تحريك لليسار" aria-label={`تحريك الصورة ${index + 1} لليسار`}>←</Button>
                <Button type="button" variant="secondary" size="icon" className="h-7 w-7 bg-white/90 hover:bg-white"
                  onClick={() => handleMove(index, index + 1)} disabled={index === value.length - 1}
                  title="تحريك لليمين" aria-label={`تحريك الصورة ${index + 1} لليمين`}>→</Button>
              </div>
              <Button type="button" variant="destructive" size="icon"
                className="absolute top-1 right-1 h-7 w-7 opacity-90 hover:opacity-100 transition-opacity"
                onClick={() => handleRemove(index)} title="حذف" aria-label={`حذف الصورة ${index + 1}`}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {value.length < maxImages && (
        <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
          <div className="flex gap-2 mb-4">
            <Button type="button" variant={addMode === 'upload' ? 'default' : 'outline'} size="sm"
              onClick={() => setAddMode('upload')}
              className={cn('flex-1', addMode === 'upload' ? 'bg-primary hover:bg-primary/90' : '')}>
              <Upload className="h-4 w-4 ml-2" />رفع صور
            </Button>
            <Button type="button" variant={addMode === 'url' ? 'default' : 'outline'} size="sm"
              onClick={() => setAddMode('url')}
              className={cn('flex-1', addMode === 'url' ? 'bg-primary hover:bg-primary/90' : '')}>
              <Link className="h-4 w-4 ml-2" />رابط صورة
            </Button>
          </div>

          {addMode === 'upload' && (
            <label
              className={cn(
                'w-full h-24 rounded-lg border-2 border-dashed bg-white flex flex-col items-center justify-center cursor-pointer transition-colors',
                dragOver ? 'border-primary bg-primary/10' : 'border-gray-300 hover:border-gray-400 hover:bg-gray-50'
              )}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault(); setDragOver(false)
                void handleUploadFiles(Array.from(e.dataTransfer.files))
              }}
            >
              {uploading ? (
                <div className="flex items-center gap-2">
                  <Loader2 className="h-5 w-5 text-primary animate-spin" />
                  <span className="text-sm text-gray-500">جاري الرفع...</span>
                </div>
              ) : (
                <>
                  <ImageIcon className="h-6 w-6 text-gray-400" />
                  <span className="text-sm text-gray-500 mt-1">اضغط لاختيار صور أو اسحب وأفلت</span>
                  <span className="text-xs text-gray-400">PNG, JPG, WEBP — يمكن اختيار أكثر من صورة، والكبيرة تُضغط تلقائياً</span>
                </>
              )}
              <input
                type="file"
                multiple
                accept={RASTER_FOLDERS.has(folder) ? 'image/jpeg,image/png,image/webp,image/gif' : 'image/*'}
                className="hidden"
                onChange={(e) => {
                  void handleUploadFiles(Array.from(e.target.files ?? []))
                  e.target.value = ''
                }}
                disabled={uploading}
              />
            </label>
          )}

          {addMode === 'url' && (
            <div className="space-y-2">
              <div className="flex gap-2">
                <Input
                  type="url"
                  placeholder="https://example.com/image.jpg"
                  value={urlInput}
                  onChange={(e) => { setUrlInput(e.target.value); if (urlError) setUrlError('') }}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddUrl() } }}
                  className={cn('flex-1', urlError && 'border-red-500')}
                  dir="ltr"
                />
                <Button type="button" onClick={handleAddUrl} className="bg-primary hover:bg-primary/90">إضافة</Button>
              </div>
              {urlError && (
                <p className="text-xs text-red-500 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />{urlError}
                </p>
              )}
              <p className="text-xs text-gray-400">أدخل رابط الصورة المباشر (مثل: https://example.com/image.jpg)</p>
            </div>
          )}
        </div>
      )}

      <p className="text-xs text-gray-500">{value.length} / {maxImages} صور • الصورة الأولى هي الصورة الرئيسية</p>
    </div>
  )
}

export default ImageUploader
