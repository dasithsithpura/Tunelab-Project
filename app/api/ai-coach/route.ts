import { generateText } from 'ai'
import { groq } from '@ai-sdk/groq'

export interface PerformanceData {
  overallScore: number
  pitchAccuracy: number
  consistency: number
  averageDeviation: number
  inTunePercentage: number
  sharpPercentage: number
  flatPercentage: number
  totalNotes: number
  exerciseName?: string
  duration: number
  pitchRange: {
    lowest: string
    highest: string
  }
  problematicAreas: string[]
}

export interface CoachFeedback {
  summary: string
  strengths: string[]
  areasToImprove: string[]
  tips: string[]
  encouragement: string
  isAIGenerated?: boolean
}

// Generate rule-based feedback when AI is unavailable
function generateFallbackFeedback(data: PerformanceData): CoachFeedback {
  const strengths: string[] = []
  const areasToImprove: string[] = []
  const tips: string[] = []
  
  // Analyze pitch accuracy
  if (data.pitchAccuracy >= 80) {
    strengths.push("Excellent pitch accuracy - you're hitting the notes consistently")
  } else if (data.pitchAccuracy >= 60) {
    strengths.push("Good pitch awareness - you're on the right track")
  } else {
    areasToImprove.push("Focus on pitch accuracy - practice matching single notes with a piano or tuner")
  }
  
  // Analyze consistency
  if (data.consistency >= 70) {
    strengths.push("Steady and consistent vocal control throughout your session")
  } else {
    areasToImprove.push("Work on maintaining consistent pitch throughout phrases")
    tips.push("Practice holding single notes for 5-10 seconds to build stability")
  }
  
  // Analyze sharp/flat tendencies
  if (data.sharpPercentage > data.flatPercentage && data.sharpPercentage > 25) {
    areasToImprove.push("You tend to sing sharp - try relaxing your throat and jaw")
    tips.push("Focus on breathing from your diaphragm and releasing tension in your neck")
  } else if (data.flatPercentage > data.sharpPercentage && data.flatPercentage > 25) {
    areasToImprove.push("You tend to sing flat - engage more breath support")
    tips.push("Think of 'lifting' each note with your breath, imagining the pitch rising from your core")
  }
  
  // Add general tips based on score
  if (data.overallScore < 50) {
    tips.push("Start with simpler exercises focusing on just 3-5 notes in your comfortable range")
    tips.push("Practice scales slowly with a reference pitch to train your ear")
  } else if (data.overallScore < 75) {
    tips.push("Record yourself and listen back to identify recurring pitch issues")
    tips.push("Practice with headphones to better hear your own voice against the music")
  } else {
    tips.push("Try more challenging exercises or expand your vocal range gradually")
    tips.push("Work on adding expression and dynamics while maintaining your pitch accuracy")
  }
  
  // Ensure we have at least 2 items in each category
  if (strengths.length < 2) {
    strengths.push("You completed a full practice session - consistency is key to improvement")
  }
  if (areasToImprove.length < 2) {
    areasToImprove.push("Continue practicing regularly to build muscle memory")
  }
  if (tips.length < 3) {
    tips.push("Warm up your voice with gentle humming before each session")
    tips.push("Stay hydrated and avoid straining - take breaks when needed")
  }
  
  // Generate summary based on score
  let summary: string
  if (data.overallScore >= 80) {
    summary = `Fantastic performance! You scored ${data.overallScore}% with ${data.pitchAccuracy}% pitch accuracy. Your hard work is paying off.`
  } else if (data.overallScore >= 60) {
    summary = `Good effort! You scored ${data.overallScore}% with room for improvement in pitch accuracy. Keep practicing and you'll continue to improve.`
  } else {
    summary = `You completed a practice session with a score of ${data.overallScore}%. Focus on the tips below to improve your pitch accuracy.`
  }
  
  // Generate encouragement
  const encouragements = [
    "Every practice session makes you a better singer. Keep at it!",
    "Progress takes time - celebrate the small wins and keep pushing forward!",
    "Your dedication to practice will pay off. See you in the next session!",
    "Remember, even professional singers practice daily. You're on the right path!"
  ]
  const encouragement = encouragements[Math.floor(Math.random() * encouragements.length)]
  
  return {
    summary,
    strengths: strengths.slice(0, 3),
    areasToImprove: areasToImprove.slice(0, 3),
    tips: tips.slice(0, 4),
    encouragement,
    isAIGenerated: false
  }
}

