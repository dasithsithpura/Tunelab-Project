"use client"

import { useEffect, useRef, useMemo } from "react"
import { PitchData, NOTE_FREQUENCIES } from "@/hooks/use-pitch-detection"

interface PitchGraphProps {
  pitchHistory: PitchData[]
  targetNote?: string | null
  isRecording: boolean
}

// Get note index for Y positioning
function getNoteIndex(noteName: string): number {
  const notes = Object.keys(NOTE_FREQUENCIES)
  return notes.indexOf(noteName)
}

// Get frequency range for display
function getDisplayRange(targetNote: string | null) {
  const notes = Object.keys(NOTE_FREQUENCIES)
  
  if (targetNote) {
    const targetIndex = notes.indexOf(targetNote)
    // Show 5 notes above and below target
    const minIndex = Math.max(0, targetIndex - 5)
    const maxIndex = Math.min(notes.length - 1, targetIndex + 5)
    return {
      minNote: notes[minIndex],
      maxNote: notes[maxIndex],
      minFreq: NOTE_FREQUENCIES[notes[minIndex]],
      maxFreq: NOTE_FREQUENCIES[notes[maxIndex]],
      noteRange: notes.slice(minIndex, maxIndex + 1),
    }
  }

  // Default range: C3 to C5 (common singing range)
  const c3Index = notes.indexOf("C3")
  const c5Index = notes.indexOf("C5")
  return {
    minNote: "C3",
    maxNote: "C5",
    minFreq: NOTE_FREQUENCIES["C3"],
    maxFreq: NOTE_FREQUENCIES["C5"],
    noteRange: notes.slice(c3Index, c5Index + 1),
  }
}

