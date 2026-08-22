"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Mic, Music, Waves, Volume2, Shield } from "lucide-react"

interface AudioMixerProps {
  voiceGain: number
  karaokeGain: number
  reverbLevel: number
  eqLow: number
  eqMid: number
  eqHigh: number
  noiseReduction: boolean
  onVoiceGainChange: (value: number) => void
  onKaraokeGainChange: (value: number) => void
  onReverbLevelChange: (value: number) => void
  onEqLowChange: (value: number) => void
  onEqMidChange: (value: number) => void
  onEqHighChange: (value: number) => void
  onNoiseReductionChange: (enabled: boolean) => void
  disabled?: boolean
}

export function AudioMixer({
  voiceGain,
  karaokeGain,
  reverbLevel,
  eqLow,
  eqMid,
  eqHigh,
  noiseReduction,
  onVoiceGainChange,
  onKaraokeGainChange,
  onReverbLevelChange,
  onEqLowChange,
  onEqMidChange,
  onEqHighChange,
  onNoiseReductionChange,
  disabled = false,
}: AudioMixerProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Volume2 className="h-4 w-4 text-primary" />
          Audio Mixer
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Volume Controls */}
        <div className="space-y-4">
          <h4 className="text-sm font-medium text-foreground">Volume</h4>
          
          {/* Voice Gain */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-sm flex items-center gap-2 text-muted-foreground">
                <Mic className="h-3.5 w-3.5" />
                Voice
              </Label>
              <span className="text-xs text-muted-foreground w-10 text-right">
                {Math.round(voiceGain * 100)}%
              </span>
            </div>
            <Slider
              value={[voiceGain]}
              min={0}
              max={2}
              step={0.05}
              onValueChange={([v]) => onVoiceGainChange(v)}
              disabled={disabled}
              className="[&_[role=slider]]:h-3 [&_[role=slider]]:w-3"
            />
          </div>

          {/* Karaoke Gain */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-sm flex items-center gap-2 text-muted-foreground">
                <Music className="h-3.5 w-3.5" />
                Music
              </Label>
              <span className="text-xs text-muted-foreground w-10 text-right">
                {Math.round(karaokeGain * 100)}%
              </span>
            </div>
            <Slider
              value={[karaokeGain]}
              min={0}
              max={1.5}
              step={0.05}
              onValueChange={([v]) => onKaraokeGainChange(v)}
              disabled={disabled}
              className="[&_[role=slider]]:h-3 [&_[role=slider]]:w-3"
            />
          </div>
        </div>

        {/* Effects */}
        <div className="space-y-4">
          <h4 className="text-sm font-medium text-foreground">Effects</h4>
          
          {/* Reverb */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-sm flex items-center gap-2 text-muted-foreground">
                <Waves className="h-3.5 w-3.5" />
                Reverb
              </Label>
              <span className="text-xs text-muted-foreground w-10 text-right">
                {Math.round(reverbLevel * 100)}%
              </span>
            </div>
            <Slider
              value={[reverbLevel]}
              min={0}
              max={1}
              step={0.05}
              onValueChange={([v]) => onReverbLevelChange(v)}
              disabled={disabled}
              className="[&_[role=slider]]:h-3 [&_[role=slider]]:w-3"
            />
          </div>
        </div>

        {/* EQ */}
        <div className="space-y-4">
          <h4 className="text-sm font-medium text-foreground">Equalizer</h4>
          
          <div className="grid grid-cols-3 gap-3">
            {/* Low */}
            <div className="space-y-2">
              <div className="flex flex-col items-center">
                <span className="text-xs text-muted-foreground mb-1">Low</span>
                <span className="text-xs font-medium text-foreground">
                  {eqLow > 0 ? `+${eqLow}` : eqLow}dB
                </span>
              </div>
              <div className="flex justify-center">
                <Slider
                  value={[eqLow]}
                  min={-12}
                  max={12}
                  step={1}
                  orientation="vertical"
                  onValueChange={([v]) => onEqLowChange(v)}
                  disabled={disabled}
                  className="h-20 [&_[role=slider]]:h-3 [&_[role=slider]]:w-3"
                />
              </div>
            </div>

            {/* Mid */}
            <div className="space-y-2">
              <div className="flex flex-col items-center">
                <span className="text-xs text-muted-foreground mb-1">Mid</span>
                <span className="text-xs font-medium text-foreground">
                  {eqMid > 0 ? `+${eqMid}` : eqMid}dB
                </span>
              </div>
              <div className="flex justify-center">
                <Slider
                  value={[eqMid]}
                  min={-12}
                  max={12}
                  step={1}
                  orientation="vertical"
                  onValueChange={([v]) => onEqMidChange(v)}
                  disabled={disabled}
                  className="h-20 [&_[role=slider]]:h-3 [&_[role=slider]]:w-3"
                />
              </div>
            </div>

            {/* High */}
            <div className="space-y-2">
              <div className="flex flex-col items-center">
                <span className="text-xs text-muted-foreground mb-1">High</span>
                <span className="text-xs font-medium text-foreground">
                  {eqHigh > 0 ? `+${eqHigh}` : eqHigh}dB
                </span>
              </div>
              <div className="flex justify-center">
                <Slider
                  value={[eqHigh]}
                  min={-12}
                  max={12}
                  step={1}
                  orientation="vertical"
                  onValueChange={([v]) => onEqHighChange(v)}
                  disabled={disabled}
                  className="h-20 [&_[role=slider]]:h-3 [&_[role=slider]]:w-3"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Noise Reduction */}
        <div className="flex items-center justify-between pt-2 border-t border-border">
          <Label className="text-sm flex items-center gap-2 text-muted-foreground">
            <Shield className="h-3.5 w-3.5" />
            Noise Reduction
          </Label>
          <Switch
            checked={noiseReduction}
            onCheckedChange={onNoiseReductionChange}
            disabled={disabled}
          />
        </div>
      </CardContent>
    </Card>
  )
}