export async function POST(req: Request) {
  // Parse request body first, outside try block so it's accessible in catch
  let performanceData: PerformanceData
  
  try {
    performanceData = await req.json()
  } catch {
    return Response.json({ error: 'Invalid request body' }, { status: 400 })
  }
  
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

    // Construct the prompt with performance data
    const prompt = `You are a friendly and encouraging professional vocal coach analyzing a singing practice session. Provide helpful, actionable feedback based on the following performance data:

Performance Summary:
- Overall Score: ${performanceData.overallScore}%
- Pitch Accuracy: ${performanceData.pitchAccuracy}%
- Consistency: ${performanceData.consistency}%
- Average Pitch Deviation: ${performanceData.averageDeviation} cents
- Notes In Tune: ${performanceData.inTunePercentage}%
- Notes Sharp: ${performanceData.sharpPercentage}%
- Notes Flat: ${performanceData.flatPercentage}%
- Total Notes Sung: ${performanceData.totalNotes}
${performanceData.exerciseName ? `- Exercise: ${performanceData.exerciseName}` : '- Mode: Free Practice / Karaoke'}
- Session Duration: ${Math.round(performanceData.duration)} seconds
- Pitch Range: ${performanceData.pitchRange.lowest} to ${performanceData.pitchRange.highest}
${performanceData.problematicAreas.length > 0 ? `- Problem Areas: ${performanceData.problematicAreas.join(', ')}` : ''}

Please provide feedback in the following JSON format exactly:
{
  "summary": "A 1-2 sentence overall assessment of the performance",
  "strengths": ["List 2-3 things the singer did well"],
  "areasToImprove": ["List 2-3 specific areas that need work"],
  "tips": ["Provide 3-4 practical, actionable tips for improvement"],
  "encouragement": "A motivating closing message to keep them practicing"
}

Guidelines:
- Be encouraging and positive while being honest about areas to improve
- Keep tips practical and beginner-friendly (no advanced music theory)
- Focus on breathing, pitch control, and listening skills
- If pitch accuracy is high (>80%), acknowledge their good work
- If someone tends sharp, suggest relaxing and supporting from the diaphragm
- If someone tends flat, suggest engaging more energy and breath support
- Keep responses concise - each point should be 1-2 sentences max`

    const { text } = await generateText({
      model: groq('groq/compound'),
      prompt,
      maxOutputTokens: 1000,
      temperature: 0.7,
    })

    // Parse the JSON response
    let feedback: CoachFeedback
    try {
      // Extract JSON from potential markdown code blocks
      const jsonMatch = text.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        feedback = JSON.parse(jsonMatch[0])
      } else {
        throw new Error('No JSON found in response')
      }
    } catch {
      // Fallback if parsing fails
      feedback = {
        summary: "Great effort on your practice session! Keep working on your pitch accuracy and you'll continue to improve.",
        strengths: [
          "You completed the practice session",
          "You're actively working to improve your singing"
        ],
        areasToImprove: [
          "Focus on hitting target pitches more consistently",
          "Work on maintaining steady breath support"
        ],
        tips: [
          "Practice with a piano or pitch reference to train your ear",
          "Record yourself and listen back to identify patterns",
          "Start with simpler exercises before moving to complex pieces",
          "Take breaks to avoid vocal fatigue"
        ],
        encouragement: "Every practice session makes you a better singer. Keep at it!"
      }
    }

    return Response.json(feedback)
  } catch (error) {
    console.error('AI Coach error:', error)
    
    const errorMessage = error instanceof Error ? error.message : String(error)
    
    if (errorMessage.includes('401') || errorMessage.includes('Unauthorized')) {
      return Response.json(
        { 
          error: 'Invalid Groq API key. Please check your GROQ_API_KEY environment variable.',
          code: 'INVALID_API_KEY'
        },
        { status: 401 }
      )
    }
    
    // Return fallback feedback for other errors
    const fallbackFeedback = generateFallbackFeedback(performanceData)
    return Response.json({
      ...fallbackFeedback,
      _notice: "Using basic feedback mode due to API error. Check console for details."
    })
  }
}
