import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Loader2, Mic, Send, Square } from 'lucide-react';
import { useVoiceRecorder } from '@/hooks/useVoiceRecorder';
import { voiceService } from '@/services/voiceService';
import type { LocaleCode } from '@/types/civic';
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

// The voice used to read a reply follows the script it is written in
const SCRIPTS: [RegExp, LocaleCode][] = [
  [/[\u0900-\u097F]/, 'hi-IN'],
  [/[\u0980-\u09FF]/, 'bn-IN'],
  [/[\u0A00-\u0A7F]/, 'pa-IN'],
  [/[\u0A80-\u0AFF]/, 'gu-IN'],
  [/[\u0B00-\u0B7F]/, 'od-IN'],
  [/[\u0B80-\u0BFF]/, 'ta-IN'],
  [/[\u0C00-\u0C7F]/, 'te-IN'],
  [/[\u0C80-\u0CFF]/, 'kn-IN'],
  [/[\u0D00-\u0D7F]/, 'ml-IN'],
];

export function HomePage() {
  const { user } = useAuth();
  const { t, locale } = useApp();
  const [question, setQuestion] = useState('');

  const firstName = user?.fullName?.split(/\s+/)[0] || '';
  const [messages, setMessages] = useState<{ id: number; role: 'user' | 'assistant'; text: string }[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest' });
  }, [messages, sending]);

  async function ask(text: string, byVoice = false) {
    const clean = text.trim();
    if (!clean || sending) return;
    setQuestion('');
    setError('');
    setSending(true);
    setMessages((prev) => [...prev, { id: prev.length, role: 'user', text: clean }]);
    try {
      // Send the earlier turns, so follow-up questions keep their topic
      const history = messages.map((m) => ({ role: m.role, content: m.text }));
      const reply = await askAssistant(clean, locale, history);
      setMessages((prev) => [...prev, { id: prev.length, role: 'assistant', text: reply }]);
      // Spoken questions get a spoken answer
      if (byVoice) {
        const script = SCRIPTS.find(([pattern]) => pattern.test(reply))?.[1];
        // Marathi shares its script with Hindi
        const voice = locale === 'mr-IN' && script === 'hi-IN' ? locale : script ?? locale;
        void voiceService.speak(reply, voice);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The assistant could not be reached.');
    } finally {
      setSending(false);
    }
  }

  const { listening, converting, toggle } = useVoiceRecorder(
    (text) => void ask(text, true),
    setError
  );

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void ask(question);
  }

  const chatting = messages.length > 0;

  return (
    <div className="space-y-10">
      <section
        className={`mx-auto flex w-full max-w-3xl flex-col gap-6 ${
          chatting ? 'min-h-[75vh]' : 'min-h-[55vh] justify-center'
        }`}
      >
        {!chatting && (
          <div className="space-y-2 text-center">
            <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[var(--text)]">
              <span>{t.home.greeting}</span>
              {firstName && <span data-no-translate>, {firstName}</span>}
            </h1>
            <p className="text-sm text-[var(--muted)]">{t.tagline}</p>
          </div>
        )}

        {chatting && (
          <div className="flex-1 space-y-5" aria-live="polite">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col gap-2 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  data-no-translate
                  className={`whitespace-pre-line text-sm leading-relaxed text-[var(--text)] ${
                    msg.role === 'user' ? 'max-w-[85%] rounded-2xl bg-[var(--surface-subtle)] px-4 py-2.5' : ''
                  }`}
                >
                  {msg.text}
                </div>
                {msg.role === 'assistant' && <ListenButton text={msg.text} />}
              </div>
            ))}
            {sending && <Loader2 className="h-5 w-5 animate-spin text-[var(--brand-teal)]" />}
            <div ref={endRef} className="scroll-mb-28" />
          </div>
        )}
        {error && <p role="alert" className="text-center text-sm text-[var(--danger)]">{error}</p>}

        <form
          onSubmit={handleSubmit}
          className={`flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] p-2 focus-within:border-[var(--brand-teal)] ${
            chatting ? 'sticky bottom-4' : ''
          }`}
        >
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={2000}
            aria-label="Ask CivicStep CoPilot"
            placeholder={
              listening
                ? 'Listening... tap the square when you finish'
                : converting
                  ? 'Converting your speech to text...'
                  : 'Ask about any government service...'
            }
            className="min-w-0 flex-1 bg-transparent px-4 py-2 text-sm sm:text-base text-[var(--text)] outline-none focus-visible:!outline-none focus-visible:!shadow-none"
          />
          <button
            type="button"
            onClick={() => void toggle()}
            disabled={sending || converting}
            aria-label={listening ? 'Stop recording' : 'Ask by voice'}
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full disabled:opacity-50 cursor-pointer ${
              listening ? 'bg-[var(--danger)] text-white' : 'text-[var(--muted)] hover:text-[var(--brand-teal)]'
            }`}
          >
            {converting ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : listening ? (
              <Square className="h-4 w-4 fill-current" />
            ) : (
              <Mic className="h-5 w-5" />
            )}
          </button>
          <button
            type="submit"
            disabled={sending}
            aria-label="Send question"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--brand-teal)] text-white disabled:opacity-50 cursor-pointer"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>

        {!chatting && (
          <div className="flex flex-wrap justify-center gap-2">
            {SUGGESTIONS.map((text) => (
              <button
                key={text}
                type="button"
                onClick={() => void ask(text)}
                className="rounded-full border border-[var(--border)] px-4 py-2 text-xs text-[var(--muted)] hover:border-[var(--brand-teal)] hover:text-[var(--text)] cursor-pointer"
              >
                {text}
              </button>
            ))}
          </div>
        )}
      </section>

      {!chatting && <ActionCardsGrid />}
    </div>
  );
}
