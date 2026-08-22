"use client"

import { useState, useRef, useCallback, useEffect } from "react"

export interface KaraokeAudioState {
  isPlaying: boolean
  isRecording: boolean
  karaokeLoaded: boolean
  karaokeDuration: number
  currentTime: number
  voiceGain: number
  karaokeGain: number
  reverbLevel: number
  eqLow: number
  eqMid: number
  eqHigh: number
  noiseReduction: boolean
  error: string | null
}

export interface RecordedAudio {
  blob: Blob
  url: string
  duration: number
}

export interface KaraokeAudioResult extends KaraokeAudioState {
  loadKaraokeFile: (file: File) => Promise<void>
  startPlayback: () => Promise<void>
  stopPlayback: () => void
  pausePlayback: () => void
  seekTo: (time: number) => void
  setVoiceGain: (gain: number) => void
  setKaraokeGain: (gain: number) => void
  setReverbLevel: (level: number) => void
  setEqLow: (level: number) => void
  setEqMid: (level: number) => void
  setEqHigh: (level: number) => void
  setNoiseReduction: (enabled: boolean) => void
  getMixedAudio: () => Promise<RecordedAudio | null>
  getVoiceOnly: () => RecordedAudio | null
  analyserNode: AnalyserNode | null
  audioContext: AudioContext | null
  resetSession: () => void
}

