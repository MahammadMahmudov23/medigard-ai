import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function getMissedDoseAdvice(
  medicationName: string,
  scheduledTime: string,
  currentTime: string
): Promise<string> {
  try {
    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 256,
      messages: [
        {
          role: 'user',
          content: `Patient missed a dose of ${medicationName} at ${scheduledTime}. It is now ${currentTime}. What should they do? Give brief, safe advice in 2 sentences. Be clear and simple.`,
        },
      ],
    });

    const content = message.content[0];
    if (content.type === 'text') {
      return content.text;
    }
    return 'Please consult your doctor or pharmacist for guidance on missed doses.';
  } catch {
    return 'If you missed a dose, consult your doctor or pharmacist for guidance specific to your medication.';
  }
}
