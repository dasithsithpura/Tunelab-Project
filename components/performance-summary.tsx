"use client"

import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowLeft, RotateCcw, TrendingUp, Target, Clock, Award } from "lucide-react"
import { PitchData, NOTE_FREQUENCIES } from "@/hooks/use-pitch-detection"
import { Exercise } from "@/components/exercise-selector"
import { AIVoiceCoach } from "@/components/ai-voice-coach"
import { AICoachChat } from "@/components/ai-coach-chat"
import type { PerformanceData } from "@/app/api/ai-coach/route"
import { cn } from "@/lib/utils"

interface PerformanceSummaryProps {
  results: PitchData[]
  exercise: Exercise | null
  onPracticeAgain: () => void
  onBack: () => void
}

interface PerformanceStats {
  totalSamples: number
  validSamples: number
  averageCents: number
  percentInTune: number // Within ±10 cents
  percentSharp: number
  percentFlat: number
  consistency: number // Lower is better (standard deviation)
  duration: number // in seconds
  overallScore: number // 0-100
  lowestNote: string
  highestNote: string
  problematicAreas: string[]
}

function calculateStats(results: PitchData[]): PerformanceStats {
  if (results.length === 0) {
    return {
      totalSamples: 0,
      validSamples: 0,
      averageCents: 0,
      percentInTune: 0,
      percentSharp: 0,
      percentFlat: 0,
      consistency: 0,
      duration: 0,
      overallScore: 0,
      lowestNote: "N/A",
      highestNote: "N/A",
      problematicAreas: [],
    }
  }

  const validResults = results.filter(r => r.frequency !== null && r.noteName !== null)
  const totalSamples = results.length
  const validSamples = validResults.length

  if (validSamples === 0) {
    return {
      totalSamples,
      validSamples: 0,
      averageCents: 0,
      percentInTune: 0,
      percentSharp: 0,
      percentFlat: 0,
      consistency: 0,
      duration: 0,
      overallScore: 0,
      lowestNote: "N/A",
      highestNote: "N/A",
      problematicAreas: [],
    }
  }

  // Calculate cents statistics
  const centsValues = validResults.map(r => r.cents)
  const averageCents = centsValues.reduce((a, b) => a + b, 0) / centsValues.length

  // Count in-tune, sharp, and flat samples
  const inTuneCount = centsValues.filter(c => Math.abs(c) <= 10).length
  const sharpCount = centsValues.filter(c => c > 10).length
  const flatCount = centsValues.filter(c => c < -10).length

  const percentInTune = (inTuneCount / validSamples) * 100
  const percentSharp = (sharpCount / validSamples) * 100
  const percentFlat = (flatCount / validSamples) * 100

  // Calculate standard deviation for consistency
  const variance = centsValues.reduce((sum, c) => sum + Math.pow(c - averageCents, 2), 0) / centsValues.length
  const consistency = Math.sqrt(variance)

  // Calculate duration
  const duration = (results[results.length - 1].timestamp - results[0].timestamp) / 1000

  // Find pitch range (lowest and highest notes)
  const frequencies = validResults.map(r => r.frequency as number)
  const lowestFreq = Math.min(...frequencies)
  const highestFreq = Math.max(...frequencies)
  
  // Find closest note names
  const findClosestNote = (freq: number): string => {
    let closest = "C4"
    let minDist = Infinity
    for (const [note, noteFreq] of Object.entries(NOTE_FREQUENCIES)) {
      const dist = Math.abs(Math.log2(freq / noteFreq))
      if (dist < minDist) {
        minDist = dist
        closest = note
      }
    }
    return closest
  }
  
  const lowestNote = findClosestNote(lowestFreq)
  const highestNote = findClosestNote(highestFreq)

  // Identify problematic areas (notes where user consistently went off-pitch)
  const noteDeviations: Record<string, number[]> = {}
  validResults.forEach(r => {
    if (r.noteName) {
      if (!noteDeviations[r.noteName]) {
        noteDeviations[r.noteName] = []
      }
      noteDeviations[r.noteName].push(r.cents)
    }
  })

  const problematicAreas: string[] = []
  for (const [note, deviations] of Object.entries(noteDeviations)) {
    if (deviations.length >= 3) { // Only consider notes sung multiple times
      const avgDeviation = deviations.reduce((a, b) => a + b, 0) / deviations.length
      if (Math.abs(avgDeviation) > 15) {
        const direction = avgDeviation > 0 ? "sharp" : "flat"
        problematicAreas.push(`${note} (tends ${direction})`)
      }
    }
  }

  // Calculate overall score (weighted formula)
  // - Base score from percent in tune (50%)
  // - Bonus for low average deviation (25%)
  // - Bonus for consistency (25%)
  const deviationBonus = Math.max(0, 100 - Math.abs(averageCents) * 2)
  const consistencyBonus = Math.max(0, 100 - consistency * 3)
  const overallScore = Math.round(
    percentInTune * 0.5 + 
    deviationBonus * 0.25 + 
    consistencyBonus * 0.25
  )

  return {
    totalSamples,
    validSamples,
    averageCents: Math.round(averageCents * 10) / 10,
    percentInTune: Math.round(percentInTune),
    percentSharp: Math.round(percentSharp),
    percentFlat: Math.round(percentFlat),
    consistency: Math.round(consistency * 10) / 10,
    duration: Math.round(duration * 10) / 10,
    overallScore: Math.min(100, Math.max(0, overallScore)),
    lowestNote,
    highestNote,
    problematicAreas,
  }
}

