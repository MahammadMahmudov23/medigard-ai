import { useEffect } from 'react';
import { useAuthStore } from '../store/authStore';

export function useAccessibility() {
  const { isLargeText, isHighContrast } = useAuthStore();

  useEffect(() => {
    document.documentElement.classList.toggle('large-text', isLargeText);
    document.documentElement.classList.toggle('high-contrast', isHighContrast);
  }, [isLargeText, isHighContrast]);
}

export function speakText(text: string): void {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 0.85;
  utterance.volume = 1;
  window.speechSynthesis.speak(utterance);
}