export function useKaraokeAudio(): KaraokeAudioResult {
  const [state, setState] = useState<KaraokeAudioState>({
    isPlaying: false,
    isRecording: false,
    karaokeLoaded: false,
    karaokeDuration: 0,
    currentTime: 0,
    voiceGain: 1,
    karaokeGain: 0.7,
    reverbLevel: 0.2,
    eqLow: 0,
    eqMid: 0,
    eqHigh: 0,
    noiseReduction: true,
    error: null,
  })

  // Audio context and nodes
  const audioContextRef = useRef<AudioContext | null>(null)
  const karaokeBufferRef = useRef<AudioBuffer | null>(null)
  const karaokeSourceRef = useRef<AudioBufferSourceNode | null>(null)
  const voiceStreamRef = useRef<MediaStream | null>(null)
  const voiceSourceRef = useRef<MediaStreamAudioSourceNode | null>(null)

  // Effect nodes
  const voiceGainNodeRef = useRef<GainNode | null>(null)
  const karaokeGainNodeRef = useRef<GainNode | null>(null)
  const reverbNodeRef = useRef<ConvolverNode | null>(null)
  const reverbGainNodeRef = useRef<GainNode | null>(null)
  const dryGainNodeRef = useRef<GainNode | null>(null)
  const eqLowRef = useRef<BiquadFilterNode | null>(null)
  const eqMidRef = useRef<BiquadFilterNode | null>(null)
  const eqHighRef = useRef<BiquadFilterNode | null>(null)
  const compressorRef = useRef<DynamicsCompressorNode | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)

  // Recording
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const recordedChunksRef = useRef<Blob[]>([])
  const voiceRecordedBlobRef = useRef<Blob | null>(null)
  const recordingStartTimeRef = useRef<number>(0)
  const recordingDurationRef = useRef<number>(0)

  // Mixed audio destination
  const mixedDestinationRef = useRef<MediaStreamAudioDestinationNode | null>(null)
  const mixedRecorderRef = useRef<MediaRecorder | null>(null)
  const mixedChunksRef = useRef<Blob[]>([])

  // Playback timing
  const playbackStartTimeRef = useRef<number>(0)
  const pausedAtRef = useRef<number>(0)
  const animationFrameRef = useRef<number | null>(null)

  // Create impulse response for reverb
  const createImpulseResponse = useCallback((ctx: AudioContext, duration: number = 2, decay: number = 2): AudioBuffer => {
    const sampleRate = ctx.sampleRate
    const length = sampleRate * duration
    const impulse = ctx.createBuffer(2, length, sampleRate)

    for (let channel = 0; channel < 2; channel++) {
      const channelData = impulse.getChannelData(channel)
      for (let i = 0; i < length; i++) {
        channelData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay)
      }
    }

    return impulse
  }, [])

  // Initialize audio context and nodes
  const initializeAudioContext = useCallback(async () => {
    if (audioContextRef.current) return audioContextRef.current

    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)({
      sampleRate: 44100,
    })

    if (ctx.state === "suspended") {
      await ctx.resume()
    }

    audioContextRef.current = ctx

    // Create analyser
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 2048
    analyser.smoothingTimeConstant = 0.8
    analyserRef.current = analyser

    // Create gain nodes
    voiceGainNodeRef.current = ctx.createGain()
    voiceGainNodeRef.current.gain.value = state.voiceGain

    karaokeGainNodeRef.current = ctx.createGain()
    karaokeGainNodeRef.current.gain.value = state.karaokeGain

    // Create EQ filters
    eqLowRef.current = ctx.createBiquadFilter()
    eqLowRef.current.type = "lowshelf"
    eqLowRef.current.frequency.value = 320
    eqLowRef.current.gain.value = state.eqLow

    eqMidRef.current = ctx.createBiquadFilter()
    eqMidRef.current.type = "peaking"
    eqMidRef.current.frequency.value = 1000
    eqMidRef.current.Q.value = 0.5
    eqMidRef.current.gain.value = state.eqMid

    eqHighRef.current = ctx.createBiquadFilter()
    eqHighRef.current.type = "highshelf"
    eqHighRef.current.frequency.value = 3200
    eqHighRef.current.gain.value = state.eqHigh

    // Create compressor for voice clarity and normalization
    compressorRef.current = ctx.createDynamicsCompressor()
    compressorRef.current.threshold.value = -24 // Start compressing at -24dB
    compressorRef.current.knee.value = 30 // Soft knee for natural sound
    compressorRef.current.ratio.value = 4 // 4:1 compression ratio
    compressorRef.current.attack.value = 0.003 // Fast attack for voice
    compressorRef.current.release.value = 0.25 // Medium release

    // Create reverb
    reverbNodeRef.current = ctx.createConvolver()
    reverbNodeRef.current.buffer = createImpulseResponse(ctx)

    reverbGainNodeRef.current = ctx.createGain()
    reverbGainNodeRef.current.gain.value = state.reverbLevel

    dryGainNodeRef.current = ctx.createGain()
    dryGainNodeRef.current.gain.value = 1 - state.reverbLevel

    // Create mixed audio destination for recording
    mixedDestinationRef.current = ctx.createMediaStreamDestination()

    return ctx
  }, [createImpulseResponse, state.voiceGain, state.karaokeGain, state.eqLow, state.eqMid, state.eqHigh, state.reverbLevel])

  // Load karaoke file
  const loadKaraokeFile = useCallback(async (file: File) => {
    try {
      setState(prev => ({ ...prev, error: null, karaokeLoaded: false }))

      const ctx = await initializeAudioContext()
      const arrayBuffer = await file.arrayBuffer()
      const audioBuffer = await ctx.decodeAudioData(arrayBuffer)

      karaokeBufferRef.current = audioBuffer

      setState(prev => ({
        ...prev,
        karaokeLoaded: true,
        karaokeDuration: audioBuffer.duration,
        currentTime: 0,
      }))
    } catch (err) {
      setState(prev => ({
        ...prev,
        error: err instanceof Error ? err.message : "Failed to load audio file",
      }))
    }
  }, [initializeAudioContext])

  // Update current time during playback
  const updateCurrentTime = useCallback(() => {
    if (!audioContextRef.current || !state.isPlaying) return

    const elapsed = audioContextRef.current.currentTime - playbackStartTimeRef.current + pausedAtRef.current
    const duration = state.karaokeDuration

    if (elapsed >= duration) {
      stopPlayback()
      return
    }

    setState(prev => ({ ...prev, currentTime: elapsed }))
    animationFrameRef.current = requestAnimationFrame(updateCurrentTime)
  }, [state.isPlaying, state.karaokeDuration])

  // Stop playback function (defined before startPlayback to avoid circular dependency)
  const stopPlayback = useCallback(() => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current)
      animationFrameRef.current = null
    }

    // Stop karaoke source
    if (karaokeSourceRef.current) {
      try {
        karaokeSourceRef.current.stop()
      } catch {
        // Already stopped
      }
      karaokeSourceRef.current.disconnect()
      karaokeSourceRef.current = null
    }

    // Stop voice recording
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop()
    }

    // Stop mixed recording
    if (mixedRecorderRef.current && mixedRecorderRef.current.state !== "inactive") {
      mixedRecorderRef.current.stop()
    }

    // Disconnect voice source
    if (voiceSourceRef.current) {
      voiceSourceRef.current.disconnect()
      voiceSourceRef.current = null
    }

    // Stop voice stream
    if (voiceStreamRef.current) {
      voiceStreamRef.current.getTracks().forEach(track => track.stop())
      voiceStreamRef.current = null
    }

    recordingDurationRef.current = (Date.now() - recordingStartTimeRef.current) / 1000

    pausedAtRef.current = 0

    setState(prev => ({
      ...prev,
      isPlaying: false,
      isRecording: false,
      currentTime: 0,
    }))
  }, [])

  // Start playback with voice recording
  const startPlayback = useCallback(async () => {
    if (!karaokeBufferRef.current) {
      setState(prev => ({ ...prev, error: "No karaoke file loaded" }))
      return
    }

    try {
      const ctx = await initializeAudioContext()

      // Request microphone access with optimized settings for clear voice capture
      // Disable browser processing when user doesn't want noise reduction
      // This gives cleaner audio for pitch detection
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false, // Disable for cleaner recording
          noiseSuppression: state.noiseReduction,
          autoGainControl: true, // Keep for consistent volume levels
          sampleRate: 44100,
          channelCount: 1, // Mono for voice
        },
      })

      voiceStreamRef.current = stream

      // Create voice source
      const voiceSource = ctx.createMediaStreamSource(stream)
      voiceSourceRef.current = voiceSource

      // Create karaoke source
      const karaokeSource = ctx.createBufferSource()
      karaokeSource.buffer = karaokeBufferRef.current
      karaokeSourceRef.current = karaokeSource

      // Connect voice chain: source -> EQ -> compressor -> gain -> reverb split -> analyser -> destination
      voiceSource.connect(eqLowRef.current!)
      eqLowRef.current!.connect(eqMidRef.current!)
      eqMidRef.current!.connect(eqHighRef.current!)
      eqHighRef.current!.connect(compressorRef.current!) // Add compressor for clarity
      compressorRef.current!.connect(voiceGainNodeRef.current!)

      // Reverb split
      voiceGainNodeRef.current!.connect(dryGainNodeRef.current!)
      voiceGainNodeRef.current!.connect(reverbNodeRef.current!)
      reverbNodeRef.current!.connect(reverbGainNodeRef.current!)

      // Merge dry and wet signals
      dryGainNodeRef.current!.connect(analyserRef.current!)
      reverbGainNodeRef.current!.connect(analyserRef.current!)

      // Connect analyser to destinations
      analyserRef.current!.connect(ctx.destination)
      analyserRef.current!.connect(mixedDestinationRef.current!)

      // Connect karaoke
      karaokeSource.connect(karaokeGainNodeRef.current!)
      karaokeGainNodeRef.current!.connect(ctx.destination)
      karaokeGainNodeRef.current!.connect(mixedDestinationRef.current!)

      // Setup voice-only recording with high quality
      recordedChunksRef.current = []
      const voiceOnlyDestination = ctx.createMediaStreamDestination()
      dryGainNodeRef.current!.connect(voiceOnlyDestination)
      reverbGainNodeRef.current!.connect(voiceOnlyDestination)

      // Select best available codec with higher bitrate
      const voiceMimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') 
        ? 'audio/webm;codecs=opus' 
        : MediaRecorder.isTypeSupported('audio/webm') 
          ? 'audio/webm' 
          : 'audio/mp4'
      
      const voiceRecorder = new MediaRecorder(voiceOnlyDestination.stream, {
        mimeType: voiceMimeType,
        audioBitsPerSecond: 128000, // 128kbps for good voice quality
      })
      voiceRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          recordedChunksRef.current.push(e.data)
        }
      }
      voiceRecorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: voiceRecorder.mimeType })
        voiceRecordedBlobRef.current = blob
      }
      mediaRecorderRef.current = voiceRecorder

      // Setup mixed recording with high quality
      mixedChunksRef.current = []
      const mixedMimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') 
        ? 'audio/webm;codecs=opus' 
        : MediaRecorder.isTypeSupported('audio/webm') 
          ? 'audio/webm' 
          : 'audio/mp4'
      
      const mixedRecorder = new MediaRecorder(mixedDestinationRef.current!.stream, {
        mimeType: mixedMimeType,
        audioBitsPerSecond: 192000, // 192kbps for mixed audio
      })
      mixedRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          mixedChunksRef.current.push(e.data)
        }
      }
      mixedRecorderRef.current = mixedRecorder

      // Start recording
      voiceRecorder.start(100)
      mixedRecorder.start(100)
      recordingStartTimeRef.current = Date.now()

      // Start karaoke playback
      playbackStartTimeRef.current = ctx.currentTime
      karaokeSource.start(0, pausedAtRef.current)

      karaokeSource.onended = () => {
        if (state.isPlaying) {
          stopPlayback()
        }
      }

      setState(prev => ({
        ...prev,
        isPlaying: true,
        isRecording: true,
        error: null,
      }))

      // Start time update loop
      animationFrameRef.current = requestAnimationFrame(updateCurrentTime)

    } catch (err) {
      let errorMessage = "Failed to start playback"
      if (err instanceof Error) {
        if (err.name === "NotAllowedError") {
          errorMessage = "Microphone access denied"
        } else {
          errorMessage = err.message
        }
      }
      setState(prev => ({ ...prev, error: errorMessage }))
    }
  }, [initializeAudioContext, state.noiseReduction, state.isPlaying, updateCurrentTime, stopPlayback])

  // Pause playback
  const pausePlayback = useCallback(() => {
    if (!state.isPlaying) return

    pausedAtRef.current = state.currentTime

    if (karaokeSourceRef.current) {
      try {
        karaokeSourceRef.current.stop()
      } catch {
        // Already stopped
      }
      karaokeSourceRef.current = null
    }

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current)
      animationFrameRef.current = null
    }

    setState(prev => ({ ...prev, isPlaying: false }))
  }, [state.isPlaying, state.currentTime])

  // Seek to time
  const seekTo = useCallback((time: number) => {
    pausedAtRef.current = Math.max(0, Math.min(time, state.karaokeDuration))
    setState(prev => ({ ...prev, currentTime: pausedAtRef.current }))
  }, [state.karaokeDuration])

  // Gain and effect setters
  const setVoiceGain = useCallback((gain: number) => {
    if (voiceGainNodeRef.current) {
      voiceGainNodeRef.current.gain.value = gain
    }
    setState(prev => ({ ...prev, voiceGain: gain }))
  }, [])

  const setKaraokeGain = useCallback((gain: number) => {
    if (karaokeGainNodeRef.current) {
      karaokeGainNodeRef.current.gain.value = gain
    }
    setState(prev => ({ ...prev, karaokeGain: gain }))
  }, [])

  const setReverbLevel = useCallback((level: number) => {
    if (reverbGainNodeRef.current && dryGainNodeRef.current) {
      reverbGainNodeRef.current.gain.value = level
      dryGainNodeRef.current.gain.value = 1 - level * 0.5
    }
    setState(prev => ({ ...prev, reverbLevel: level }))
  }, [])

  const setEqLow = useCallback((level: number) => {
    if (eqLowRef.current) {
      eqLowRef.current.gain.value = level
    }
    setState(prev => ({ ...prev, eqLow: level }))
  }, [])

  const setEqMid = useCallback((level: number) => {
    if (eqMidRef.current) {
      eqMidRef.current.gain.value = level
    }
    setState(prev => ({ ...prev, eqMid: level }))
  }, [])

  const setEqHigh = useCallback((level: number) => {
    if (eqHighRef.current) {
      eqHighRef.current.gain.value = level
    }
    setState(prev => ({ ...prev, eqHigh: level }))
  }, [])

  const setNoiseReduction = useCallback((enabled: boolean) => {
    setState(prev => ({ ...prev, noiseReduction: enabled }))
  }, [])

  // Get mixed audio
  const getMixedAudio = useCallback(async (): Promise<RecordedAudio | null> => {
    if (mixedChunksRef.current.length === 0) return null

    const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4'
    const blob = new Blob(mixedChunksRef.current, { type: mimeType })
    const url = URL.createObjectURL(blob)

    return {
      blob,
      url,
      duration: recordingDurationRef.current,
    }
  }, [])

  // Get voice only audio
  const getVoiceOnly = useCallback((): RecordedAudio | null => {
    if (!voiceRecordedBlobRef.current) return null

    const url = URL.createObjectURL(voiceRecordedBlobRef.current)

    return {
      blob: voiceRecordedBlobRef.current,
      url,
      duration: recordingDurationRef.current,
    }
  }, [])

  // Reset session
  const resetSession = useCallback(() => {
    stopPlayback()
    
    recordedChunksRef.current = []
    mixedChunksRef.current = []
    voiceRecordedBlobRef.current = null
    pausedAtRef.current = 0

    setState(prev => ({
      ...prev,
      currentTime: 0,
      isPlaying: false,
      isRecording: false,
    }))
  }, [stopPlayback])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopPlayback()
      if (audioContextRef.current) {
        audioContextRef.current.close()
      }
    }
  }, [stopPlayback])

  return {
    ...state,
    loadKaraokeFile,
    startPlayback,
    stopPlayback,
    pausePlayback,
    seekTo,
    setVoiceGain,
    setKaraokeGain,
    setReverbLevel,
    setEqLow,
    setEqMid,
    setEqHigh,
    setNoiseReduction,
    getMixedAudio,
    getVoiceOnly,
    analyserNode: analyserRef.current,
    audioContext: audioContextRef.current,
    resetSession,
  }
}
