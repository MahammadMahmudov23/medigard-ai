import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { X, Send, MapPin, Camera, Pill } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { LeylaAvatar, type LeylaMood } from './LeylaAvatar';
import { streamLeyla, parsePharmacies, type ChatMessage, type PharmacyCard } from '../../services/leylaService';
import { medicationsApi, feedbackApi } from '../../services/api';
import { incrementLeylaMessages } from '../../services/ratingService';
import { useAuthStore } from '../../store/authStore';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  pharmacies?: PharmacyCard[];
  timestamp: Date;
}

const QUICK_REPLIES = [
  { emoji: '🏪', label: 'Find pharmacy near me', query: 'Find a pharmacy near me in Baku' },
  { emoji: '💊', label: 'Where to buy my meds', query: 'Where can I buy my medications in Baku?' },
  { emoji: '⚠️', label: 'My interactions', query: 'Can you explain my drug interactions?' },
  { emoji: '📋', label: 'Medication tips', query: 'Give me tips for taking my medications correctly' },
];

function TypingIndicator() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '10px 14px', background: 'var(--bg-surface)', borderRadius: '18px 18px 18px 4px', width: 64 }}>
      {[0, 1, 2].map(i => (
        <motion.div
          key={i}
          style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--accent-mint)', flexShrink: 0 }}
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 0.55, repeat: Infinity, delay: i * 0.15, ease: 'easeInOut' }}
        />
      ))}
    </div>
  );
}

function PharmacyCardUI({ card }: { card: PharmacyCard }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 380, damping: 28 }}
      style={{
        background: 'var(--bg-elevated)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 16, padding: 14, marginTop: 8,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ flex: 1 }}>
          <p style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 600, fontSize: 14, color: 'var(--text-primary)' }}>
            🏪 {card.name}
          </p>
          <p style={{ color: 'var(--text-secondary)', fontSize: 12, marginTop: 3 }}>
            📍 {card.street}, {card.area}
          </p>
        </div>
        <span style={{
          padding: '3px 9px', borderRadius: 999, fontSize: 11, fontWeight: 600, flexShrink: 0, marginLeft: 8,
          background: card.isOpen ? 'rgba(77,208,161,0.15)' : 'rgba(255,107,107,0.15)',
          color: card.isOpen ? 'var(--accent-mint)' : 'var(--accent-coral)',
        }}>
          {card.isOpen ? '● Open' : '● Closed'}
        </span>
      </div>

      <div style={{
        marginTop: 8, padding: '5px 10px', borderRadius: 8, fontSize: 12,
        background: card.hasStock ? 'rgba(77,208,161,0.1)' : 'rgba(255,183,77,0.1)',
        color: card.hasStock ? 'var(--accent-mint)' : 'var(--accent-amber)',
      }}>
        {card.hasStock ? '✓ Likely in stock' : '⚠ Call to confirm stock'}
      </div>

      {card.phone && (
        <a href={`tel:${card.phone}`} style={{
          display: 'flex', alignItems: 'center', gap: 6,
          marginTop: 8, color: 'var(--accent-primary)', fontSize: 12, textDecoration: 'none',
        }}>
          📞 {card.phone}
        </a>
      )}

      <a
        href={`https://maps.google.com/?q=${encodeURIComponent(card.name + ' ' + card.area + ' Baku')}`}
        target="_blank"
        rel="noreferrer"
        style={{
          display: 'block', marginTop: 8, textAlign: 'center',
          padding: '7px', borderRadius: 10,
          background: 'rgba(79,195,247,0.1)',
          color: 'var(--accent-primary)', fontSize: 12, textDecoration: 'none', fontWeight: 500,
        }}
      >
        Open in Google Maps →
      </a>
    </motion.div>
  );
}

