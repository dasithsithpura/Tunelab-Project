"use client"

import { useState, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowLeft, Mic, MicOff, Music, AlertCircle } from "lucide-react"
import { useKaraokeAudio, RecordedAudio } from "@/hooks/use-karaoke-audio"
import { usePitchDetection, PitchData } from "@/hooks/use-pitch-detection"
import { PitchGraph } from "@/components/pitch-graph"
import { PitchIndicator } from "@/components/pitch-indicator"
import { KaraokeUpload } from "@/components/karaoke-upload"
import { KaraokePlayer } from "@/components/karaoke-player"
import { AudioMixer } from "@/components/audio-mixer"
import { RecordingPlayback } from "@/components/recording-playback"
import { PerformanceSummary } from "@/components/performance-summary"
import { cn } from "@/lib/utils"

interface KaraokeStudioProps {
  onBack: () => void
}

export function KaraokeStudio({ onBack }: KaraokeStudioProps) {
  const [karaokeFileName, setKaraokeFileName] = useState<string>("")
  const [isLoadingFile, setIsLoadingFile] = useState(false)
  const [sessionComplete, setSessionComplete] = useState(false)
  const [mixedAudio, setMixedAudio] = useState<RecordedAudio | null>(null)
  const [voiceAudio, setVoiceAudio] = useState<RecordedAudio | null>(null)
  const [sessionResults, setSessionResults] = useState<PitchData[]>([])
  const [showSummary, setShowSummary] = useState(false)

  const {
    isPlaying,
    isRecording,
    karaokeLoaded,
    karaokeDuration,
    currentTime,
    voiceGain,
    karaokeGain,
    reverbLevel,
    eqLow,
    eqMid,
    eqHigh,
    noiseReduction,
    error,
    loadKaraokeFile,
    startPlayback,
    stopPlayback,
    pausePlayback,
    seekTo,
    setVoiceGain,
    setKaraokeGain,
    setReverbLevel,
    setEqLow,
    setEqMid,
    setEqHigh,
    setNoiseReduction,
    getMixedAudio,
    getVoiceOnly,
    analyserNode,
    audioContext,
    resetSession,
  } = useKaraokeAudio()

  const {
    currentPitch,
    pitchHistory,
    isDetecting,
    startDetection,
    stopDetection,
    clearHistory,
  } = usePitchDetection()

  // Start pitch detection when recording starts
  useEffect(() => {
    if (isRecording && analyserNode && audioContext && !isDetecting) {
      startDetection(analyserNode, audioContext)
    }
  }, [isRecording, analyserNode, audioContext, isDetecting, startDetection])

  // Handle file upload
  const handleFileSelect = useCallback(async (file: File) => {
    setIsLoadingFile(true)
    setKaraokeFileName(file.name)
    await loadKaraokeFile(file)
    setIsLoadingFile(false)
    setSessionComplete(false)
    setMixedAudio(null)
    setVoiceAudio(null)
  }, [loadKaraokeFile])

  // Handle playback start
  const handlePlay = useCallback(async () => {
    clearHistory()
    setSessionComplete(false)
    await startPlayback()
  }, [startPlayback, clearHistory])

  // Handle stop
  const handleStop = useCallback(async () => {
    stopPlayback()
    stopDetection()

    // Wait a moment for recordings to finalize
    await new Promise(resolve => setTimeout(resolve, 300))

    const mixed = await getMixedAudio()
    const voice = getVoiceOnly()

    setMixedAudio(mixed)
    setVoiceAudio(voice)
    setSessionComplete(true)

    // Save results for summary
    const validResults = pitchHistory.filter(p => p.frequency !== null)
    setSessionResults(validResults)
  }, [stopPlayback, stopDetection, getMixedAudio, getVoiceOnly, pitchHistory])

  // Handle pause
  const handlePause = useCallback(() => {
    pausePlayback()
    stopDetection()
  }, [pausePlayback, stopDetection])

  // Handle reset
  const handleReset = useCallback(() => {
    resetSession()
    clearHistory()
    setSessionComplete(false)
    setMixedAudio(null)
    setVoiceAudio(null)
    setSessionResults([])
    setShowSummary(false)
  }, [resetSession, clearHistory])

  // Handle download
  const handleDownload = useCallback(async () => {
    const audio = await getMixedAudio()
    if (!audio) return

    // Convert to WAV format for better compatibility
    const link = document.createElement("a")
    link.href = audio.url
    link.download = `karaoke-recording-${Date.now()}.webm`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }, [getMixedAudio])

  // Show performance summary
  if (showSummary && sessionResults.length > 0) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="container mx-auto max-w-4xl">
          <PerformanceSummary
            results={sessionResults}
            exercise={null}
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

          <h1 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <Music className="h-5 w-5 text-primary" />
            Karaoke Studio
          </h1>

          <div className="flex items-center gap-2">
            {isRecording && (
              <div className="flex items-center gap-2 text-sm text-destructive">
                <div className="h-2 w-2 rounded-full bg-destructive animate-pulse" />
                Recording
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto max-w-6xl px-4 py-6">
        {error && (
          <div className="mb-6 p-4 rounded-lg bg-destructive/10 text-destructive border border-destructive/20 flex items-start gap-3">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-medium">Error: {error}</p>
              <p className="text-sm mt-1 opacity-90">Please check your settings and try again.</p>
            </div>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main area */}
          <div className="lg:col-span-2 space-y-6">
            {/* Karaoke Upload */}
            <KaraokeUpload
              onFileSelect={handleFileSelect}
              isLoaded={karaokeLoaded}
              isLoading={isLoadingFile}
              duration={karaokeDuration}
              fileName={karaokeFileName}
            />

            {/* Pitch Graph */}
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">Real-Time Pitch</CardTitle>
                  {currentPitch?.noteName && (
                    <div className="text-sm font-medium text-primary">
                      {currentPitch.noteName}
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-64 md:h-72">
                  <PitchGraph
                    pitchHistory={pitchHistory}
                    targetNote={null}
                    isRecording={isRecording}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Player Controls */}
            <KaraokePlayer
              isPlaying={isPlaying}
              isRecording={isRecording}
              currentTime={currentTime}
              duration={karaokeDuration}
              karaokeLoaded={karaokeLoaded}
              onPlay={handlePlay}
              onPause={handlePause}
              onStop={handleStop}
              onSeek={seekTo}
              onReset={handleReset}
            />

            {/* Recording Playback (shown after session) */}
            {sessionComplete && (
              <RecordingPlayback
                mixedAudio={mixedAudio}
                voiceAudio={voiceAudio}
                onDownload={handleDownload}
              />
            )}

            {/* View Performance Button */}
            {sessionComplete && sessionResults.length > 0 && (
              <Button
                onClick={() => setShowSummary(true)}
                className="w-full"
                size="lg"
              >
                View Performance Summary
              </Button>
            )}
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
                  targetNote={null}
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
                        ? "Recording your voice"
                        : "Press play to start"}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Audio Mixer */}
            <AudioMixer
              voiceGain={voiceGain}
              karaokeGain={karaokeGain}
              reverbLevel={reverbLevel}
              eqLow={eqLow}
              eqMid={eqMid}
              eqHigh={eqHigh}
              noiseReduction={noiseReduction}
              onVoiceGainChange={setVoiceGain}
              onKaraokeGainChange={setKaraokeGain}
              onReverbLevelChange={setReverbLevel}
              onEqLowChange={setEqLow}
              onEqMidChange={setEqMid}
              onEqHighChange={setEqHigh}
              onNoiseReductionChange={setNoiseReduction}
              disabled={isPlaying}
            />
          </div>
        </div>
      </main>
    </div>
  )
}
