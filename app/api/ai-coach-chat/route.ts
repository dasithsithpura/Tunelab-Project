import {
  convertToModelMessages,
  streamText,
  UIMessage,
} from 'ai'
import { groq } from '@ai-sdk/groq'

export const maxDuration = 30

interface ChatRequest {
  messages: UIMessage[]
  performanceContext?: {
    overallScore: number
    pitchAccuracy: number
    consistency: number
    averageDeviation: number
    exerciseName?: string
    problematicAreas: string[]
  }
}

export async function POST(req: Request) {
  try {
    // Check for API key
    const apiKey = process.env.GROQ_API_KEY
    if (!apiKey) {
      return Response.json(
        { 
          error: 'GROQ_API_KEY is not configured. Please add it to your .env.local file.',
          code: 'MISSING_API_KEY'
        },
        { status: 500 }
      )
    }

    const { messages, performanceContext }: ChatRequest = await req.json()

    // Build system prompt with performance context
    let systemPrompt = `You are a friendly, encouraging AI vocal coach. You help singers improve their technique by answering questions about singing, breathing, pitch control, and vocal exercises.

Guidelines:
- Keep responses concise and beginner-friendly (2-4 sentences when possible)
- Focus on practical, actionable advice
- Be encouraging and positive
- Don't use advanced music theory unless the user asks
- If asked about something outside singing/vocal training, gently redirect to vocal topics`

    if (performanceContext) {
      systemPrompt += `

The user just completed a singing practice session with the following results:
- Overall Score: ${performanceContext.overallScore}%
- Pitch Accuracy: ${performanceContext.pitchAccuracy}%
- Consistency: ${performanceContext.consistency}%
- Average Pitch Deviation: ${performanceContext.averageDeviation} cents (negative = flat, positive = sharp)
${performanceContext.exerciseName ? `- Exercise: ${performanceContext.exerciseName}` : '- Mode: Free Practice / Karaoke'}
${performanceContext.problematicAreas.length > 0 ? `- Problem Areas: ${performanceContext.problematicAreas.join(', ')}` : ''}

Use this context to provide personalized advice when relevant. Reference their specific performance data when giving tips.`
    }

    const result = streamText({
      model: groq('groq/compound'), 
      system: systemPrompt,
  messages: await convertToModelMessages(messages),
  maxOutputTokens: 500,
  temperature: 0.7,
  abortSignal: req.signal,
})

    return result.toUIMessageStreamResponse({
  originalMessages: messages,
})
  } catch (error) {
    console.error('AI Coach Chat error:', error)
    
    const errorMessage = error instanceof Error ? error.message : String(error)
    
    if (errorMessage.includes('401') || errorMessage.includes('Unauthorized')) {
      return Response.json(
        { 
          error: 'Invalid Groq API key. Please check your Groq_API_KEY environment variable.',
          code: 'INVALID_API_KEY'
        },
        { status: 401 }
      )
    }
    
    return Response.json(
      { error: 'Failed to process chat message' },
      { status: 500 }
    )
  }
}
