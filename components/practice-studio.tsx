"use client"

import { useState, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowLeft, Mic, MicOff, Play, Square, RotateCcw, Volume2 } from "lucide-react"
import { useAudioCapture } from "@/hooks/use-audio-capture"
import { usePitchDetection, PitchData } from "@/hooks/use-pitch-detection"
import { PitchGraph } from "@/components/pitch-graph"
import { PitchIndicator } from "@/components/pitch-indicator"
import { ExerciseSelector, Exercise, EXERCISES } from "@/components/exercise-selector"
import { PerformanceSummary } from "@/components/performance-summary"
import { cn } from "@/lib/utils"

interface PracticeStudioProps {
  onBack: () => void
}

export function PracticeStudio({ onBack }: PracticeStudioProps) {
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null)
  const [isSessionActive, setIsSessionActive] = useState(false)
  const [currentNoteIndex, setCurrentNoteIndex] = useState(0)
  const [sessionResults, setSessionResults] = useState<PitchData[]>([])
  const [showSummary, setShowSummary] = useState(false)
  const [exerciseStartTime, setExerciseStartTime] = useState<number | null>(null)

  const { 
    isRecording, 
    isInitialized, 
    error, 
    audioLevel, 
    startRecording, 
    stopRecording,
    analyserNode,
    audioContext 
  } = useAudioCapture()

  const {
    currentPitch,
    pitchHistory,
    isDetecting,
    startDetection,
    stopDetection,
    clearHistory,
  } = usePitchDetection()

  // Start pitch detection when audio is ready
  useEffect(() => {
    if (isRecording && analyserNode && audioContext && !isDetecting) {
      startDetection(analyserNode, audioContext)
    }
  }, [isRecording, analyserNode, audioContext, isDetecting, startDetection])

  // Handle exercise note progression
  useEffect(() => {
    if (!isSessionActive || !selectedExercise || selectedExercise.targetNotes.length === 0) {
      return
    }

    if (!exerciseStartTime) {
      setExerciseStartTime(Date.now())
      return
    }

    const elapsed = (Date.now() - exerciseStartTime) / 1000
    const noteDuration = selectedExercise.duration
    const newNoteIndex = Math.min(
      Math.floor(elapsed / noteDuration),
      selectedExercise.targetNotes.length - 1
    )

    if (newNoteIndex !== currentNoteIndex) {
      setCurrentNoteIndex(newNoteIndex)
    }

    // Check if exercise is complete
    if (elapsed >= selectedExercise.targetNotes.length * noteDuration) {
      handleStopSession()
    }
  }, [isSessionActive, selectedExercise, exerciseStartTime, currentNoteIndex, pitchHistory])

  const handleStartSession = useCallback(async () => {
    if (!selectedExercise) return
    
    await startRecording()
    setIsSessionActive(true)
    setCurrentNoteIndex(0)
    setSessionResults([])
    setExerciseStartTime(null)
    clearHistory()
  }, [selectedExercise, startRecording, clearHistory])

  const handleStopSession = useCallback(() => {
    setIsSessionActive(false)
    stopDetection()
    stopRecording()
    
    // Save results for summary
    const validResults = pitchHistory.filter(p => p.frequency !== null)
    setSessionResults(validResults)
    
    if (validResults.length > 0) {
      setShowSummary(true)
    }
  }, [stopDetection, stopRecording, pitchHistory])

  const handleReset = useCallback(() => {
    setIsSessionActive(false)
    setCurrentNoteIndex(0)
    setSessionResults([])
    setShowSummary(false)
    setExerciseStartTime(null)
    clearHistory()
    stopDetection()
    stopRecording()
  }, [clearHistory, stopDetection, stopRecording])

  const getCurrentTargetNote = () => {
    if (!selectedExercise || selectedExercise.targetNotes.length === 0) {
      return null
    }
    return selectedExercise.targetNotes[currentNoteIndex]
  }

  if (showSummary && sessionResults.length > 0) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="container mx-auto max-w-4xl">
          <PerformanceSummary 
            results={sessionResults}
            exercise={selectedExercise}
            onPracticeAgain={() => {
              setShowSummary(false)
              handleReset()
            }}
            onBack={onBack}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur">
        <div className="container mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={onBack}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Button>

          <h1 className="text-lg font-semibold text-foreground">Practice Studio</h1>

          <div className="flex items-center gap-2">
            {isRecording && (
              <div className="flex items-center gap-2 text-sm text-primary">
                <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                Recording
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto max-w-6xl px-4 py-6">
        {error && (
          <div className="mb-6 p-4 rounded-lg bg-destructive/10 text-destructive border border-destructive/20">
            <p className="font-medium">Error: {error}</p>
            <p className="text-sm mt-1">Please allow microphone access and try again.</p>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main visualization area */}
          <div className="lg:col-span-2 space-y-6">
            {/* Pitch Graph */}
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">Real-Time Pitch</CardTitle>
                  {selectedExercise && (
                    <div className="text-sm text-muted-foreground">
                      Exercise: {selectedExercise.name}
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-64 md:h-80">
                  <PitchGraph 
                    pitchHistory={pitchHistory}
                    targetNote={getCurrentTargetNote()}
                    isRecording={isRecording}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Controls */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-wrap items-center justify-center gap-4">
                  {!isSessionActive ? (
                    <Button
                      size="lg"
                      onClick={handleStartSession}
                      disabled={!selectedExercise}
                      className="gap-2 min-w-32"
                    >
                      <Play className="h-4 w-4" />
                      Start
                    </Button>
                  ) : (
                    <Button
                      size="lg"
                      variant="destructive"
                      onClick={handleStopSession}
                      className="gap-2 min-w-32"
                    >
                      <Square className="h-4 w-4" />
                      Stop
                    </Button>
                  )}

                  <Button
                    size="lg"
                    variant="outline"
                    onClick={handleReset}
                    className="gap-2"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Reset
                  </Button>

                  {/* Audio Level Indicator */}
                  <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-muted">
                    <Volume2 className={cn(
                      "h-4 w-4 transition-colors",
                      audioLevel > 0.1 ? "text-primary" : "text-muted-foreground"
                    )} />
                    <div className="w-24 h-2 rounded-full bg-background overflow-hidden">
                      <div 
                        className="h-full bg-primary transition-all duration-75"
                        style={{ width: `${audioLevel * 100}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Note progress for multi-note exercises */}
                {isSessionActive && selectedExercise && selectedExercise.targetNotes.length > 1 && (
                  <div className="mt-4 pt-4 border-t border-border">
                    <div className="flex items-center justify-center gap-2 flex-wrap">
                      {selectedExercise.targetNotes.map((note, idx) => (
                        <div 
                          key={idx}
                          className={cn(
                            "px-3 py-1 rounded-lg text-sm font-medium transition-colors",
                            idx === currentNoteIndex 
                              ? "bg-primary text-primary-foreground" 
                              : idx < currentNoteIndex 
                                ? "bg-primary/20 text-primary" 
                                : "bg-muted text-muted-foreground"
                          )}
                        >
                          {note}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Pitch Indicator */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">Pitch Feedback</CardTitle>
              </CardHeader>
              <CardContent>
                <PitchIndicator 
                  currentPitch={currentPitch}
                  targetNote={getCurrentTargetNote()}
                />
              </CardContent>
            </Card>

            {/* Microphone Status */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">Microphone</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "flex h-12 w-12 items-center justify-center rounded-full transition-colors",
                    isRecording ? "bg-primary/10" : "bg-muted"
                  )}>
                    {isRecording ? (
                      <Mic className="h-6 w-6 text-primary" />
                    ) : (
                      <MicOff className="h-6 w-6 text-muted-foreground" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-foreground">
                      {isRecording ? "Active" : "Inactive"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {isRecording 
                        ? "Listening for your voice" 
                        : "Click Start to begin"}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Exercise Selector (shown when no session active) */}
        {!isSessionActive && (
          <div className="mt-8">
            <ExerciseSelector 
              selectedExercise={selectedExercise}
              onSelectExercise={setSelectedExercise}
            />
          </div>
        )}
      </main>
    </div>
  )
}