function MessageBubble({ msg, isStreaming }: { msg: Message; isStreaming?: boolean }) {
  const isLeyla = msg.role === 'assistant';

  return (
    <motion.div
      initial={{ opacity: 0, x: isLeyla ? -20 : 20, scale: 0.9 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
      style={{
        display: 'flex',
        flexDirection: isLeyla ? 'row' : 'row-reverse',
        gap: 8, alignItems: 'flex-end',
        marginBottom: 12,
      }}
    >
      {isLeyla && (
        <div style={{ flexShrink: 0, width: 30, height: 30, borderRadius: '50%', overflow: 'hidden', background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}>
          <LeylaAvatar mood="idle" size={30} />
        </div>
      )}

      <div style={{ maxWidth: 'calc(100% - 48px)', minWidth: 0 }}>
        <div style={{
          padding: '10px 14px',
          borderRadius: isLeyla ? '18px 18px 18px 4px' : '18px 18px 4px 18px',
          background: isLeyla ? 'var(--bg-surface)' : 'var(--accent-primary)',
          borderLeft: isLeyla ? '3px solid var(--accent-mint)' : 'none',
          color: isLeyla ? 'var(--text-primary)' : 'var(--bg-base)',
          fontSize: 14, lineHeight: 1.55,
          wordBreak: 'break-word',
        }}>
          {msg.content || (isStreaming ? '' : '…')}
          {isStreaming && (
            <motion.span
              animate={{ opacity: [1, 0, 1] }}
              transition={{ duration: 0.7, repeat: Infinity }}
              style={{ marginLeft: 2, color: isLeyla ? 'var(--accent-mint)' : 'rgba(0,0,0,0.5)' }}
            >
              ▌
            </motion.span>
          )}
        </div>

        {/* Pharmacy cards */}
        {msg.pharmacies?.map((p, i) => (
          <PharmacyCardUI key={i} card={p} />
        ))}

        <p style={{ fontSize: 10, color: 'var(--text-tertiary)', marginTop: 4, textAlign: isLeyla ? 'left' : 'right', fontFamily: 'DM Mono, monospace' }}>
          {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>
    </motion.div>
  );
}

interface LeylaChatProps {
  onClose: () => void;
}

export function LeylaChat({ onClose }: LeylaChatProps) {
  const { user } = useAuthStore();
  const { i18n } = useTranslation();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '0',
      role: 'assistant',
      content: i18n.language === 'az'
        ? `Salam${user?.name ? ', ' + user.name.split(' ')[0] : ''}! Mən Leyla-yam, sizin AI tibb bacınız! 👋 Bakıda apteklər tapmaqda, dərmanlarınız haqqında sual verməkdə kömək edə bilərəm.`
        : i18n.language === 'ru'
        ? `Привет${user?.name ? ', ' + user.name.split(' ')[0] : ''}! Я Лейла, ваша AI медсестра! 👋 Помогу найти аптеки в Баку, ответить на вопросы о ваших лекарствах и многое другое.`
        : `Hi${user?.name ? ', ' + user.name.split(' ')[0] : ''}! I'm Leyla, your AI nurse! 👋 I can help you find pharmacies in Baku, answer questions about your medications, and much more.`,
      timestamp: new Date(),
    }
  ]);
  const [input, setInput] = useState('');
  const [mood, setMood] = useState<LeylaMood>('idle');
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: medications } = useQuery({
    queryKey: ['medications'],
    queryFn: () => medicationsApi.list().then(r => r.data as Array<{ name: string; dosage: string }>),
  });

  const medNames = medications?.map(m => `${m.name} ${m.dosage}`) || [];

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => { scrollToBottom(); }, [messages, scrollToBottom]);

  async function sendMessage(text: string) {
    if (!text.trim() || isStreaming) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text.trim(),
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setMood('thinking');
    setIsStreaming(true);
    feedbackApi.logEvent('leyla_message_sent');
    incrementLeylaMessages(() => {
      // Rating modal is managed at App level via a global state — we fire a custom event
      window.dispatchEvent(new CustomEvent('qaygi:show-rating', { detail: { trigger: 'leyla_messages' } }));
    });

    const assistantId = (Date.now() + 1).toString();
    setStreamingId(assistantId);
    setMessages(prev => [...prev, {
      id: assistantId,
      role: 'assistant',
      content: '',
      timestamp: new Date(),
    }]);

    // Brief thinking delay for UX
    await new Promise(r => setTimeout(r, 400));
    setMood('talking');

    const history: ChatMessage[] = messages
      .filter(m => m.id !== '0')
      .map(m => ({ role: m.role, content: m.content }));
    history.push({ role: 'user', content: text.trim() });

    abortRef.current = new AbortController();
    let fullText = '';

    try {
      await streamLeyla(
        history,
        { name: user?.name || '', medications: medNames, language: i18n.language },
        (token) => {
          fullText += token;
          setMessages(prev => prev.map(m =>
            m.id === assistantId ? { ...m, content: fullText } : m
          ));
        },
        abortRef.current.signal,
      );

      // Parse pharmacy cards out of the final text
      const { clean, pharmacies } = parsePharmacies(fullText);
      setMessages(prev => prev.map(m =>
        m.id === assistantId
          ? { ...m, content: clean, pharmacies: pharmacies.length ? pharmacies : undefined }
          : m
      ));

      setMood(pharmacies.length > 0 ? 'happy' : 'idle');
    } catch (err: unknown) {
      if ((err as Error)?.name !== 'AbortError') {
        setMessages(prev => prev.map(m =>
          m.id === assistantId
            ? { ...m, content: 'Sorry, I\'m having trouble connecting. Please try again.' }
            : m
        ));
        setMood('sad');
      }
    } finally {
      setIsStreaming(false);
      setStreamingId(null);
      setTimeout(() => setMood('idle'), 2000);
    }
  }

  return (
    <motion.div
      initial={{ y: '100%', opacity: 0.5 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: '100%', opacity: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      style={{
        position: 'fixed', inset: 0, zIndex: 200,
        display: 'flex', flexDirection: 'column',
        background: 'var(--bg-base)',
        maxWidth: 480, margin: '0 auto',
        overflow: 'hidden', // prevent any child from leaking
      }}
    >
      {/* ── Header — padded for Dynamic Island ── */}
      <div style={{
        background: 'linear-gradient(160deg, #1a2235 0%, #0d1525 100%)',
        borderBottom: '1px solid var(--border-subtle)',
        paddingTop: 'max(16px, env(safe-area-inset-top, 16px))',
        paddingLeft: 'max(16px, env(safe-area-inset-left, 16px))',
        paddingRight: 'max(16px, env(safe-area-inset-right, 16px))',
        paddingBottom: 20,
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <h2 style={{ fontFamily: 'Outfit, sans-serif', fontSize: 18, fontWeight: 700 }}>Leyla AI</h2>
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={onClose}
            style={{
              width: 34, height: 34, borderRadius: '50%',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <X size={16} color="var(--text-secondary)" />
          </motion.button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <motion.div
            animate={mood === 'happy'
              ? { scale: [1, 1.15, 0.95, 1.08, 1], rotate: [0, 8, -6, 4, 0] }
              : { y: [0, -4, 0] }
            }
            transition={mood === 'happy'
              ? { duration: 0.6 }
              : { duration: 2.5, repeat: Infinity, ease: 'easeInOut' }
            }
            style={{
              width: 80, height: 80, borderRadius: '50%', overflow: 'hidden', flexShrink: 0,
              background: 'var(--bg-elevated)',
              border: '2px solid rgba(77,208,161,0.35)',
              boxShadow: '0 0 20px rgba(77,208,161,0.2)',
            }}
          >
            <LeylaAvatar mood={mood} size={80} speaking={isStreaming} />
          </motion.div>

          <div>
            <p style={{ fontFamily: 'Outfit, sans-serif', fontSize: 20, fontWeight: 700, color: 'var(--text-primary)' }}>
              Leyla
            </p>
            <p style={{ fontSize: 12, color: 'var(--accent-mint)', marginTop: 2 }}>
              AI Nurse · Baku Pharmacy Expert
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 6 }}>
              <motion.div
                style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--accent-mint)' }}
                animate={{ opacity: [1, 0.4, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              />
              <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>
                {isStreaming ? 'Thinking…' : 'Online'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Messages ── */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        overflowX: 'hidden', // no horizontal scroll inside chat
        WebkitOverflowScrolling: 'touch',
        overscrollBehaviorY: 'contain',
        padding: '16px 14px',
        display: 'flex', flexDirection: 'column',
      }}>
        {messages.map(msg => (
          <MessageBubble
            key={msg.id}
            msg={msg}
            isStreaming={msg.id === streamingId && isStreaming}
          />
        ))}

        {/* Typing indicator — shows before first token arrives */}
        <AnimatePresence>
          {isStreaming && streamingId && messages.find(m => m.id === streamingId)?.content === '' && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              style={{ display: 'flex', gap: 8, alignItems: 'flex-end', marginBottom: 12 }}
            >
              <div style={{ width: 30, height: 30, borderRadius: '50%', overflow: 'hidden', background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', flexShrink: 0 }}>
                <LeylaAvatar mood="thinking" size={30} />
              </div>
              <TypingIndicator />
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={bottomRef} />
      </div>

      {/* ── Quick replies — horizontal scroll, no vertical overflow ── */}
      <div style={{
        padding: '8px 14px',
        borderTop: '1px solid var(--border-subtle)',
        overflowX: 'auto',
        overflowY: 'hidden',
        WebkitOverflowScrolling: 'touch',
        flexShrink: 0,
        scrollbarWidth: 'none',
      }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'nowrap' }}>
          {QUICK_REPLIES.map(({ emoji, label, query }) => (
            <motion.button
              key={label}
              whileTap={{ scale: 0.93 }}
              onClick={() => sendMessage(query)}
              disabled={isStreaming}
              style={{
                padding: '7px 12px',
                borderRadius: 'var(--radius-pill)',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)',
                fontSize: 12, fontWeight: 500,
                cursor: isStreaming ? 'not-allowed' : 'pointer',
                whiteSpace: 'nowrap',
                opacity: isStreaming ? 0.5 : 1,
              }}
            >
              {emoji} {label}
            </motion.button>
          ))}
        </div>
      </div>

      {/* ── Input bar — above home indicator ── */}
      <div style={{
        padding: '10px 12px',
        paddingBottom: 'max(10px, calc(env(safe-area-inset-bottom, 0px) + 10px))',
        paddingLeft: 'max(12px, env(safe-area-inset-left, 12px))',
        paddingRight: 'max(12px, env(safe-area-inset-right, 12px))',
        borderTop: '1px solid var(--border-subtle)',
        display: 'flex', alignItems: 'center', gap: 8,
        background: 'var(--bg-surface)',
        flexShrink: 0,
        boxSizing: 'border-box', width: '100%',
      }}>
        <input
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage(input)}
          placeholder={
            i18n.language === 'az' ? 'Leylaya sual verin…'
            : i18n.language === 'ru' ? 'Спросите Лейлу…'
            : 'Ask Leyla…'
          }
          className="input-field"
          style={{ flex: 1, minWidth: 0, minHeight: 44, padding: '10px 14px', fontSize: 14, boxSizing: 'border-box' }}
          disabled={isStreaming}
          autoComplete="off"
        />
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => sendMessage(input)}
          disabled={!input.trim() || isStreaming}
          style={{
            width: 44, height: 44, borderRadius: '50%',
            background: input.trim() && !isStreaming ? 'var(--accent-primary)' : 'var(--bg-elevated)',
            border: 'none', cursor: input.trim() && !isStreaming ? 'pointer' : 'default',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0, transition: 'background 0.15s',
          }}
        >
          <Send size={18} color={input.trim() && !isStreaming ? 'var(--bg-base)' : 'var(--text-tertiary)'} />
        </motion.button>
      </div>
    </motion.div>
  );
}
