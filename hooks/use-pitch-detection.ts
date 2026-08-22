"use client"

import { useState, useRef, useCallback, useEffect } from "react"

// Musical note frequencies (A4 = 440 Hz standard tuning)
const NOTE_FREQUENCIES: { [key: string]: number } = {
  "C2": 65.41, "C#2": 69.30, "D2": 73.42, "D#2": 77.78, "E2": 82.41, "F2": 87.31,
  "F#2": 92.50, "G2": 98.00, "G#2": 103.83, "A2": 110.00, "A#2": 116.54, "B2": 123.47,
  "C3": 130.81, "C#3": 138.59, "D3": 146.83, "D#3": 155.56, "E3": 164.81, "F3": 174.61,
  "F#3": 185.00, "G3": 196.00, "G#3": 207.65, "A3": 220.00, "A#3": 233.08, "B3": 246.94,
  "C4": 261.63, "C#4": 277.18, "D4": 293.66, "D#4": 311.13, "E4": 329.63, "F4": 349.23,
  "F#4": 369.99, "G4": 392.00, "G#4": 415.30, "A4": 440.00, "A#4": 466.16, "B4": 493.88,
  "C5": 523.25, "C#5": 554.37, "D5": 587.33, "D#5": 622.25, "E5": 659.25, "F5": 698.46,
  "F#5": 739.99, "G5": 783.99, "G#5": 830.61, "A5": 880.00, "A#5": 932.33, "B5": 987.77,
  "C6": 1046.50
}

const NOTE_NAMES = Object.keys(NOTE_FREQUENCIES)

export interface PitchData {
  frequency: number | null
  noteName: string | null
  cents: number // Deviation from perfect pitch in cents (-50 to +50)
  confidence: number // 0-1
  timestamp: number
}

export interface PitchDetectionState {
  currentPitch: PitchData | null
  pitchHistory: PitchData[]
  isDetecting: boolean
}

export interface PitchDetectionResult extends PitchDetectionState {
  startDetection: (analyser: AnalyserNode, audioContext: AudioContext) => void
  stopDetection: () => void
  clearHistory: () => void
}

// YIN algorithm for robust pitch detection
function detectPitch(buffer: Float32Array, sampleRate: number): { frequency: number; confidence: number } | null {
  const bufferSize = buffer.length
  
  // Check if signal is too quiet (lower threshold for better sensitivity)
  let rms = 0
  for (let i = 0; i < bufferSize; i++) {
    rms += buffer[i] * buffer[i]
  }
  rms = Math.sqrt(rms / bufferSize)
  
  // Lower threshold for better sensitivity (was 0.01)
  if (rms < 0.005) {
    return null // Too quiet
  }

  // Minimum frequency around 65 Hz (C2), maximum around 1100 Hz (C6)
  const minPeriod = Math.floor(sampleRate / 1100)
  const maxPeriod = Math.floor(sampleRate / 65)
  const yinBufferSize = Math.min(maxPeriod, Math.floor(bufferSize / 2))

  // Step 1: Compute the difference function
  const yinBuffer = new Float32Array(yinBufferSize)
  
  for (let tau = 0; tau < yinBufferSize; tau++) {
    let sum = 0
    for (let i = 0; i < yinBufferSize; i++) {
      const delta = buffer[i] - buffer[i + tau]
      sum += delta * delta
    }
    yinBuffer[tau] = sum
  }

  // Step 2: Cumulative mean normalized difference function
  yinBuffer[0] = 1
  let runningSum = 0
  
  for (let tau = 1; tau < yinBufferSize; tau++) {
    runningSum += yinBuffer[tau]
    yinBuffer[tau] = yinBuffer[tau] * tau / runningSum
  }

  // Step 3: Absolute threshold - find the first value below threshold
  const threshold = 0.15 // Lower threshold for better detection (was implicit 0.3)
  let tau = minPeriod
  let bestTau = -1
  let bestValue = 1
  
  while (tau < yinBufferSize) {
    if (yinBuffer[tau] < threshold) {
      // Found a value below threshold, now find the minimum
      while (tau + 1 < yinBufferSize && yinBuffer[tau + 1] < yinBuffer[tau]) {
        tau++
      }
      bestTau = tau
      bestValue = yinBuffer[tau]
      break
    }
    tau++
  }

  // If no value below threshold, find the global minimum
  if (bestTau === -1) {
    for (let t = minPeriod; t < yinBufferSize; t++) {
      if (yinBuffer[t] < bestValue) {
        bestValue = yinBuffer[t]
        bestTau = t
      }
    }
  }

  // Validate detection
  if (bestTau === -1 || bestValue > 0.5) {
    return null
  }

  // Step 4: Parabolic interpolation for sub-sample accuracy
  let refinedTau = bestTau
  if (bestTau > 0 && bestTau < yinBufferSize - 1) {
    const prev = yinBuffer[bestTau - 1]
    const curr = yinBuffer[bestTau]
    const next = yinBuffer[bestTau + 1]
    
    const denominator = 2 * (2 * curr - prev - next)
    if (Math.abs(denominator) > 0.0001) {
      refinedTau = bestTau + (prev - next) / denominator
    }
  }

  const frequency = sampleRate / refinedTau
  
  // Confidence is inversely related to the YIN value (lower is better)
  const confidence = 1 - Math.min(bestValue, 1)

  // Validate frequency range
  if (frequency < 60 || frequency > 1200) {
    return null
  }

  return {
    frequency,
    confidence,
  }
}

