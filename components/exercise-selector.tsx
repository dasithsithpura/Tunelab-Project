"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Music, TrendingUp, Waves, Target } from "lucide-react"
import { cn } from "@/lib/utils"

export interface Exercise {
  id: string
  name: string
  description: string
  icon: React.ElementType
  targetNotes: string[]
  difficulty: "beginner" | "intermediate" | "advanced"
  duration: number // in seconds per note
}

export const EXERCISES: Exercise[] = [
  {
    id: "single-note-a4",
    name: "Hold A4",
    description: "Practice holding a single note (A4 = 440Hz)",
    icon: Target,
    targetNotes: ["A4"],
    difficulty: "beginner",
    duration: 5,
  },
  {
    id: "single-note-c4",
    name: "Hold C4",
    description: "Practice holding middle C",
    icon: Target,
    targetNotes: ["C4"],
    difficulty: "beginner",
    duration: 5,
  },
  {
    id: "single-note-g4",
    name: "Hold G4",
    description: "Practice holding G above middle C",
    icon: Target,
    targetNotes: ["G4"],
    difficulty: "beginner",
    duration: 5,
  },
  {
    id: "major-scale-c",
    name: "C Major Scale",
    description: "Sing through C-D-E-F-G-A-B-C",
    icon: TrendingUp,
    targetNotes: ["C4", "D4", "E4", "F4", "G4", "A4", "B4", "C5"],
    difficulty: "intermediate",
    duration: 3,
  },
  {
    id: "thirds-c",
    name: "Thirds (C Major)",
    description: "Practice intervals: C-E-G-B",
    icon: Waves,
    targetNotes: ["C4", "E4", "G4", "B4"],
    difficulty: "intermediate",
    duration: 3,
  },
  {
    id: "octave-jump",
    name: "Octave Jump",
    description: "Jump between C4 and C5",
    icon: Music,
    targetNotes: ["C4", "C5", "C4", "C5"],
    difficulty: "advanced",
    duration: 2,
  },
  {
    id: "free-practice",
    name: "Free Practice",
    description: "No target - practice freely and see your pitch",
    icon: Waves,
    targetNotes: [],
    difficulty: "beginner",
    duration: 0,
  },
]

interface ExerciseSelectorProps {
  selectedExercise: Exercise | null
  onSelectExercise: (exercise: Exercise) => void
}

const difficultyColors = {
  beginner: "bg-primary/10 text-primary border-primary/20",
  intermediate: "bg-accent/10 text-accent border-accent/20",
  advanced: "bg-destructive/10 text-destructive border-destructive/20",
}

export function ExerciseSelector({ selectedExercise, onSelectExercise }: ExerciseSelectorProps) {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold text-foreground mb-1">Select Exercise</h3>
        <p className="text-sm text-muted-foreground">
          Choose a practice exercise to start training
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {EXERCISES.map((exercise) => {
          const Icon = exercise.icon
          const isSelected = selectedExercise?.id === exercise.id

          return (
            <Card 
              key={exercise.id}
              className={cn(
                "cursor-pointer transition-all hover:shadow-md",
                isSelected ? "ring-2 ring-primary border-primary" : "hover:border-primary/50"
              )}
              onClick={() => onSelectExercise(exercise)}
            >
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                    <Icon className="h-5 w-5 text-primary" />
                  </div>
                  <span className={cn(
                    "text-xs px-2 py-1 rounded-full border",
                    difficultyColors[exercise.difficulty]
                  )}>
                    {exercise.difficulty}
                  </span>
                </div>
                <CardTitle className="text-base mt-2">{exercise.name}</CardTitle>
                <CardDescription className="text-xs">
                  {exercise.description}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                {exercise.targetNotes.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {exercise.targetNotes.slice(0, 4).map((note, idx) => (
                      <span 
                        key={idx}
                        className="text-xs bg-muted px-2 py-0.5 rounded"
                      >
                        {note}
                      </span>
                    ))}
                    {exercise.targetNotes.length > 4 && (
                      <span className="text-xs text-muted-foreground">
                        +{exercise.targetNotes.length - 4} more
                      </span>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
