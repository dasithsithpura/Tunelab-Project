"use client"

import { Music2 } from "lucide-react"

export function Footer() {
  return (
    <footer id="about" className="border-t border-border bg-card py-12">
      <div className="container mx-auto max-w-6xl px-4">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
                <Music2 className="h-4 w-4 text-primary-foreground" />
              </div>
              <span className="text-lg font-bold text-foreground">TuneLab</span>
            </div>
            <p className="text-sm text-muted-foreground max-w-sm leading-relaxed">
              AI-Powered Vocal Training and Singing Voice Detection System. 
              Providing real-time pitch feedback using API-based audio signal processing 
              to help singers improve their vocal performance.
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-foreground mb-4">Technology</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>Web Audio API</li>
              <li>Aubio Pitch Detection</li>
              <li>Librosa Signal Processing</li>
              <li>Real-Time FFT Analysis</li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-foreground mb-4">Project</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>Final Year Project</li>
              <li>University of Westminster</li>
              <li>BEng Software Engineering</li>
              <li>November 2025</li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-8 border-t border-border flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-sm text-muted-foreground">
            Developed by Dasith Sithpura - W2002472 / 20220338
          </p>
          <p className="text-sm text-muted-foreground">
            Supervised by Miss. Sandali Tennakoon
          </p>
        </div>
      </div>
    </footer>
  )
}