// Convert frequency to nearest note and cents deviation
function frequencyToNote(frequency: number): { noteName: string; cents: number } {
  // Find closest note
  let closestNote = "A4"
  let closestDistance = Infinity

  for (const [note, freq] of Object.entries(NOTE_FREQUENCIES)) {
    const distance = Math.abs(Math.log2(frequency / freq))
    if (distance < closestDistance) {
      closestDistance = distance
      closestNote = note
    }
  }

  // Calculate cents deviation
  // cents = 1200 * log2(f1/f2)
  const targetFreq = NOTE_FREQUENCIES[closestNote]
  const cents = Math.round(1200 * Math.log2(frequency / targetFreq))

  return {
    noteName: closestNote,
    cents: Math.max(-50, Math.min(50, cents)), // Clamp to -50 to +50
  }
}

export function usePitchDetection(): PitchDetectionResult {
  const [state, setState] = useState<PitchDetectionState>({
    currentPitch: null,
    pitchHistory: [],
    isDetecting: false,
  })

  const animationFrameRef = useRef<number | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const bufferRef = useRef<any>(null)

  // Smoothing buffer for pitch stabilization
  const pitchSmoothingRef = useRef<number[]>([])
  const SMOOTHING_WINDOW = 3 // Number of frames to average

  const detectPitchFrame = useCallback(() => {
    if (!analyserRef.current || !audioContextRef.current || !bufferRef.current) {
      return
    }

    const analyser = analyserRef.current
    const sampleRate = audioContextRef.current.sampleRate
    const buffer = bufferRef.current

    // Get time domain data
    analyser.getFloatTimeDomainData(buffer)

    const result = detectPitch(buffer, sampleRate)
    const timestamp = Date.now()

    let pitchData: PitchData

    if (result && result.frequency > 60 && result.frequency < 1200 && result.confidence > 0.5) {
      // Add to smoothing buffer
      pitchSmoothingRef.current.push(result.frequency)
      if (pitchSmoothingRef.current.length > SMOOTHING_WINDOW) {
        pitchSmoothingRef.current.shift()
      }

      // Calculate median frequency for stability (removes outliers)
      const sortedFreqs = [...pitchSmoothingRef.current].sort((a, b) => a - b)
      const medianFreq = sortedFreqs[Math.floor(sortedFreqs.length / 2)]

      const noteInfo = frequencyToNote(medianFreq)
      pitchData = {
        frequency: medianFreq,
        noteName: noteInfo.noteName,
        cents: noteInfo.cents,
        confidence: result.confidence,
        timestamp,
      }
    } else {
      // Clear smoothing buffer on silence
      if (pitchSmoothingRef.current.length > 0) {
        pitchSmoothingRef.current = []
      }
      pitchData = {
        frequency: null,
        noteName: null,
        cents: 0,
        confidence: 0,
        timestamp,
      }
    }

    setState(prev => ({
      ...prev,
      currentPitch: pitchData,
      pitchHistory: [...prev.pitchHistory.slice(-300), pitchData], // Keep last 300 samples for better analysis
    }))

    animationFrameRef.current = requestAnimationFrame(detectPitchFrame)
  }, [])

  const startDetection = useCallback((analyser: AnalyserNode, audioContext: AudioContext) => {
    analyserRef.current = analyser
    audioContextRef.current = audioContext
    
    // Create buffer for time domain data
    bufferRef.current = new Float32Array(analyser.fftSize)

    setState(prev => ({
      ...prev,
      isDetecting: true,
      pitchHistory: [],
    }))

    detectPitchFrame()
  }, [detectPitchFrame])

  const stopDetection = useCallback(() => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current)
      animationFrameRef.current = null
    }

    setState(prev => ({
      ...prev,
      isDetecting: false,
      currentPitch: null,
    }))
  }, [])

  const clearHistory = useCallback(() => {
    setState(prev => ({
      ...prev,
      pitchHistory: [],
    }))
  }, [])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }
  }, [])

  return {
    ...state,
    startDetection,
    stopDetection,
    clearHistory,
  }
}

// Export utilities for use in other components
export { NOTE_FREQUENCIES, NOTE_NAMES, frequencyToNote }
