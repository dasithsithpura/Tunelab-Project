"use client"

import { Button } from "@/components/ui/button"
import { ArrowRight, Mic, Activity, Target, Music } from "lucide-react"

interface LandingHeroProps {
  onStartPractice: () => void
  onStartKaraoke: () => void
}

export function LandingHero({ onStartPractice, onStartKaraoke }: LandingHeroProps) {
  return (
    <section className="relative overflow-hidden py-20 lg:py-32">
      <div className="container mx-auto max-w-6xl px-4">
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-8 items-center">
          <div className="flex flex-col gap-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary w-fit">
              <Activity className="h-4 w-4" />
              Real-Time Feedback
            </div>
            
            <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl text-balance">
              Train Your Voice with
              <span className="text-primary"> Real-Time </span>
              Pitch Detection
            </h1>
            
            <p className="text-lg text-muted-foreground max-w-xl leading-relaxed">
              TuneLab provides instant visual feedback on your singing pitch and timing. 
              No machine learning complexity - just accurate, low-latency analysis using 
              advanced audio signal processing.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 mt-2">
              <Button 
                size="lg" 
                onClick={onStartPractice}
                className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2"
              >
                <Mic className="h-4 w-4" />
                Practice Mode
              </Button>
              <Button 
                size="lg" 
                variant="outline"
                onClick={onStartKaraoke}
                className="gap-2"
              >
                <Music className="h-4 w-4" />
                Karaoke Mode
              </Button>
            </div>

            <div className="flex items-center gap-6 mt-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-primary" />
                Under 100ms latency
              </div>
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-primary" />
                No signup required
              </div>
            </div>
          </div>

          <div className="relative">
            <div className="relative rounded-2xl bg-card border border-border p-6 shadow-xl">
              <div className="absolute -top-3 left-6 rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
                Live Preview
              </div>
              
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                      <Mic className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">Pitch Analysis</p>
                      <p className="text-sm text-muted-foreground">A4 - 440 Hz</p>
                    </div>
                  </div>
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/20">
                    <Target className="h-4 w-4 text-accent" />
                  </div>
                </div>

                <div className="h-48 rounded-lg bg-muted/50 border border-border overflow-hidden">
                  <PitchVisualizationDemo />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="rounded-lg bg-muted/50 p-3 text-center">
                    <p className="text-2xl font-bold text-primary">A4</p>
                    <p className="text-xs text-muted-foreground">Current Note</p>
                  </div>
                  <div className="rounded-lg bg-muted/50 p-3 text-center">
                    <p className="text-2xl font-bold text-accent">+5</p>
                    <p className="text-xs text-muted-foreground">Cents</p>
                  </div>
                  <div className="rounded-lg bg-muted/50 p-3 text-center">
                    <p className="text-2xl font-bold text-foreground">92%</p>
                    <p className="text-xs text-muted-foreground">Accuracy</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="absolute -z-10 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[400px] w-[400px] rounded-full bg-primary/5 blur-3xl" />
          </div>
        </div>
      </div>
    </section>
  )
}

function PitchVisualizationDemo() {
  return (
    <svg viewBox="0 0 400 200" className="w-full h-full">
      {/* Grid lines */}
      <defs>
        <pattern id="grid" width="40" height="20" patternUnits="userSpaceOnUse">
          <path d="M 40 0 L 0 0 0 20" fill="none" stroke="currentColor" strokeOpacity="0.1" strokeWidth="1"/>
        </pattern>
      </defs>
      <rect width="400" height="200" fill="url(#grid)" />
      
      {/* Target line */}
      <line x1="0" y1="100" x2="400" y2="100" stroke="currentColor" strokeOpacity="0.3" strokeWidth="2" strokeDasharray="8,4"/>
      
      {/* Pitch curve - simulated user singing */}
      <path 
        d="M 0 100 Q 20 90 40 95 T 80 102 T 120 98 T 160 105 T 200 95 T 240 100 T 280 92 T 320 103 T 360 97 T 400 100"
        fill="none"
        stroke="hsl(160, 70%, 45%)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      
      {/* Animated dot */}
      <circle cx="360" cy="97" r="6" fill="hsl(160, 70%, 45%)">
        <animate attributeName="opacity" values="1;0.5;1" dur="1s" repeatCount="indefinite" />
      </circle>
      
      {/* Note labels */}
      <text x="10" y="20" fill="currentColor" fillOpacity="0.5" fontSize="12" fontFamily="monospace">A#4</text>
      <text x="10" y="105" fill="currentColor" fillOpacity="0.5" fontSize="12" fontFamily="monospace">A4</text>
      <text x="10" y="190" fill="currentColor" fillOpacity="0.5" fontSize="12" fontFamily="monospace">G#4</text>
    </svg>
  )
}
