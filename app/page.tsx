"use client"

import { useState } from "react"
import { Header } from "@/components/header"
import { LandingHero } from "@/components/landing-hero"
import { FeaturesSection } from "@/components/features-section"
import { PracticeStudio } from "@/components/practice-studio"
import { KaraokeStudio } from "@/components/karaoke-studio"
import { Footer } from "@/components/footer"

type View = "home" | "practice" | "karaoke"

export default function Home() {
  const [currentView, setCurrentView] = useState<View>("home")

  if (currentView === "practice") {
    return <PracticeStudio onBack={() => setCurrentView("home")} />
  }

  if (currentView === "karaoke") {
    return <KaraokeStudio onBack={() => setCurrentView("home")} />
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header 
        onStartPractice={() => setCurrentView("practice")} 
        onStartKaraoke={() => setCurrentView("karaoke")}
      />
      <main className="flex-1">
        <LandingHero 
          onStartPractice={() => setCurrentView("practice")} 
          onStartKaraoke={() => setCurrentView("karaoke")}
        />
        <FeaturesSection />
      </main>
      <Footer />
    </div>
  )
}
