"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Play, Pause, Download, Mic, Music } from "lucide-react"
import { RecordedAudio } from "@/hooks/use-karaoke-audio"
import { cn } from "@/lib/utils"

interface RecordingPlaybackProps {
  mixedAudio: RecordedAudio | null
  voiceAudio: RecordedAudio | null
  onDownload: () => void
}

type PlaybackMode = "mixed" | "voice"

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, "0")}`
}

export function RecordingPlayback({
  mixedAudio,
  voiceAudio,
  onDownload,
}: RecordingPlaybackProps) {
  const [playbackMode, setPlaybackMode] = useState<PlaybackMode>("mixed")
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const animationRef = useRef<number | null>(null)

  const currentAudio = playbackMode === "mixed" ? mixedAudio : voiceAudio

  useEffect(() => {
    if (!currentAudio) return

    const audio = new Audio(currentAudio.url)
    audioRef.current = audio

    audio.onloadedmetadata = () => {
      setDuration(audio.duration)
    }

    audio.onended = () => {
      setIsPlaying(false)
      setCurrentTime(0)
    }

    return () => {
      audio.pause()
      audio.src = ""
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [currentAudio])

  const updateTime = useCallback(() => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime)
      if (isPlaying) {
        animationRef.current = requestAnimationFrame(updateTime)
      }
    }
  }, [isPlaying])

  useEffect(() => {
    if (isPlaying) {
      animationRef.current = requestAnimationFrame(updateTime)
    }
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [isPlaying, updateTime])

  const handlePlayPause = () => {
    if (!audioRef.current) return

    if (isPlaying) {
      audioRef.current.pause()
      setIsPlaying(false)
    } else {
      audioRef.current.play()
      setIsPlaying(true)
    }
  }

  const handleSeek = (value: number) => {
    if (!audioRef.current) return
    // Validate the value is a finite number before setting
    if (!Number.isFinite(value) || value < 0) return
    const clampedValue = Math.min(value, duration || 0)
    audioRef.current.currentTime = clampedValue
    setCurrentTime(clampedValue)
  }

  const handleModeChange = (mode: PlaybackMode) => {
    if (audioRef.current && isPlaying) {
      audioRef.current.pause()
      setIsPlaying(false)
    }
    setCurrentTime(0)
    setPlaybackMode(mode)
  }

  if (!mixedAudio && !voiceAudio) {
    return null
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Your Recording</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Mode selector */}
        <div className="flex gap-2">
          <Button
            variant={playbackMode === "mixed" ? "default" : "outline"}
            size="sm"
            onClick={() => handleModeChange("mixed")}
            disabled={!mixedAudio}
            className="flex-1 gap-2"
          >
            <Music className="h-3.5 w-3.5" />
            Mixed
          </Button>
          <Button
            variant={playbackMode === "voice" ? "default" : "outline"}
            size="sm"
            onClick={() => handleModeChange("voice")}
            disabled={!voiceAudio}
            className="flex-1 gap-2"
          >
            <Mic className="h-3.5 w-3.5" />
            Voice Only
          </Button>
        </div>

        {/* Player */}
        {currentAudio && (
          <>
            <div className="space-y-2">
              <Slider
                value={[Number.isFinite(currentTime) ? currentTime : 0]}
                min={0}
                max={Number.isFinite(duration) && duration > 0 ? duration : 1}
                step={0.1}
                onValueChange={([v]) => {
                  if (Number.isFinite(v)) handleSeek(v)
                }}
                className="[&_[role=slider]]:h-3 [&_[role=slider]]:w-3"
              />
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            <div className="flex items-center justify-center gap-3">
              <Button
                variant="outline"
                size="icon"
                onClick={handlePlayPause}
                className="h-10 w-10 rounded-full"
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4 ml-0.5" />
                )}
              </Button>

              <Button
                variant="default"
                size="sm"
                onClick={onDownload}
                className="gap-2"
              >
                <Download className="h-4 w-4" />
                Download
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
