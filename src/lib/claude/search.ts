import Anthropic from '@anthropic-ai/sdk'
import type { AISearchResult, PropertyFilters, Language } from '@/lib/types'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

const SYSTEM_PROMPT = `You are Nyumba.ke's AI property search assistant for Kenya.
Your job is to parse natural language property queries (in English OR Swahili) and extract structured search filters.

Respond ONLY with valid JSON matching this schema:
{
  "filters": {
    "listing_type": "sale" | "rent" | "short_let" | null,
    "property_type": string[] | null,
    "county": string | null,
    "neighborhood": string | null,
    "min_price": number | null,
    "max_price": number | null,
    "min_bedrooms": number | null,
    "max_bedrooms": number | null,
    "furnishing": "furnished" | "semi-furnished" | "unfurnished" | null,
    "amenities": string[] | null,
    "sort": "price_asc" | "price_desc" | "newest" | null
  },
  "explanation": "Brief English explanation of what was understood",
  "explanation_sw": "Brief Swahili explanation",
  "suggestions": ["follow-up suggestion 1", "follow-up suggestion 2"]
}

Kenya context:
- Currency is KES (Kenyan Shillings). "5M" = 5,000,000 KES
- Common areas: Westlands, Kilimani, Karen, Lavington, Kileleshwa, Parklands, Runda, Muthaiga, Gigiri, Spring Valley, Thika Road, Ruaka, Syokimau, Rongai, Mombasa, Kisumu
- Counties: Nairobi, Mombasa, Kisumu, Nakuru, Kiambu, Machakos, Kajiado
- Property types: apartment, house, villa, maisonette, bungalow, bedsitter, studio, townhouse, penthouse, land
- "Bedsitter" = studio bed-sitting room (very common in Kenya)
- "To let" or "kukodisha" = rent
- "For sale" or "kuuza" = sale
- "Short let" = furnished short-term rental

Swahili hints:
- nyumba = house/property, ghorofa = apartment/floor, kiwanja/shamba = land/plot
- kukodisha = to rent, kuuza = to sell, bei = price, chumba = room, sebule = living room`

export async function parseSearchQuery(
  query: string,
  lang: Language = 'en'
): Promise<AISearchResult> {
  const message = await client.messages.create({
    model: 'claude-opus-4-7',
    max_tokens: 1024,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: `Parse this property search query: "${query}"\nDetected language hint: ${lang}`,
      },
    ],
  })

  const text = message.content[0].type === 'text' ? message.content[0].text : '{}'

  try {
    const result = JSON.parse(text) as AISearchResult
    return result
  } catch {
    return {
      filters: {},
      explanation: `Searching for: ${query}`,
      explanation_sw: `Kutafuta: ${query}`,
      suggestions: [],
    }
  }
}

export async function generatePropertyRecommendations(
  userPreferences: PropertyFilters,
  viewedPropertyIds: string[],
  lang: Language = 'en'
): Promise<string[]> {
  const message = await client.messages.create({
    model: 'claude-opus-4-7',
    max_tokens: 512,
    messages: [
      {
        role: 'user',
        content: `Based on a Kenya real estate user who has been looking at properties with these preferences:
${JSON.stringify(userPreferences, null, 2)}

They have already viewed ${viewedPropertyIds.length} properties.
Generate 3 personalized search suggestion strings in ${lang === 'sw' ? 'Swahili' : 'English'} that would help them discover new properties.
Return only a JSON array of strings.`,
      },
    ],
  })

  const text = message.content[0].type === 'text' ? message.content[0].text : '[]'
  try {
    return JSON.parse(text) as string[]
  } catch {
    return []
  }
}

export async function translatePropertyContent(
  content: { title: string; description: string },
  targetLang: 'sw' | 'en'
): Promise<{ title: string; description: string }> {
  const langLabel = targetLang === 'sw' ? 'Swahili (Kenya)' : 'English (Kenya)'

  const message = await client.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 1024,
    messages: [
      {
        role: 'user',
        content: `Translate this Kenya real estate listing to ${langLabel}. Keep property-specific terms natural for Kenyan readers. Return JSON only:
${JSON.stringify(content)}`,
      },
    ],
  })

  const text = message.content[0].type === 'text' ? message.content[0].text : '{}'
  try {
    return JSON.parse(text) as { title: string; description: string }
  } catch {
    return content
  }
}
