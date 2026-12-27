import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Mic, Send } from 'lucide-react';
import { askAssistant } from '@/services/assistantService';
import { ListenButton } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { ActionCardsGrid } from '@/components/features/ActionCardsGrid';

const SUGGESTIONS = [
  'How do I get an Income Certificate?',
  'What documents are needed for a new Aadhaar?',
  'Which scholarships can I apply for?',
];

export function HomePage() {
  const { user } = useAuth();
  const { t, locale } = useApp();
  const navigate = useNavigate();
  const [question, setQuestion] = useState('');

  const firstName = user?.fullName?.split(/\s+/)[0] || '';
  const [messages, setMessages] = useState<{ id: number; role: 'user' | 'assistant'; text: string }[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest' });
  }, [messages, sending]);

  async function ask(text: string) {
    const clean = text.trim();
    if (!clean || sending) return;
    setQuestion('');
    setError('');
    setSending(true);
    setMessages((prev) => [...prev, { id: prev.length, role: 'user', text: clean }]);
    try {
      const reply = await askAssistant(clean, locale);
      setMessages((prev) => [...prev, { id: prev.length, role: 'assistant', text: reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The assistant could not be reached.');
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void ask(question);
  }

  return (
    <div className="space-y-6">
      <section className="civic-hero-surface rounded-2xl px-5 py-10 sm:px-10 min-h-[60vh] flex flex-col items-center justify-center text-center gap-6">
        <div className="space-y-2">
          <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white">
            <span>{t.home.greeting}</span>
            {firstName && <span data-no-translate>, {firstName}</span>}
          </h1>
          <p className="text-sm text-white/80">{t.tagline}</p>
        </div>

        {messages.length > 0 && (
          <div className="w-full max-w-3xl max-h-[50vh] overflow-y-auto space-y-3 text-left" aria-live="polite">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex flex-col gap-1.5 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div
                  data-no-translate
                  className={`max-w-[90%] whitespace-pre-line rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user' ? 'bg-white/20 text-white' : 'bg-[var(--surface)] text-[var(--text)]'
                  }`}
                >
                  {msg.text}
                </div>
                {msg.role === 'assistant' && <ListenButton tone="inverted" text={msg.text} />}
              </div>
            ))}
            {sending && <Loader2 className="h-5 w-5 animate-spin text-white" />}
            <div ref={endRef} />
          </div>
        )}
        {error && <p role="alert" className="text-sm text-amber-200">{error}</p>}

        <form
          onSubmit={handleSubmit}
          className="flex w-full max-w-3xl items-center gap-2 rounded-full bg-[var(--surface)] p-2 shadow-lg"
        >
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={2000}
            aria-label="Ask CivicStep CoPilot"
            placeholder="Ask about any government service..."
            className="min-w-0 flex-1 bg-transparent px-4 py-2 text-sm sm:text-base text-[var(--text)] outline-none"
          />
          <button
            type="button"
            onClick={() => navigate('/voice')}
            aria-label={t.nav.voice}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--brand-teal)] hover:bg-[var(--brand-teal-soft)] cursor-pointer"
          >
            <Mic className="h-5 w-5" />
          </button>
          <button
            type="submit"
            disabled={sending}
            aria-label="Send question"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--brand-teal)] text-white cursor-pointer"
          >
            <Send className="h-5 w-5" />
          </button>
        </form>

        <div className={messages.length ? 'hidden' : 'flex flex-wrap justify-center gap-2'}>
          {SUGGESTIONS.map((text) => (
            <button
              key={text}
              type="button"
              onClick={() => void ask(text)}
              className="rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs text-white hover:bg-white/20 cursor-pointer"
            >
              {text}
            </button>
          ))}
        </div>
      </section>

      <ActionCardsGrid />
    </div>
  );
}
