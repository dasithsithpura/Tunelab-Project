"use client"

import { useState, useRef, useEffect } from "react"
import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport } from "ai"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Bot, Send, X, User, Loader2, AlertCircle } from "lucide-react"
import { cn } from "@/lib/utils"

interface PerformanceContext {
  overallScore: number
  pitchAccuracy: number
  consistency: number
  averageDeviation: number
  exerciseName?: string
  problematicAreas: string[]
}

interface AICoachChatProps {
  isOpen: boolean
  onClose: () => void
  performanceContext?: PerformanceContext
}

export function AICoachChat({ isOpen, onClose, performanceContext }: AICoachChatProps) {
  const [input, setInput] = useState("")
  const [billingError, setBillingError] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  
  const { messages, sendMessage, status, error } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/ai-coach-chat",
      prepareSendMessagesRequest: ({ id, messages }) => ({
        body: {
          messages,
          id,
          performanceContext,
        },
      }),
    }),
    onError: (err) => {
      // Check if it's a billing error
      if (err.message?.includes('credit card') || err.message?.includes('402')) {
        setBillingError(true)
      }
    },
  })

  const isLoading = status === "streaming" || status === "submitted"

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || isLoading) return
    sendMessage({ text: input })
    setInput("")
  }

  // Get text content from message parts
  const getMessageText = (parts: Array<{ type: string; text?: string }>) => {
    return parts
      .filter((part): part is { type: "text"; text: string } => part.type === "text")
      .map((part) => part.text)
      .join("")
  }

  if (!isOpen) return null

  return (
    <Card className="fixed bottom-4 right-4 w-96 max-w-[calc(100vw-2rem)] z-50 shadow-xl border-primary/20">
      <CardHeader className="pb-3 flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2 text-base">
          <Bot className="h-5 w-5 text-primary" />
          Ask AI Coach
        </CardTitle>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={onClose}
        >
          <X className="h-4 w-4" />
        </Button>
      </CardHeader>

      <CardContent className="p-0">
        {/* Billing Error Notice */}
        {billingError && (
          <div className="mx-4 mt-4 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-sm">
            <div className="flex items-start gap-2 text-amber-700 dark:text-amber-400">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">AI Chat Unavailable</p>
                <p className="text-xs mt-1 opacity-80">
                  To enable AI chat, please add a credit card to your Vercel account at vercel.com
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Messages */}
        <ScrollArea className="h-80 px-4" ref={scrollRef}>
          <div className="space-y-4 py-4">
            {messages.length === 0 && !billingError && (
              <div className="text-center text-sm text-muted-foreground py-8">
                <Bot className="h-10 w-10 mx-auto mb-3 text-primary/50" />
                <p className="font-medium text-foreground mb-1">Ask me anything!</p>
                <p>I can help with breathing techniques, pitch control, vocal exercises, and more.</p>
              </div>
            )}
            
            {messages.map((message) => (
              <div
                key={message.id}
                className={cn(
                  "flex gap-3",
                  message.role === "user" ? "flex-row-reverse" : "flex-row"
                )}
              >
                <div
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                    message.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted"
                  )}
                >
                  {message.role === "user" ? (
                    <User className="h-4 w-4" />
                  ) : (
                    <Bot className="h-4 w-4" />
                  )}
                </div>
                <div
                  className={cn(
                    "rounded-lg px-3 py-2 text-sm max-w-[75%]",
                    message.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-foreground"
                  )}
                >
                  {getMessageText(message.parts as Array<{ type: string; text?: string }>)}
                </div>
              </div>
            ))}

            {isLoading && messages[messages.length - 1]?.role === "user" && (
              <div className="flex gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="rounded-lg px-3 py-2 bg-muted">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Input */}
        <div className="border-t border-border p-4">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={billingError ? "AI chat unavailable..." : "Ask about singing..."}
              disabled={isLoading || billingError}
              className="flex-1"
            />
            <Button 
              type="submit" 
              size="icon" 
              disabled={!input.trim() || isLoading || billingError}
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
          
          {/* Quick suggestions */}
          {messages.length === 0 && !billingError && (
            <div className="mt-3 flex flex-wrap gap-2">
              {[
                "How do I improve my breathing?",
                "Tips for hitting high notes",
                "How to warm up my voice?",
              ].map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => {
                    sendMessage({ text: suggestion })
                  }}
                  className="text-xs px-2 py-1 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
