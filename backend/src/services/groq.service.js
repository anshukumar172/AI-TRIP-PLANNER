const Groq = require('groq-sdk');
const logger = require('../config/logger');

const getGroqClient = () => {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    const err = new Error('GROQ_API_KEY is not configured on the server.');
    err.statusCode = 503;
    throw err;
  }
  return new Groq({ apiKey });
};

const getModel = () => process.env.GROQ_MODEL || 'openai/gpt-oss-120b';

const callGroqWithRetry = async (messages, { jsonMode = true, retries = 2 } = {}) => {
  const client = getGroqClient();
  const model = getModel();

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const completion = await client.chat.completions.create({
        model,
        messages,
        temperature: 0.5,
        ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
      });
      const content = completion.choices?.[0]?.message?.content;
      if (!content) {
        throw new Error('Empty response from Groq AI');
      }
      return content;
    } catch (err) {
      const status = err.status || err.statusCode;
      logger.error('Groq API call failed', { attempt: attempt + 1, status, message: err.message });

      // Do not retry permanent client/config errors
      if (status === 400 || status === 401 || status === 403 || status === 404) {
        const msg =
          status === 401
            ? 'Invalid Groq API key. Please check GROQ_API_KEY in backend/.env.'
            : status === 404
            ? `Groq model "${model}" is unavailable. Please check GROQ_MODEL in backend/.env.`
            : err.message;
        const permErr = new Error(msg);
        permErr.statusCode = status === 401 ? 502 : 502;
        throw permErr;
      }

      if (attempt === retries) {
        const apiErr = new Error(
          status === 429
            ? 'AI rate limit reached. Please wait a moment and try again.'
            : 'AI service is temporarily unavailable. Please try again.'
        );
        apiErr.statusCode = status === 429 ? 429 : 502;
        throw apiErr;
      }
      await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
    }
  }
};

const parseJsonSafe = (raw) => {
  try {
    return JSON.parse(raw);
  } catch {
    const match = raw.match(/\{[\s\S]*\}/);
    if (match) {
      return JSON.parse(match[0]);
    }
    const err = new Error('AI returned an invalid JSON format.');
    err.statusCode = 502;
    throw err;
  }
};

const generateItinerary = async ({
  destination,
  start_date,
  end_date,
  duration,
  travellers,
  budget,
  currency = 'INR',
  preferences = [],
  description = '',
}) => {
  logger.info('AI itinerary generation requested', { destination, duration, travellers });

  const systemPrompt = `You are an expert AI Travel Itinerary Planner.
Generate a realistic, day-wise travel itinerary in STRICT JSON format.
IMPORTANT ACCURACY RULES:
- Do NOT invent hotel availability, restaurant availability, or exact live ticket prices.
- Clearly label all costs as estimated.
- Provide both a "classic_plan" and an "offbeat_plan" summary, plus structured "days" with Morning, Afternoon, and Evening activities.

Return JSON with this exact schema:
{
  "title": "string",
  "destination": "string",
  "summary": "string",
  "classic_plan": "string",
  "offbeat_plan": "string",
  "days": [
    {
      "day_number": 1,
      "date": "YYYY-MM-DD",
      "activities": [
        {
          "activity_time": "Morning" | "Afternoon" | "Evening",
          "activity_name": "string",
          "place_name": "string",
          "description": "string",
          "estimated_cost": 0
        }
      ]
    }
  ],
  "recommended_attractions": ["string"],
  "food_recommendations": ["string"],
  "travel_suggestions": ["string"],
  "estimated_total_cost": 0,
  "important_tips": ["string"]
}`;

  const userPrompt = `Plan a ${duration}-day trip to ${destination} from ${start_date} to ${end_date} for ${travellers} traveller(s).
Budget: ${budget} ${currency}.
Preferences: ${preferences.length ? preferences.join(', ') : 'General sightseeing'}.
Additional requirements: ${description || 'None'}.`;

  const raw = await callGroqWithRetry(
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    { jsonMode: true }
  );

  const parsed = parseJsonSafe(raw);
  if (!Array.isArray(parsed.days) || parsed.days.length === 0) {
    const err = new Error('AI did not return a valid day-wise itinerary.');
    err.statusCode = 502;
    throw err;
  }
  return parsed;
};

const processChatMessage = async (history, userMessage) => {
  logger.info('AI chatbot message received');

  const systemPrompt = `You are a conversational AI Travel Planner.
Your job is to collect trip requirements from the user:
1. destination
2. duration (number of days) or start_date & end_date
3. travellers (number of people)
4. budget (approximate amount)
5. preferences (e.g., beaches, adventure, food, nature, culture)

RULES:
- Maintain conversation context from previous messages.
- Do NOT ask for information already provided by the user.
- Do NOT repeat the same question.
- If any of the 5 core details are missing, set "status": "needs_info" and ask ONE concise, friendly follow-up question in "reply".
- Once you have enough information (at least destination, duration/dates, travellers, budget, preferences), set "status": "ready" and include "extracted" AND "itinerary" (using the exact same day-wise schema).
- Clearly label estimated costs; do not invent live hotel/restaurant availability.

Return STRICT JSON:
{
  "status": "needs_info" | "ready",
  "reply": "string",
  "extracted": {
    "destination": "string or null",
    "duration": "number or null",
    "start_date": "YYYY-MM-DD or null",
    "end_date": "YYYY-MM-DD or null",
    "travellers": "number or null",
    "budget": "number or null",
    "preferences": ["string"]
  },
  "itinerary": null | {
    "title": "string",
    "destination": "string",
    "summary": "string",
    "classic_plan": "string",
    "offbeat_plan": "string",
    "days": [
      {
        "day_number": 1,
        "date": "YYYY-MM-DD",
        "activities": [
          {
            "activity_time": "Morning" | "Afternoon" | "Evening",
            "activity_name": "string",
            "place_name": "string",
            "description": "string",
            "estimated_cost": 0
          }
        ]
      }
    ],
    "recommended_attractions": ["string"],
    "food_recommendations": ["string"],
    "travel_suggestions": ["string"],
    "estimated_total_cost": 0,
    "important_tips": ["string"]
  }
}`;

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.map((m) => ({ role: m.role, content: m.message })),
    { role: 'user', content: userMessage },
  ];

  const raw = await callGroqWithRetry(messages, { jsonMode: true });
  return parseJsonSafe(raw);
};

module.exports = {
  generateItinerary,
  processChatMessage,
};
