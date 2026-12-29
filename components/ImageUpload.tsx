'use client'

import { useState, useRef, useEffect } from 'react'
import { Upload, X, Image as ImageIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

interface ImageUploadProps {
  value?: string
  onChange: (value: string) => void
  onFileSelect?: (file: File | null) => void
  disabled?: boolean
  className?: string
}

export function ImageUpload({ value, onChange, onFileSelect, disabled, className = '' }: ImageUploadProps) {
  const [previewUrl, setPreviewUrl] = useState<string>()
  const [errorMessage, setErrorMessage] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!['image/png', 'image/jpeg'].includes(file.type)) {
      setErrorMessage('El formato no es compatible. Selecciona una imagen PNG o JPG.')
      event.target.value = ''
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage('El archivo supera el límite de 5 MB.')
      event.target.value = ''
      return
    }

    setErrorMessage('')
    setPreviewUrl(URL.createObjectURL(file))
    onFileSelect?.(file)
    event.target.value = ''
  }

  const handleRemove = () => {
    setPreviewUrl(undefined)
    setErrorMessage('')
    onChange('')
    onFileSelect?.(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleClick = () => {
    if (!disabled) {
      fileInputRef.current?.click()
    }
  }

  return (
    <div className={className}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg"
        onChange={handleFileSelect}
        className="hidden"
        disabled={disabled}
      />

      {previewUrl || value ? (
        <Card className="relative">
          <CardContent className="p-4">
            <div className="relative aspect-square w-full max-w-[200px] mx-auto">
              <img
                src={previewUrl || value}
                alt="Imagen del producto"
                className="h-full w-full object-cover rounded-md"
              />
              {!disabled && (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="absolute -top-2 -right-2 h-6 w-6 rounded-full p-0"
                  onClick={handleRemove}
                >
                  <X className="h-3 w-3" />
                </Button>
              )}
            </div>
            {!disabled && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-2 h-auto min-h-9 w-full whitespace-normal px-3 py-2 text-center leading-tight"
                onClick={handleClick}
              >
                <Upload className="mr-2 h-4 w-4 shrink-0" />
                <span className="break-words">Cambiar imagen</span>
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card 
          className={`border-2 border-dashed cursor-pointer hover:border-primary/50 transition-colors ${
            disabled ? 'cursor-not-allowed opacity-50' : ''
          }`}
          onClick={handleClick}
        >
          <CardContent className="p-4 sm:p-6">
            <div className="flex flex-col items-center justify-center text-center">
              <div className="rounded-full bg-muted p-4 mb-4">
                <ImageIcon className="h-8 w-8 text-muted-foreground" />
              </div>
              <div className="space-y-2">
                <p className="text-sm font-medium break-words">
                  Subir imagen del producto
                </p>
                <p className="text-xs text-muted-foreground">
                  <span className="break-words">Haz clic para seleccionar una imagen</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  <span className="break-words">PNG, JPG, JPEG hasta 5MB</span>
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={(event) => {
                    event.stopPropagation()
                    handleClick()
                  }}
                  disabled={disabled}
                >
                  <Upload className="mr-2 h-4 w-4" />
                  Seleccionar imagen
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
      {errorMessage && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {errorMessage}
        </p>
      )}
    </div>
  )
}