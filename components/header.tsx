"use client"

import { Music2, Mic, Music } from "lucide-react"
import { Button } from "@/components/ui/button"

interface HeaderProps {
  onStartPractice: () => void
  onStartKaraoke: () => void
}

export function Header({ onStartPractice, onStartKaraoke }: HeaderProps) {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
            <Music2 className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="text-xl font-bold text-foreground">TuneLab</span>
        </div>
        
        <nav className="hidden md:flex items-center gap-6">
          <a href="#features" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
            Features
          </a>
          <a href="#how-it-works" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
            How It Works
          </a>
          <a href="#about" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
            About
          </a>
        </nav>

        <div className="flex items-center gap-3">
          <Button 
            variant="outline"
            onClick={onStartKaraoke}
            className="hidden sm:flex gap-2"
          >
            <Music className="h-4 w-4" />
            Karaoke
          </Button>
          <Button 
            onClick={onStartPractice}
            className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2"
          >
            <Mic className="h-4 w-4" />
            <span className="hidden sm:inline">Practice</span>
          </Button>
        </div>
      </div>
    </header>
  )
}