export function PitchGraph({ pitchHistory, targetNote, isRecording }: PitchGraphProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  const displayRange = useMemo(() => getDisplayRange(targetNote ?? null), [targetNote])

  useEffect(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    // Handle resize
    const resizeCanvas = () => {
      const rect = container.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1
      canvas.width = rect.width * dpr
      canvas.height = rect.height * dpr
      canvas.style.width = `${rect.width}px`
      canvas.style.height = `${rect.height}px`
      ctx.scale(dpr, dpr)
    }

    resizeCanvas()
    window.addEventListener("resize", resizeCanvas)

    return () => window.removeEventListener("resize", resizeCanvas)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const rect = container.getBoundingClientRect()
    const width = rect.width
    const height = rect.height

    // Clear canvas
    ctx.clearRect(0, 0, width, height)

    // Background
    const isDark = document.documentElement.classList.contains("dark")
    ctx.fillStyle = isDark ? "rgba(22, 22, 26, 0.95)" : "rgba(250, 250, 252, 0.95)"
    ctx.fillRect(0, 0, width, height)

    // Grid and note labels
    const { noteRange, minFreq, maxFreq } = displayRange
    const leftPadding = 50
    const rightPadding = 20
    const topPadding = 20
    const bottomPadding = 20
    const graphWidth = width - leftPadding - rightPadding
    const graphHeight = height - topPadding - bottomPadding

    // Draw horizontal grid lines and note labels
    ctx.font = "11px monospace"
    ctx.textAlign = "right"
    ctx.textBaseline = "middle"

    noteRange.forEach((note, index) => {
      const y = topPadding + graphHeight - (index / (noteRange.length - 1)) * graphHeight
      
      // Grid line
      ctx.strokeStyle = isDark ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.1)"
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(leftPadding, y)
      ctx.lineTo(width - rightPadding, y)
      ctx.stroke()

      // Note label
      ctx.fillStyle = isDark ? "rgba(255, 255, 255, 0.5)" : "rgba(0, 0, 0, 0.5)"
      ctx.fillText(note, leftPadding - 8, y)
    })

    // Draw target note line if specified
    if (targetNote && noteRange.includes(targetNote)) {
      const targetIndex = noteRange.indexOf(targetNote)
      const targetY = topPadding + graphHeight - (targetIndex / (noteRange.length - 1)) * graphHeight
      
      ctx.strokeStyle = isDark ? "rgba(115, 200, 150, 0.6)" : "rgba(75, 160, 110, 0.6)"
      ctx.lineWidth = 2
      ctx.setLineDash([8, 4])
      ctx.beginPath()
      ctx.moveTo(leftPadding, targetY)
      ctx.lineTo(width - rightPadding, targetY)
      ctx.stroke()
      ctx.setLineDash([])

      // Target label
      ctx.fillStyle = isDark ? "rgba(115, 200, 150, 0.8)" : "rgba(75, 160, 110, 0.8)"
      ctx.textAlign = "left"
      ctx.fillText("Target", width - rightPadding - 40, targetY - 10)
    }

    // Draw pitch history
    if (pitchHistory.length > 1) {
      const visibleHistory = pitchHistory.slice(-100) // Show last 100 samples
      
      ctx.beginPath()
      ctx.strokeStyle = isDark ? "hsl(160, 70%, 55%)" : "hsl(160, 70%, 40%)"
      ctx.lineWidth = 3
      ctx.lineCap = "round"
      ctx.lineJoin = "round"

      let lastValidX: number | null = null
      let lastValidY: number | null = null

      visibleHistory.forEach((pitch, index) => {
        const x = leftPadding + (index / (visibleHistory.length - 1)) * graphWidth

        if (pitch.frequency && pitch.noteName) {
          // Calculate Y position based on frequency
          const logFreq = Math.log2(pitch.frequency)
          const logMin = Math.log2(minFreq)
          const logMax = Math.log2(maxFreq)
          const normalizedY = (logFreq - logMin) / (logMax - logMin)
          const y = topPadding + graphHeight - normalizedY * graphHeight

          // Clamp Y to graph bounds
          const clampedY = Math.max(topPadding, Math.min(topPadding + graphHeight, y))

          if (lastValidX !== null && lastValidY !== null) {
            ctx.lineTo(x, clampedY)
          } else {
            ctx.moveTo(x, clampedY)
          }

          lastValidX = x
          lastValidY = clampedY
        } else {
          // Break the line for silence
          if (lastValidX !== null) {
            ctx.stroke()
            ctx.beginPath()
            lastValidX = null
            lastValidY = null
          }
        }
      })

      ctx.stroke()

      // Draw current position dot
      const lastPitch = visibleHistory[visibleHistory.length - 1]
      if (lastPitch?.frequency && lastPitch.noteName) {
        const logFreq = Math.log2(lastPitch.frequency)
        const logMin = Math.log2(minFreq)
        const logMax = Math.log2(maxFreq)
        const normalizedY = (logFreq - logMin) / (logMax - logMin)
        const y = topPadding + graphHeight - normalizedY * graphHeight
        const clampedY = Math.max(topPadding, Math.min(topPadding + graphHeight, y))
        const x = leftPadding + graphWidth

        // Glow effect
        const gradient = ctx.createRadialGradient(x, clampedY, 0, x, clampedY, 15)
        gradient.addColorStop(0, isDark ? "rgba(115, 200, 150, 0.8)" : "rgba(75, 160, 110, 0.8)")
        gradient.addColorStop(1, "transparent")
        ctx.fillStyle = gradient
        ctx.beginPath()
        ctx.arc(x, clampedY, 15, 0, Math.PI * 2)
        ctx.fill()

        // Center dot
        ctx.fillStyle = isDark ? "hsl(160, 70%, 60%)" : "hsl(160, 70%, 45%)"
        ctx.beginPath()
        ctx.arc(x, clampedY, 6, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    // Draw "Listening..." indicator when recording but no pitch detected
    if (isRecording && (!pitchHistory.length || !pitchHistory[pitchHistory.length - 1]?.frequency)) {
      ctx.fillStyle = isDark ? "rgba(255, 255, 255, 0.4)" : "rgba(0, 0, 0, 0.4)"
      ctx.font = "14px sans-serif"
      ctx.textAlign = "center"
      ctx.fillText("Listening... Sing a note!", width / 2, height / 2)
    }

  }, [pitchHistory, targetNote, isRecording, displayRange])

  return (
    <div 
      ref={containerRef} 
      className="w-full h-full rounded-lg overflow-hidden border border-border bg-card"
    >
      <canvas ref={canvasRef} className="w-full h-full" />
    </div>
  )
}
