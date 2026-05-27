import Anthropic from '@anthropic-ai/sdk';

interface ParsedMedication {
  name: string;
  genericName?: string;
  dosage: string;
  frequency: string;
  times: string[];
  duration: string;
  instructions?: string;
  prescribedBy?: string;
}

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const PARSE_PROMPT = `You are a medical data extraction AI. Extract medication information from this prescription OCR text. Return ONLY valid JSON:
{
  "medications": [
    {
      "name": "Lisinopril",
      "genericName": "lisinopril",
      "dosage": "10mg",
      "frequency": "once daily",
      "times": ["08:00"],
      "duration": "ongoing",
      "instructions": "take in the morning with water",
      "prescribedBy": "Dr. Smith"
    }
  ],
  "patientName": "John Doe",
  "prescriptionDate": "2024-01-15",
  "confidence": 0.85
}
If you cannot confidently extract a field, omit it rather than guess.`;

export interface ParsedPrescription {
  medications: ParsedMedication[];
  patientName?: string;
  prescriptionDate?: string;
  confidence: number;
}

export async function parsePrescriptionText(ocrText: string): Promise<ParsedPrescription> {
  const message = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 2048,
    system: PARSE_PROMPT,
    messages: [
      {
        role: 'user',
        content: `Parse this prescription text:\n\n${ocrText}`,
      },
    ],
  });

  const content = message.content[0];
  if (content.type !== 'text') {
    throw new Error('Unexpected response type');
  }

  const jsonMatch = content.text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('No JSON found in response');
  }

  return JSON.parse(jsonMatch[0]) as ParsedPrescription;
}
