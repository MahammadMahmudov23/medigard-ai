import Anthropic from '@anthropic-ai/sdk';
import { getDb } from '../db/schema';

interface Interaction {
  drug1: string;
  drug2: string;
  severity: 'none' | 'mild' | 'moderate' | 'severe' | 'contraindicated';
  mechanism: string;
  effect: string;
  recommendation: string;
}

interface InteractionReport {
  interactions: Interaction[];
  summary: string;
  urgentAction?: string;
}

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `You are a clinical pharmacist AI. Analyze drug interactions between the provided medications. For each pair, assess:
1. Severity: none | mild | moderate | severe | contraindicated
2. Mechanism: why the interaction occurs
3. Clinical effect: what happens to the patient
4. Recommendation: what the patient/doctor should do

Return ONLY valid JSON in this format:
{
  "interactions": [
    {
      "drug1": "aspirin",
      "drug2": "warfarin",
      "severity": "severe",
      "mechanism": "Both inhibit platelet aggregation...",
      "effect": "Increased bleeding risk",
      "recommendation": "Monitor INR closely, consider dose adjustment"
    }
  ],
  "summary": "2 significant interactions found",
  "urgentAction": "Consult your doctor before taking these together"
}

Always err on the side of caution. Never dismiss interactions as harmless without evidence.`;

function generatePairs(meds: string[]): [string, string][] {
  const pairs: [string, string][] = [];
  for (let i = 0; i < meds.length; i++) {
    for (let j = i + 1; j < meds.length; j++) {
      pairs.push([meds[i], meds[j]]);
    }
  }
  return pairs;
}

function pairKey(drug1: string, drug2: string): string {
  return [drug1.toLowerCase(), drug2.toLowerCase()].sort().join('+');
}

async function analyzeWithClaude(drug1: string, drug2: string): Promise<Interaction> {
  const message = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1024,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: `Check interaction between: ${drug1} and ${drug2}`,
      },
    ],
  });

  const content = message.content[0];
  if (content.type !== 'text') {
    throw new Error('Unexpected response type from Claude');
  }

  const jsonMatch = content.text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('No JSON found in Claude response');
  }

  const parsed = JSON.parse(jsonMatch[0]) as InteractionReport;
  if (parsed.interactions && parsed.interactions.length > 0) {
    return parsed.interactions[0];
  }

  return {
    drug1,
    drug2,
    severity: 'none',
    mechanism: 'No known interaction',
    effect: 'No significant interaction expected',
    recommendation: 'No special precautions needed',
  };
}

async function cacheInteraction(pair: string, result: Interaction): Promise<void> {
  const db = getDb();
  db.prepare(`
    INSERT OR REPLACE INTO interaction_cache (drug_pair, severity, description, recommendation, checked_at)
    VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
  `).run(
    pair,
    result.severity,
    `Mechanism: ${result.mechanism}\nEffect: ${result.effect}`,
    result.recommendation
  );
}

export function shouldAlert(severity: string): boolean {
  return severity === 'severe' || severity === 'contraindicated';
}

export async function checkInteractions(medicationNames: string[]): Promise<InteractionReport> {
  if (medicationNames.length < 2) {
    return { interactions: [], summary: 'Need at least 2 medications to check interactions' };
  }

  const db = getDb();
  const pairs = generatePairs(medicationNames);
  const interactions: Interaction[] = [];
  let hasUrgent = false;

  for (const [drug1, drug2] of pairs) {
    const key = pairKey(drug1, drug2);

    const cached = db.prepare('SELECT * FROM interaction_cache WHERE drug_pair = ?').get(key) as {
      drug_pair: string; severity: string; description: string; recommendation: string;
    } | undefined;

    if (cached) {
      const lines = cached.description.split('\n');
      interactions.push({
        drug1,
        drug2,
        severity: cached.severity as Interaction['severity'],
        mechanism: lines[0]?.replace('Mechanism: ', '') || '',
        effect: lines[1]?.replace('Effect: ', '') || '',
        recommendation: cached.recommendation,
      });
    } else {
      try {
        const result = await analyzeWithClaude(drug1, drug2);
        result.drug1 = drug1;
        result.drug2 = drug2;
        await cacheInteraction(key, result);
        interactions.push(result);
      } catch (err) {
        interactions.push({
          drug1,
          drug2,
          severity: 'none',
          mechanism: 'Could not analyze',
          effect: 'Analysis unavailable',
          recommendation: 'Please consult your pharmacist',
        });
      }
    }

    if (shouldAlert(interactions[interactions.length - 1].severity)) {
      hasUrgent = true;
    }
  }

  const significantCount = interactions.filter(i => i.severity !== 'none' && i.severity !== 'mild').length;
  const summary = significantCount > 0
    ? `${significantCount} significant interaction${significantCount > 1 ? 's' : ''} found`
    : 'No significant interactions found';

  return {
    interactions,
    summary,
    urgentAction: hasUrgent ? 'Consult your doctor or pharmacist immediately' : undefined,
  };
}
