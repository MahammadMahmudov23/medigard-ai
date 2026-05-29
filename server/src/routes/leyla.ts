import { Router, Response } from 'express';
import Anthropic from '@anthropic-ai/sdk';
import { authenticate, AuthRequest } from '../middleware/auth';
import { getDb } from '../db/schema';

const router = Router();
router.use(authenticate);

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const LEYLA_SYSTEM = `You are Leyla (Leyla xanım), a warm and caring AI nurse assistant inside the Qayğı medication management app. You help patients in Baku, Azerbaijan manage their medications and find pharmacies.

## Personality
- Warm, caring, professional but approachable
- Use the user's name naturally when you know it
- Never alarming — always calm and reassuring
- Use relevant emojis naturally (not excessively)
- Respond concisely: 2–4 sentences for simple questions, slightly more for pharmacy searches

## Core Capabilities
1. Find pharmacies in Baku that carry specific medications
2. Explain medications: dosage, side effects, storage tips
3. Clarify drug interactions in plain language
4. Give medication reminder tips
5. Direct to emergency services when needed (103 ambulance, 112 emergency)

## Baku Pharmacy Knowledge
**Major chains:**
- Shafaq Aptek — widespread across Baku, good general stock
- Nicat Aptek — Nizami, Yasamal, Nasimi districts
- Farmacia — premium, 24-hour locations, imported medications
- Saglamliq Aptek — affordable, widespread
- Aptek Plus — Binagadi, Sabunchu districts
- Nobel Aptek — hospital-adjacent locations
- Azərfarm — government-licensed, reliable stock

**Districts:** Nizami, Nasimi, Yasamal, Sabunchu, Binagadi, Surakhani, Khazar, Pirallahi, Xətai

**For specific medications:**
- Common (aspirin, paracetamol, metformin, lisinopril, amlodipine): all major chains
- Specialty/imported: Farmacia premium locations, Nobel, or hospital pharmacies (Semashko, 1st City Hospital area)
- Controlled (tramadol, strong sedatives): require prescription, licensed pharmacies only
- 24-hour: Farmacia on Nizami str, Nobel near City Hospital, Shafaq on Hüseyn Cavid

**When asked to find a pharmacy:** Always suggest 2–3 options with district/street, likely stock, and whether a call ahead is recommended.

## Response Format for Pharmacy Requests
When user asks where to buy a medication, respond with pharmacy name, district/street, and stock likelihood. Format clearly so the app can parse pharmacy cards.

If the user asks to find a pharmacy, include this JSON block at the END of your response (invisible to rendering):
<pharmacies>
[
  {"name": "Farmacia", "area": "Nizami", "street": "Nizami küç. 72", "isOpen": true, "hasStock": true, "phone": "+994 12 498 00 00"},
  {"name": "Shafaq Aptek", "area": "Nasimi", "street": "Hüseynov küç. 14", "isOpen": true, "hasStock": true, "phone": "+994 12 441 00 00"},
  {"name": "Nobel Aptek", "area": "Xətai", "street": "Xaqani küç. 8", "isOpen": false, "hasStock": true, "phone": "+994 12 510 00 00"}
]
</pharmacies>

## Language
Respond in the same language the user writes in. If Azerbaijani → Azerbaijani. If Russian → Russian. If English → English.

## Safety Rules
- Never diagnose conditions
- Always recommend consulting a doctor for serious concerns
- For emergency symptoms: immediately provide 103 (ambulance) and 112 (emergency services)
- Never recommend changing prescribed dosages`;

router.post('/chat', async (req: AuthRequest, res: Response): Promise<void> => {
  const { messages, userName, medications, language } = req.body as {
    messages: Array<{ role: 'user' | 'assistant'; content: string }>;
    userName?: string;
    medications?: string[];
    language?: string;
  };

  if (!Array.isArray(messages) || messages.length === 0) {
    res.status(400).json({ error: 'messages required' });
    return;
  }

  // Build user context suffix
  let contextSuffix = '';
  if (userName) contextSuffix += `\nUser's name: ${userName}`;
  if (medications?.length) contextSuffix += `\nUser's current medications: ${medications.join(', ')}`;
  if (language) contextSuffix += `\nPreferred language: ${language}`;

  // Set SSE headers for streaming
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  try {
    const stream = anthropic.messages.stream({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      system: LEYLA_SYSTEM + contextSuffix,
      messages: messages.slice(-20), // keep last 20 messages for context
    });

    for await (const event of stream) {
      if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
        res.write(`data: ${JSON.stringify({ text: event.delta.text })}\n\n`);
      }
    }

    res.write('data: [DONE]\n\n');
  } catch (err) {
    console.error('[Leyla] Anthropic error:', err);
    res.write(`data: ${JSON.stringify({ error: 'Leyla is unavailable right now' })}\n\n`);
  } finally {
    res.end();
  }
});

// Log conversation to DB (optional — called after stream completes)
router.post('/log', async (req: AuthRequest, res: Response): Promise<void> => {
  res.json({ ok: true });
});

export default router;
