"use client"

import { useState, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { 
  Bot, 
  Lightbulb, 
  TrendingUp, 
  Target, 
  Sparkles,
  Loader2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  MessageCircle
} from "lucide-react"
import { cn } from "@/lib/utils"
import type { PerformanceData, CoachFeedback } from "@/app/api/ai-coach/route"

interface ExtendedCoachFeedback extends CoachFeedback {
  _notice?: string
}

interface AIVoiceCoachProps {
  performanceData: PerformanceData
  onAskFollowUp?: () => void
}

export function AIVoiceCoach({ performanceData, onAskFollowUp }: AIVoiceCoachProps) {
  const [feedback, setFeedback] = useState<ExtendedCoachFeedback | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showDetails, setShowDetails] = useState(true)

  const fetchFeedback = useCallback(async () => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch("/api/ai-coach", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(performanceData),
      })

      if (!response.ok) {
        throw new Error("Failed to get AI feedback")
      }

      const data: ExtendedCoachFeedback = await response.json()
      setFeedback(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred")
    } finally {
      setIsLoading(false)
    }
  }, [performanceData])

  // Don't render anything until feedback is requested
  if (!feedback && !isLoading && !error) {
    return (
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="pt-6">
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center">
              <Bot className="h-7 w-7 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">AI Voice Coach</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Get personalized feedback on your singing performance
              </p>
            </div>
            <Button 
              onClick={fetchFeedback}
              className="gap-2"
            >
              <Sparkles className="h-4 w-4" />
              Get AI Feedback
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (isLoading) {
    return (
      <Card className="border-primary/20">
        <CardContent className="py-12">
          <div className="flex flex-col items-center text-center space-y-4">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <div>
              <p className="font-medium text-foreground">Analyzing your performance...</p>
              <p className="text-sm text-muted-foreground mt-1">
                Your AI coach is reviewing your session
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card className="border-destructive/20 bg-destructive/5">
        <CardContent className="py-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-medium text-foreground">Unable to get feedback</p>
              <p className="text-sm text-muted-foreground mt-1">{error}</p>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={fetchFeedback}
                className="mt-3"
              >
                Try Again
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!feedback) return null

  return (
    <Card className="border-primary/20">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Bot className="h-5 w-5 text-primary" />
            AI Voice Coach Feedback
          </CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowDetails(!showDetails)}
            className="gap-1"
          >
            {showDetails ? (
              <>Hide <ChevronUp className="h-4 w-4" /></>
            ) : (
              <>Show <ChevronDown className="h-4 w-4" /></>
            )}
          </Button>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-5">
        {/* Notice for fallback mode */}
        {feedback._notice && (
          <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-sm text-amber-700 dark:text-amber-400 flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{feedback._notice}</span>
          </div>
        )}

        {/* Summary */}
        <div className="p-4 rounded-lg bg-primary/5 border border-primary/10">
          <p className="text-foreground leading-relaxed">{feedback.summary}</p>
        </div>

        {showDetails && (
          <>
            {/* Strengths */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                <TrendingUp className="h-4 w-4 text-primary" />
                What You Did Well
              </div>
              <ul className="space-y-1.5">
                {feedback.strengths.map((strength, index) => (
                  <li 
                    key={index}
                    className="flex items-start gap-2 text-sm text-muted-foreground"
                  >
                    <span className="text-primary mt-1">+</span>
                    {strength}
                  </li>
                ))}
              </ul>
            </div>

            {/* Areas to Improve */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Target className="h-4 w-4 text-accent" />
                Areas to Focus On
              </div>
              <ul className="space-y-1.5">
                {feedback.areasToImprove.map((area, index) => (
                  <li 
                    key={index}
                    className="flex items-start gap-2 text-sm text-muted-foreground"
                  >
                    <span className="text-accent mt-1">-</span>
                    {area}
                  </li>
                ))}
              </ul>
            </div>

            {/* Tips */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Lightbulb className="h-4 w-4 text-yellow-500" />
                Practice Tips
              </div>
              <ul className="space-y-2">
                {feedback.tips.map((tip, index) => (
                  <li 
                    key={index}
                    className={cn(
                      "p-3 rounded-lg text-sm text-foreground",
                      "bg-muted/50 border border-border/50"
                    )}
                  >
                    <span className="font-medium text-muted-foreground mr-2">
                      {index + 1}.
                    </span>
                    {tip}
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}

        {/* Encouragement */}
        <div className="pt-2 border-t border-border/50">
          <p className="text-sm text-muted-foreground italic flex items-start gap-2">
            <Sparkles className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            {feedback.encouragement}
          </p>
        </div>

        {/* Follow-up button */}
        {onAskFollowUp && (
          <Button
            variant="outline"
            onClick={onAskFollowUp}
            className="w-full gap-2"
          >
            <MessageCircle className="h-4 w-4" />
            Ask Follow-up Question
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
