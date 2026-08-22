"use client"

import { useState, useRef, useCallback, useEffect } from "react"

export interface AudioCaptureState {
  isRecording: boolean
  isInitialized: boolean
  error: string | null
  audioLevel: number
}

export interface AudioCaptureResult extends AudioCaptureState {
  startRecording: () => Promise<void>
  stopRecording: () => void
  analyserNode: AnalyserNode | null
  audioContext: AudioContext | null
}

export function useAudioCapture(): AudioCaptureResult {
  const [state, setState] = useState<AudioCaptureState>({
    isRecording: false,
    isInitialized: false,
    error: null,
    audioLevel: 0,
  })

  const audioContextRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null)
  const gainNodeRef = useRef<GainNode | null>(null)
  const highPassFilterRef = useRef<BiquadFilterNode | null>(null)
  const lowPassFilterRef = useRef<BiquadFilterNode | null>(null)
  const compressorRef = useRef<DynamicsCompressorNode | null>(null)
  const animationFrameRef = useRef<number | null>(null)

  const updateAudioLevel = useCallback(() => {
    if (!analyserRef.current) return

    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount)
    analyserRef.current.getByteFrequencyData(dataArray)

    // Calculate RMS (Root Mean Square) for audio level - focus on voice frequencies (80Hz - 1100Hz)
    const sampleRate = audioContextRef.current?.sampleRate || 44100
    const binWidth = sampleRate / (analyserRef.current.fftSize || 2048)
    const startBin = Math.floor(80 / binWidth)
    const endBin = Math.min(Math.floor(1100 / binWidth), dataArray.length)
    
    let sum = 0
    let count = 0
    for (let i = startBin; i < endBin; i++) {
      sum += dataArray[i] * dataArray[i]
      count++
    }
    const rms = Math.sqrt(sum / count)
    const normalizedLevel = Math.min(rms / 128, 1) // Normalize to 0-1

    setState(prev => ({ ...prev, audioLevel: normalizedLevel }))
    
    animationFrameRef.current = requestAnimationFrame(updateAudioLevel)
  }, [])

  const startRecording = useCallback(async () => {
    try {
      setState(prev => ({ ...prev, error: null }))

      // Request microphone access with optimized settings for voice clarity
      // Disable browser's built-in processing for cleaner pitch detection
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false, // Disable for clearer voice capture
          noiseSuppression: false, // Disable - we'll do our own filtering
          autoGainControl: true,   // Keep for consistent volume
          sampleRate: 44100,
          channelCount: 1,         // Mono for voice
        },
      })

      streamRef.current = stream

      // Create audio context with optimal sample rate
      const audioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)({
        sampleRate: 44100,
        latencyHint: 'interactive',
      })
      audioContextRef.current = audioContext

      // Resume if suspended (required for some browsers)
      if (audioContext.state === "suspended") {
        await audioContext.resume()
      }

      // Create source from microphone
      const source = audioContext.createMediaStreamSource(stream)
      sourceRef.current = source

      // Create high-pass filter to remove low frequency noise (below 80Hz)
      const highPassFilter = audioContext.createBiquadFilter()
      highPassFilter.type = "highpass"
      highPassFilter.frequency.value = 80
      highPassFilter.Q.value = 0.7
      highPassFilterRef.current = highPassFilter

      // Create low-pass filter to remove high frequency noise (above 1100Hz for singing)
      const lowPassFilter = audioContext.createBiquadFilter()
      lowPassFilter.type = "lowpass"
      lowPassFilter.frequency.value = 1200
      lowPassFilter.Q.value = 0.7
      lowPassFilterRef.current = lowPassFilter

      // Create compressor for better voice clarity and consistent levels
      const compressor = audioContext.createDynamicsCompressor()
      compressor.threshold.value = -30
      compressor.knee.value = 20
      compressor.ratio.value = 3
      compressor.attack.value = 0.005
      compressor.release.value = 0.1
      compressorRef.current = compressor

      // Create gain node for amplification
      const gainNode = audioContext.createGain()
      gainNode.gain.value = 1.5 // Boost signal slightly
      gainNodeRef.current = gainNode

      // Create analyser node for frequency analysis
      const analyser = audioContext.createAnalyser()
      analyser.fftSize = 4096 // Larger FFT for better frequency resolution
      analyser.smoothingTimeConstant = 0.4 // Less smoothing for more responsive detection
      analyser.minDecibels = -90
      analyser.maxDecibels = -10
      analyserRef.current = analyser

      // Connect the audio processing chain:
      // Source -> High-pass -> Low-pass -> Compressor -> Gain -> Analyser
      source.connect(highPassFilter)
      highPassFilter.connect(lowPassFilter)
      lowPassFilter.connect(compressor)
      compressor.connect(gainNode)
      gainNode.connect(analyser)

      setState({
        isRecording: true,
        isInitialized: true,
        error: null,
        audioLevel: 0,
      })

      // Start monitoring audio levels
      updateAudioLevel()

    } catch (err) {
      let errorMessage = "Failed to access microphone"
      
      if (err instanceof Error) {
        if (err.name === "NotAllowedError") {
          errorMessage = "Microphone access denied. Please allow microphone access in your browser settings."
        } else if (err.name === "NotFoundError") {
          errorMessage = "No microphone found. Please connect a microphone and try again."
        } else if (err.name === "NotReadableError") {
          errorMessage = "Microphone is in use by another application."
        } else {
          errorMessage = err.message
        }
      }

      setState(prev => ({
        ...prev,
        isRecording: false,
        error: errorMessage,
      }))
    }
  }, [updateAudioLevel])

  const stopRecording = useCallback(() => {
    // Cancel animation frame
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current)
      animationFrameRef.current = null
    }

    // Disconnect all audio nodes
    if (sourceRef.current) {
      sourceRef.current.disconnect()
      sourceRef.current = null
    }

    if (highPassFilterRef.current) {
      highPassFilterRef.current.disconnect()
      highPassFilterRef.current = null
    }

    if (lowPassFilterRef.current) {
      lowPassFilterRef.current.disconnect()
      lowPassFilterRef.current = null
    }

    if (compressorRef.current) {
      compressorRef.current.disconnect()
      compressorRef.current = null
    }

    if (gainNodeRef.current) {
      gainNodeRef.current.disconnect()
      gainNodeRef.current = null
    }

    // Stop all tracks
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }

    // Close audio context
    if (audioContextRef.current) {
      audioContextRef.current.close()
      audioContextRef.current = null
    }

    analyserRef.current = null

    setState({
      isRecording: false,
      isInitialized: false,
      error: null,
      audioLevel: 0,
    })
  }, [])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopRecording()
    }
  }, [stopRecording])

  return {
    ...state,
    startRecording,
    stopRecording,
    analyserNode: analyserRef.current,
    audioContext: audioContextRef.current,
  }
}
