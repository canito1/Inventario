'use client'

import { useState, useRef } from 'react'
import { Upload, X, Image as ImageIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import Image from 'next/image'

interface ImageUploadProps {
  value?: string
  onChange: (value: string) => void
  disabled?: boolean
  className?: string
}

export function ImageUpload({ value, onChange, disabled, className = '' }: ImageUploadProps) {
  const [isUploading, setIsUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!['image/png', 'image/jpeg'].includes(file.type)) {
      alert('Selecciona una imagen PNG o JPG')
      event.target.value = ''
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('El archivo es demasiado grande. Máximo 5MB permitido.')
      event.target.value = ''
      return
    }

    setIsUploading(true)

    const reader = new FileReader()
    reader.onload = (e) => {
      const result = e.target?.result
      if (typeof result === 'string') {
        onChange(result)
      } else {
        alert('No se pudo procesar la imagen')
      }
      setIsUploading(false)
      event.target.value = ''
    }
    reader.onerror = () => {
      alert('Error al leer el archivo')
      setIsUploading(false)
      event.target.value = ''
    }
    reader.readAsDataURL(file)
  }

  const handleRemove = () => {
    onChange('')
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

      {value ? (
        <Card className="relative">
          <CardContent className="p-4">
            <div className="relative aspect-square w-full max-w-[200px] mx-auto">
              <Image
                src={value}
                alt="Imagen del producto"
                fill
                className="object-cover rounded-md"
                unoptimized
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
                disabled={isUploading}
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
                  {isUploading ? 'Subiendo imagen...' : 'Subir imagen del producto'}
                </p>
                <p className="text-xs text-muted-foreground">
                  <span className="break-words">Haz clic para seleccionar una imagen</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  <span className="break-words">PNG, JPG, JPEG hasta 5MB</span>
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}