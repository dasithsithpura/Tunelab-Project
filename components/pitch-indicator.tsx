"use client"

import { PitchData } from "@/hooks/use-pitch-detection"
import { cn } from "@/lib/utils"

interface PitchIndicatorProps {
  currentPitch: PitchData | null
  targetNote?: string | null
}

export function PitchIndicator({ currentPitch, targetNote }: PitchIndicatorProps) {
  const { noteName, cents, frequency, confidence } = currentPitch || {
    noteName: null,
    cents: 0,
    frequency: null,
    confidence: 0,
  }

  // Determine pitch status
  const isOnPitch = cents !== null && Math.abs(cents) <= 10
  const isSharp = cents !== null && cents > 10
  const isFlat = cents !== null && cents < -10

  // Calculate deviation bar position (cents: -50 to +50)
  const deviationPercent = cents !== null ? ((cents + 50) / 100) * 100 : 50

  return (
    <div className="flex flex-col gap-4">
      {/* Current Note Display */}
      <div className="flex items-center justify-center gap-8">
        <div className="text-center">
          <p className="text-sm text-muted-foreground mb-1">Current Note</p>
          <div className={cn(
            "text-5xl font-bold tracking-tight transition-colors",
            noteName ? (
              isOnPitch ? "text-primary" : 
              isSharp ? "text-accent" : 
              isFlat ? "text-destructive" : "text-foreground"
            ) : "text-muted-foreground"
          )}>
            {noteName || "--"}
          </div>
          {frequency && (
            <p className="text-sm text-muted-foreground mt-1">
              {frequency.toFixed(1)} Hz
            </p>
          )}
        </div>

        {targetNote && (
          <>
            <div className="h-16 w-px bg-border" />
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-1">Target</p>
              <div className="text-5xl font-bold tracking-tight text-primary/50">
                {targetNote}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Cents Deviation Bar */}
      <div className="space-y-2">
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Flat (-50)</span>
          <span className="font-medium">
            {cents !== null && noteName ? (
              isOnPitch ? "In Tune!" : 
              isSharp ? `Sharp +${cents}c` : 
              `Flat ${cents}c`
            ) : "Waiting..."}
          </span>
          <span>Sharp (+50)</span>
        </div>
        
        <div className="relative h-6 rounded-full bg-muted overflow-hidden">
          {/* Center marker */}
          <div className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-primary/50 z-10" />
          
          {/* "In tune" zone highlight */}
          <div className="absolute top-0 bottom-0 left-[40%] right-[40%] bg-primary/10" />
          
          {/* Deviation indicator */}
          <div 
            className={cn(
              "absolute top-1 bottom-1 w-4 rounded-full transition-all duration-75",
              noteName ? (
                isOnPitch ? "bg-primary" : 
                isSharp ? "bg-accent" : 
                "bg-destructive"
              ) : "bg-muted-foreground/30"
            )}
            style={{ 
              left: `calc(${deviationPercent}% - 8px)`,
            }}
          />
        </div>
      </div>

      {/* Feedback Message */}
      <div className={cn(
        "text-center py-3 px-4 rounded-lg transition-colors",
        noteName ? (
          isOnPitch ? "bg-primary/10 text-primary" : 
          isSharp ? "bg-accent/10 text-accent" : 
          "bg-destructive/10 text-destructive"
        ) : "bg-muted text-muted-foreground"
      )}>
        <p className="font-medium">
          {noteName ? (
            isOnPitch ? "Perfect! Keep it up!" : 
            isSharp ? "A little sharp - lower your pitch" : 
            "A little flat - raise your pitch"
          ) : "Sing into your microphone..."}
        </p>
      </div>

      {/* Confidence meter */}
      {noteName && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>Confidence:</span>
          <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
            <div 
              className="h-full bg-primary/50 transition-all duration-100"
              style={{ width: `${confidence * 100}%` }}
            />
          </div>
          <span>{Math.round(confidence * 100)}%</span>
        </div>
      )}
    </div>
  )
}
