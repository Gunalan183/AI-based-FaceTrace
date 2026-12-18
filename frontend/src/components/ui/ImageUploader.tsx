import { useRef, useState } from 'react'
import { Upload, X, ImageIcon } from 'lucide-react'

export function ImageUploader({
  label = 'Upload photograph',
  onFileSelect,
  accept = 'image/jpeg,image/png',
}: {
  label?: string
  onFileSelect?: (file: File) => void
  accept?: string
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleFile = (file: File) => {
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setError('Only JPEG and PNG images are accepted.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('File must be smaller than 5 MB.')
      return
    }
    setError(null)
    setPreview(URL.createObjectURL(file))
    onFileSelect?.(file)
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) handleFile(f)
        }}
      />
      {preview ? (
        <div className="relative inline-block">
          <img src={preview} alt="Preview" className="h-40 w-40 object-cover rounded-xl border border-slate-200" />
          <button
            type="button"
            onClick={() => {
              setPreview(null)
              if (inputRef.current) inputRef.current.value = ''
            }}
            className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full p-1 hover:bg-red-700"
          >
            <X size={14} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex flex-col items-center justify-center gap-2 h-44 w-full max-w-sm rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/60 text-slate-600 hover:border-blue-500 hover:text-blue-600 hover:bg-blue-50/50 transition-colors"
        >
          <span className="p-3 rounded-2xl bg-white border border-slate-200 shadow-sm">
            <ImageIcon size={26} className="text-blue-500" />
          </span>
          <span className="text-sm font-semibold flex items-center gap-1.5">
            <Upload size={14} /> {label}
          </span>
          <span className="text-xs font-medium text-slate-500">JPEG or PNG, max 5 MB</span>
        </button>
      )}
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  )
}
