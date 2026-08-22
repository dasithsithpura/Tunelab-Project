"use client"

import { useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Upload, Music, CheckCircle2, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

interface KaraokeUploadProps {
  onFileSelect: (file: File) => Promise<void>
  isLoaded: boolean
  isLoading?: boolean
  duration: number
  fileName?: string
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, "0")}`
}

export function KaraokeUpload({
  onFileSelect,
  isLoaded,
  isLoading = false,
  duration,
  fileName,
}: KaraokeUploadProps) {
  const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      await onFileSelect(file)
    }
  }, [onFileSelect])

  const handleDrop = useCallback(async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file && (file.type.startsWith("audio/") || file.name.match(/\.(mp3|wav|ogg|m4a)$/i))) {
      await onFileSelect(file)
    }
  }, [onFileSelect])

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
  }, [])

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Music className="h-4 w-4 text-primary" />
          Karaoke Track
        </CardTitle>
        <CardDescription>
          Upload an instrumental track to sing along with
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoaded ? (
          <div className="flex items-center gap-3 p-4 rounded-lg bg-primary/5 border border-primary/20">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <CheckCircle2 className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-foreground truncate">
                {fileName || "Track loaded"}
              </p>
              <p className="text-sm text-muted-foreground">
                Duration: {formatDuration(duration)}
              </p>
            </div>
            <label>
              <input
                type="file"
                accept="audio/*"
                onChange={handleFileChange}
                className="sr-only"
              />
              <Button variant="outline" size="sm" asChild>
                <span className="cursor-pointer">Change</span>
              </Button>
            </label>
          </div>
        ) : (
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            className={cn(
              "flex flex-col items-center justify-center p-8 rounded-lg border-2 border-dashed transition-colors",
              isLoading 
                ? "border-primary/50 bg-primary/5" 
                : "border-border hover:border-primary/50 hover:bg-muted/50"
            )}
          >
            {isLoading ? (
              <>
                <Loader2 className="h-10 w-10 text-primary animate-spin mb-3" />
                <p className="text-sm text-muted-foreground">Loading audio...</p>
              </>
            ) : (
              <>
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted mb-3">
                  <Upload className="h-6 w-6 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium text-foreground mb-1">
                  Drop your audio file here
                </p>
                <p className="text-xs text-muted-foreground mb-4">
                  MP3, WAV, OGG, or M4A
                </p>
                <label>
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                  <Button variant="outline" size="sm" asChild>
                    <span className="cursor-pointer">Browse Files</span>
                  </Button>
                </label>
              </>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
