'use client'

import { useEffect, useRef, useState } from 'react'
import { Upload } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { itemsService, ItemImageTarget } from '@/lib/items'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

type UploadStatus =
  | 'ready'
  | 'uploading'
  | 'uploaded'
  | 'existing'
  | 'missing'
  | 'duplicate'
  | 'ambiguous'
  | 'invalid'
  | 'failed'

interface ImageFileEntry {
  id: string
  file: File
  previewUrl?: string
  product?: ItemImageTarget
  status: UploadStatus
  message?: string
}

interface BulkProductImageUploadDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

const normalizeName = (name: string) => name
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[<>:"\/\\|?*\u0000-\u001f]/g, '')
  .trim()
  .replace(/\s+/g, ' ')
  .toLowerCase()

const statusLabels: Record<UploadStatus, string> = {
  ready: 'Listo para cargar',
  uploading: 'Cargando...',
  uploaded: 'Cargada',
  existing: 'Ya tiene imagen; se omitirá',
  missing: 'No coincide con ningún producto',
  duplicate: 'Archivo duplicado para ese nombre',
  ambiguous: 'Hay varios productos con ese nombre',
  invalid: 'Formato no válido o supera 5 MB',
  failed: 'Error al cargar',
}

export function BulkProductImageUploadDialog({
  open,
  onOpenChange,
  onSuccess,
}: BulkProductImageUploadDialogProps) {
  const { toast } = useToast()
  const [targets, setTargets] = useState<ItemImageTarget[]>([])
  const [targetsLoading, setTargetsLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [entries, setEntries] = useState<ImageFileEntry[]>([])
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const previewUrls = useRef<string[]>([])

  const clearPreviews = () => {
    previewUrls.current.forEach((url) => URL.revokeObjectURL(url))
    previewUrls.current = []
  }

  useEffect(() => () => {
    clearPreviews()
  }, [])

  useEffect(() => {
    if (!open) return

    let active = true
    setEntries([])
    setLoadError('')
    setTargetsLoading(true)

    itemsService.getImageUploadTargets()
      .then((items) => {
        if (active) setTargets(items)
      })
      .catch((error) => {
        if (active) {
          setLoadError(
            error.response?.data?.message || 'No se pudieron cargar los productos.'
          )
        }
      })
      .finally(() => {
        if (active) setTargetsLoading(false)
      })

    return () => {
      active = false
    }
  }, [open])

  const handleOpenChange = (nextOpen: boolean) => {
    if (uploading && !nextOpen) return
    if (!nextOpen) {
      clearPreviews()
      setEntries([])
    }
    onOpenChange(nextOpen)
  }

  const handleFilesSelected = (event: React.ChangeEvent<HTMLInputElement>) => {
    clearPreviews()
    const files = Array.from(event.target.files || [])
    event.target.value = ''

    const fileInfo = files.map((file) => {
      const extensionIndex = file.name.lastIndexOf('.')
      const extension = extensionIndex > 0
        ? file.name.slice(extensionIndex + 1).toLowerCase()
        : ''
      const stem = extensionIndex > 0 ? file.name.slice(0, extensionIndex) : ''
      const mimeValid = !file.type || ['image/png', 'image/jpeg'].includes(file.type)
      const valid = ['png', 'jpg', 'jpeg'].includes(extension)
        && mimeValid
        && file.size <= 5 * 1024 * 1024
      return { file, stem, valid }
    })
    const fileNameCounts = new Map<string, number>()
    fileInfo.filter((info) => info.valid).forEach(({ stem }) => {
      const key = normalizeName(stem)
      if (key) fileNameCounts.set(key, (fileNameCounts.get(key) || 0) + 1)
    })

    const productsByName = new Map<string, ItemImageTarget[]>()
    targets.forEach((product) => {
      const key = normalizeName(product.name)
      productsByName.set(key, [...(productsByName.get(key) || []), product])
    })

    const nextEntries = fileInfo.map(({ file, stem, valid }, index): ImageFileEntry => {
      const id = `${file.name}-${index}`
      const previewUrl = valid ? URL.createObjectURL(file) : undefined
      if (previewUrl) previewUrls.current.push(previewUrl)

      if (!valid) {
        return { id, file, previewUrl, status: 'invalid' }
      }

      const key = normalizeName(stem)
      if (fileNameCounts.get(key) !== 1) {
        return { id, file, previewUrl, status: 'duplicate' }
      }

      const matches = productsByName.get(key) || []
      if (matches.length === 0) {
        return { id, file, previewUrl, status: 'missing' }
      }
      if (matches.length > 1) {
        return { id, file, previewUrl, status: 'ambiguous' }
      }
      if (matches[0].hasImage) {
        return { id, file, previewUrl, product: matches[0], status: 'existing' }
      }

      return { id, file, previewUrl, product: matches[0], status: 'ready' }
    })

    setEntries(nextEntries)
  }

  const handleUpload = async () => {
    const pending = entries.filter(
      (entry) => entry.status === 'ready' || entry.status === 'failed'
    )
    if (pending.length === 0) return

    setUploading(true)
    let succeeded = 0

    for (const entry of pending) {
      if (!entry.product) continue

      setEntries((current) => current.map((candidate) =>
        candidate.id === entry.id ? { ...candidate, status: 'uploading', message: undefined } : candidate
      ))

      try {
        await itemsService.uploadImage(entry.product._id, entry.file)
        succeeded += 1
        setEntries((current) => current.map((candidate) =>
          candidate.id === entry.id ? { ...candidate, status: 'uploaded' } : candidate
        ))
      } catch (error: any) {
        setEntries((current) => current.map((candidate) =>
          candidate.id === entry.id
            ? {
                ...candidate,
                status: 'failed',
                message: error.response?.data?.message || error.message || 'Error al cargar la imagen'
              }
            : candidate
        ))
      }
    }

    setUploading(false)
    if (succeeded > 0) onSuccess()

    const failed = pending.length - succeeded
    toast({
      title: failed === 0 ? 'Carga finalizada' : 'Carga incompleta',
      description: failed === 0
        ? `${succeeded} imagen(es) cargada(s).`
        : `${succeeded} cargada(s), ${failed} con error. Puedes reintentar las fallidas.`,
      variant: failed === 0 ? 'default' : 'destructive',
    })

    if (failed === 0) handleOpenChange(false)
  }

  const uploadableCount = entries.filter(
    (entry) => entry.status === 'ready' || entry.status === 'failed'
  ).length

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Carga masiva de imágenes</DialogTitle>
          <DialogDescription>
            El nombre de cada archivo (sin extensión) debe coincidir con el nombre del producto.
            No importa la acentuación ni el uso de mayúsculas; los símbolos no permitidos en
            nombres de archivo de Windows se ignoran.
            Se aceptan PNG y JPG de hasta 5 MB. Los productos que ya tienen imagen se omiten.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg"
            multiple
            className="hidden"
            onChange={handleFilesSelected}
            disabled={targetsLoading || !!loadError || uploading}
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              disabled={targetsLoading || !!loadError || uploading}
            >
              <Upload className="h-4 w-4" />
              Seleccionar imágenes
            </Button>
            <span className="text-sm text-muted-foreground">
              {targetsLoading
                ? 'Cargando productos...'
                : `${targets.length} productos disponibles`}
            </span>
          </div>

          {loadError && <p className="text-sm text-destructive">{loadError}</p>}

          {entries.length > 0 && (
            <div className="max-h-[45vh] space-y-2 overflow-y-auto rounded-md border p-2">
              {entries.map((entry) => (
                <div key={entry.id} className="flex items-center gap-3 rounded-md p-2">
                  {entry.previewUrl && (
                    <img
                      src={entry.previewUrl}
                      alt=""
                      className="h-12 w-12 shrink-0 rounded object-cover"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{entry.file.name}</p>
                    <p className={`text-xs ${entry.status === 'failed' ? 'text-destructive' : 'text-muted-foreground'}`}>
                      {entry.message || statusLabels[entry.status]}
                      {entry.product ? ` · ${entry.product.name}` : ''}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            onClick={handleUpload}
            disabled={uploading || uploadableCount === 0}
          >
            {uploading ? 'Cargando...' : `Cargar ${uploadableCount} imagen(es)`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
