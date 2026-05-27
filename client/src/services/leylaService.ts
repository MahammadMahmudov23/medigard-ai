// Use relative URL so Vite dev proxy handles it; works in prod too via same-origin
const API_BASE = '/api';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface LeylaContext {
  name: string;
  medications: string[];
  language: string;
}

export interface PharmacyCard {
  name: string;
  area: string;
  street: string;
  isOpen: boolean;
  hasStock: boolean;
  phone?: string;
}

export function parsePharmacies(text: string): { clean: string; pharmacies: PharmacyCard[] } {
  const match = text.match(/<pharmacies>([\s\S]*?)<\/pharmacies>/);
  if (!match) return { clean: text, pharmacies: [] };

  let pharmacies: PharmacyCard[] = [];
  try {
    pharmacies = JSON.parse(match[1].trim());
  } catch { /* ignore */ }

  const clean = text.replace(/<pharmacies>[\s\S]*?<\/pharmacies>/, '').trim();
  return { clean, pharmacies };
}

export async function streamLeyla(
  messages: ChatMessage[],
  context: LeylaContext,
  onToken: (text: string) => void,
  signal?: AbortSignal
): Promise<void> {
  const token = localStorage.getItem('medigard_token');

  const response = await fetch(`${API_BASE}/leyla/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({
      messages,
      userName: context.name,
      medications: context.medications,
      language: context.language,
    }),
    signal,
  });

  if (!response.ok) throw new Error('Leyla unavailable');

  const reader = response.body!.getReader();
  const decoder = new TextDecoder();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value, { stream: true });
    const lines = chunk.split('\n').filter(l => l.startsWith('data: '));

    for (const line of lines) {
      const raw = line.slice(6);
      if (raw === '[DONE]') return;
      try {
        const data = JSON.parse(raw);
        if (data.text) onToken(data.text);
        if (data.error) throw new Error(data.error);
      } catch { /* skip malformed lines */ }
    }
  }
}
