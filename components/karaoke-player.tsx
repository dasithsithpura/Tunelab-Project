"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Play, Pause, Square, RotateCcw } from "lucide-react"

interface KaraokePlayerProps {
  isPlaying: boolean
  isRecording: boolean
  currentTime: number
  duration: number
  karaokeLoaded: boolean
  onPlay: () => void
  onPause: () => void
  onStop: () => void
  onSeek: (time: number) => void
  onReset: () => void
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, "0")}`
}

export function KaraokePlayer({
  isPlaying,
  isRecording,
  currentTime,
  duration,
  karaokeLoaded,
  onPlay,
  onPause,
  onStop,
  onSeek,
  onReset,
}: KaraokePlayerProps) {
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0

  return (
    <Card>
      <CardContent className="pt-6">
        {/* Progress Bar */}
        <div className="space-y-2 mb-4">
          <Slider
            value={[currentTime]}
            min={0}
            max={duration || 100}
            step={0.1}
            onValueChange={([v]) => onSeek(v)}
            disabled={!karaokeLoaded || isPlaying}
            className="[&_[role=slider]]:h-3 [&_[role=slider]]:w-3"
          />
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-3">
          <Button
            variant="outline"
            size="icon"
            onClick={onReset}
            disabled={!karaokeLoaded}
            className="h-10 w-10"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>

          {isPlaying ? (
            <>
              <Button
                variant="outline"
                size="icon"
                onClick={onPause}
                className="h-10 w-10"
              >
                <Pause className="h-4 w-4" />
              </Button>
              <Button
                variant="destructive"
                size="icon"
                onClick={onStop}
                className="h-12 w-12 rounded-full"
              >
                <Square className="h-5 w-5" />
              </Button>
            </>
          ) : (
            <Button
              size="icon"
              onClick={onPlay}
              disabled={!karaokeLoaded}
              className="h-12 w-12 rounded-full"
            >
              <Play className="h-5 w-5 ml-0.5" />
            </Button>
          )}
        </div>

        {/* Recording indicator */}
        {isRecording && (
          <div className="flex items-center justify-center gap-2 mt-4 text-sm text-destructive">
            <div className="h-2 w-2 rounded-full bg-destructive animate-pulse" />
            Recording in progress...
          </div>
        )}
      </CardContent>
    </Card>
  )
}