function getScoreGrade(score: number): { grade: string; color: string; message: string } {
  if (score >= 90) return { grade: "A+", color: "text-primary", message: "Excellent! Near perfect pitch control!" }
  if (score >= 80) return { grade: "A", color: "text-primary", message: "Great job! Very accurate singing!" }
  if (score >= 70) return { grade: "B", color: "text-accent", message: "Good work! Keep practicing!" }
  if (score >= 60) return { grade: "C", color: "text-accent", message: "Not bad! Room for improvement." }
  if (score >= 50) return { grade: "D", color: "text-muted-foreground", message: "Keep trying! Practice makes perfect." }
  return { grade: "F", color: "text-destructive", message: "Don't give up! Try again with focus." }
}

export function PerformanceSummary({ results, exercise, onPracticeAgain, onBack }: PerformanceSummaryProps) {
  const stats = useMemo(() => calculateStats(results), [results])
  const { grade, color, message } = getScoreGrade(stats.overallScore)
  const [showAIChat, setShowAIChat] = useState(false)

  // Prepare performance data for AI Coach
  const performanceData: PerformanceData = useMemo(() => ({
    overallScore: stats.overallScore,
    pitchAccuracy: stats.percentInTune,
    consistency: Math.max(0, 100 - stats.consistency * 3), // Convert std dev to percentage
    averageDeviation: stats.averageCents,
    inTunePercentage: stats.percentInTune,
    sharpPercentage: stats.percentSharp,
    flatPercentage: stats.percentFlat,
    totalNotes: stats.validSamples,
    exerciseName: exercise?.name,
    duration: stats.duration,
    pitchRange: {
      lowest: stats.lowestNote,
      highest: stats.highestNote,
    },
    problematicAreas: stats.problematicAreas,
  }), [stats, exercise])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={onBack}
          className="gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Button>

        <h1 className="text-xl font-semibold text-foreground">Performance Summary</h1>

        <Button 
          onClick={onPracticeAgain}
          className="gap-2"
        >
          <RotateCcw className="h-4 w-4" />
          Practice Again
        </Button>
      </div>

      {/* Main Score Card */}
      <Card className="bg-card border-2 border-primary/20">
        <CardContent className="pt-8 pb-8">
          <div className="text-center">
            <div className="inline-flex items-center justify-center h-32 w-32 rounded-full bg-primary/10 mb-4">
              <div className={cn("text-5xl font-bold", color)}>
                {grade}
              </div>
            </div>
            <div className="space-y-2">
              <div className="text-4xl font-bold text-foreground">
                {stats.overallScore}%
              </div>
              <p className="text-lg text-muted-foreground">{message}</p>
              {exercise && (
                <p className="text-sm text-muted-foreground">
                  Exercise: {exercise.name}
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Detailed Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm font-medium">In Tune</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-primary">
              {stats.percentInTune}%
            </div>
            <CardDescription>
              Within ±10 cents
            </CardDescription>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-accent" />
              <CardTitle className="text-sm font-medium">Average Deviation</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground">
              {stats.averageCents > 0 ? "+" : ""}{stats.averageCents}
            </div>
            <CardDescription>
              cents {stats.averageCents > 0 ? "(sharp)" : stats.averageCents < 0 ? "(flat)" : "(perfect)"}
            </CardDescription>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm font-medium">Consistency</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground">
              {stats.consistency}
            </div>
            <CardDescription>
              Standard deviation (lower is better)
            </CardDescription>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <CardTitle className="text-sm font-medium">Duration</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground">
              {stats.duration}s
            </div>
            <CardDescription>
              Practice time
            </CardDescription>
          </CardContent>
        </Card>
      </div>

      {/* Pitch Distribution */}
      <Card>
        <CardHeader>
          <CardTitle>Pitch Distribution</CardTitle>
          <CardDescription>
            Breakdown of your pitch accuracy
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-destructive">Flat ({stats.percentFlat}%)</span>
                <span className="text-primary font-medium">In Tune ({stats.percentInTune}%)</span>
                <span className="text-accent">Sharp ({stats.percentSharp}%)</span>
              </div>
              <div className="h-6 rounded-full overflow-hidden flex">
                <div 
                  className="bg-destructive/70 transition-all"
                  style={{ width: `${stats.percentFlat}%` }}
                />
                <div 
                  className="bg-primary transition-all"
                  style={{ width: `${stats.percentInTune}%` }}
                />
                <div 
                  className="bg-accent/70 transition-all"
                  style={{ width: `${stats.percentSharp}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border">
              <div className="text-center">
                <p className="text-2xl font-bold text-destructive">{stats.percentFlat}%</p>
                <p className="text-sm text-muted-foreground">Flat Notes</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-primary">{stats.percentInTune}%</p>
                <p className="text-sm text-muted-foreground">Perfect Notes</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-accent">{stats.percentSharp}%</p>
                <p className="text-sm text-muted-foreground">Sharp Notes</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* AI Voice Coach */}
      <AIVoiceCoach 
        performanceData={performanceData}
        onAskFollowUp={() => setShowAIChat(true)}
      />

      {/* Problematic Areas */}
      {stats.problematicAreas.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Areas That Need Work</CardTitle>
            <CardDescription>
              Notes where you consistently went off-pitch
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {stats.problematicAreas.map((area, index) => (
                <div 
                  key={index}
                  className="px-3 py-1.5 rounded-lg text-sm bg-destructive/10 text-destructive border border-destructive/20"
                >
                  {area}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Tips */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Tips</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm text-muted-foreground">
            {stats.percentFlat > stats.percentSharp && stats.percentFlat > 20 && (
              <li className="flex items-start gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-destructive mt-1.5" />
                You tend to sing flat. Try supporting your breath more and lifting your soft palate.
              </li>
            )}
            {stats.percentSharp > stats.percentFlat && stats.percentSharp > 20 && (
              <li className="flex items-start gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-accent mt-1.5" />
                You tend to sing sharp. Relax your throat and focus on placement.
              </li>
            )}
            {stats.consistency > 15 && (
              <li className="flex items-start gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-muted-foreground mt-1.5" />
                Your pitch varies a lot. Practice sustaining notes longer with consistent breath support.
              </li>
            )}
            {stats.percentInTune >= 70 && (
              <li className="flex items-start gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-primary mt-1.5" />
                Great accuracy! Try more challenging exercises to push your skills further.
              </li>
            )}
            <li className="flex items-start gap-2">
              <div className="h-1.5 w-1.5 rounded-full bg-muted-foreground mt-1.5" />
              Regular practice leads to improvement. Aim for short, focused sessions daily.
            </li>
          </ul>
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <div className="flex justify-center gap-4">
        <Button 
          size="lg"
          onClick={onPracticeAgain}
          className="gap-2"
        >
          <RotateCcw className="h-4 w-4" />
          Practice Again
        </Button>
        <Button 
          size="lg"
          variant="outline"
          onClick={onBack}
          className="gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Button>
      </div>

      {/* AI Coach Chat */}
      <AICoachChat
        isOpen={showAIChat}
        onClose={() => setShowAIChat(false)}
        performanceContext={{
          overallScore: stats.overallScore,
          pitchAccuracy: stats.percentInTune,
          consistency: Math.max(0, 100 - stats.consistency * 3),
          averageDeviation: stats.averageCents,
          exerciseName: exercise?.name,
          problematicAreas: stats.problematicAreas,
        }}
      />
    </div>
  )
}
