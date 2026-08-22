"use client"

import { Mic, Activity, BarChart3, Clock, Zap, Target, Music, Download, SlidersHorizontal } from "lucide-react"

const features = [
  {
    icon: Mic,
    title: "Browser-Based Audio Capture",
    description: "Uses the Web Audio API to capture your voice directly from your microphone. No downloads or installations required.",
  },
  {
    icon: Activity,
    title: "Real-Time Pitch Detection",
    description: "Advanced signal processing analyzes your pitch in real-time with under 100ms latency for instant feedback.",
  },
  {
    icon: Target,
    title: "Visual Pitch Graph",
    description: "See your pitch plotted against target notes on a scrolling time-series graph. Instantly know if you're sharp or flat.",
  },
  {
    icon: Music,
    title: "Karaoke Mode",
    description: "Upload any instrumental track and sing along. Your voice is recorded and mixed with the music in real-time.",
  },
  {
    icon: SlidersHorizontal,
    title: "Audio Mixer & Effects",
    description: "Control voice and music volumes, add reverb, adjust EQ settings, and enable noise reduction for studio-quality recordings.",
  },
  {
    icon: Download,
    title: "Download Recordings",
    description: "Export your karaoke sessions as audio files. Listen to your performance or share with friends.",
  },
  {
    icon: Clock,
    title: "Low Latency Feedback",
    description: "Designed for real-time use with feedback under 100ms - essential for effective practice and correction.",
  },
  {
    icon: BarChart3,
    title: "Performance Summary",
    description: "Get detailed reports on your accuracy, timing, and consistency after each practice session.",
  },
  {
    icon: Zap,
    title: "Lightweight & Fast",
    description: "No machine learning overhead. Uses efficient API-based signal processing for quick, accurate results.",
  },
]

export function FeaturesSection() {
  return (
    <section id="features" className="py-20 lg:py-28 bg-muted/30">
      <div className="container mx-auto max-w-6xl px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold text-foreground sm:text-4xl mb-4">
            Everything You Need to Improve Your Singing
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            TuneLab provides accurate, real-time feedback using advanced audio signal processing - 
            no complex ML models, just practical tools for vocal improvement.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, index) => (
            <div 
              key={index}
              className="group rounded-xl bg-card border border-border p-6 transition-all hover:shadow-lg hover:border-primary/20"
            >
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors">
                <feature.icon className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">
                {feature.title}
              </h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                {feature.description}
              </p>
            </div>
          ))}
        </div>

        <div id="how-it-works" className="mt-24">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground sm:text-4xl mb-4">
              How TuneLab Works
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Simple three-step process to start improving your vocal skills
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-3">
            {[
              {
                step: "1",
                title: "Allow Microphone Access",
                description: "Grant browser access to your microphone. TuneLab processes audio locally - no data is stored or sent to servers.",
              },
              {
                step: "2",
                title: "Select a Practice Exercise",
                description: "Choose from scales, intervals, or simple melodies. The target pitch will be displayed on the visual graph.",
              },
              {
                step: "3",
                title: "Sing and See Feedback",
                description: "Start singing! Watch your pitch in real-time on the graph and adjust based on visual feedback.",
              },
            ].map((item, index) => (
              <div key={index} className="relative text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground text-xl font-bold">
                  {item.step}
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">
                  {item.title}
                </h3>
                <p className="text-muted-foreground text-sm">
                  {item.description}
                </p>
                {index < 2 && (
                  <div className="hidden md:block absolute top-7 left-[60%] w-[80%] h-px bg-border" />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
