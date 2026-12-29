import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ClipboardList, Loader2, Mic, Send, Square } from 'lucide-react';
import { useVoiceRecorder } from '@/hooks/useVoiceRecorder';
import { askAssistant } from '@/services/assistantService';
import { ListenButton } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { ActionCardsGrid } from '@/components/features/ActionCardsGrid';
import { HomeLiveStrip } from '@/components/features/HomeLiveStrip';
import { findChecklistIntentSuggestion, type ChecklistIntentSuggestion } from '@/utils/checklistIntent';

const SUGGESTIONS = [
  'How do I get an Income Certificate?',
  'What documents are needed for a new Aadhaar?',
  'Which scholarships can I apply for?',
];

export function HomePage() {
  const { user } = useAuth();
  const { t, locale } = useApp();
  const [question, setQuestion] = useState('');

  const firstName = user?.fullName?.split(/\s+/)[0] || '';
  const [messages, setMessages] = useState<{ id: number; role: 'user' | 'assistant'; text: string; checklistSuggestion?: ChecklistIntentSuggestion | null }[]>([]);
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
      // Send the earlier turns, so follow-up questions keep their topic
      const history = messages.map((m) => ({ role: m.role, content: m.text }));
      const reply = await askAssistant(clean, locale, history);
      const checklistSuggestion = findChecklistIntentSuggestion(clean, messages.slice(-6).map((message) => message.text));
      setMessages((prev) => [...prev, { id: prev.length, role: 'assistant', text: reply, checklistSuggestion }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The assistant could not be reached.');
    } finally {
      setSending(false);
    }
  }

  const { listening, converting, toggle } = useVoiceRecorder(
    (text) => void ask(text),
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
          <div className="space-y-3 text-center">
            <h1 className="font-display text-3xl sm:text-[42px] font-extrabold tracking-[-0.03em] leading-[1.12] text-[var(--text)]">
              <span>{t.home.greeting}</span>
              {firstName && <span data-no-translate>, {firstName}</span>}
            </h1>
            <p className="text-sm sm:text-[15px] text-[var(--muted)]">{t.tagline}</p>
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
                {msg.role === 'assistant' && (
                  <>
                    <ListenButton text={msg.text} />
                    {msg.checklistSuggestion && (
                      <div className="mt-1 w-full max-w-lg rounded-xl border border-[var(--brand-teal)]/30 bg-[var(--brand-teal-soft)]/55 p-3">
                        <div className="mb-2 flex items-start gap-2">
                          <ClipboardList className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-teal)]" />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[var(--text)]">Checklist suggestion · {msg.checklistSuggestion.documentName}</p>
                            <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--muted)]">{msg.checklistSuggestion.description}</p>
                          </div>
                        </div>
                        <Link to={msg.checklistSuggestion.href} className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-teal)] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[var(--brand-teal-hover)]">
                          {msg.checklistSuggestion.buttonLabel}
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    )}
                  </>
                )}
              </div>
            ))}
            {sending && <Loader2 className="h-5 w-5 animate-spin text-[var(--brand-teal)]" />}
            <div ref={endRef} className="scroll-mb-28" />
          </div>
        )}
        {error && <p role="alert" className="text-center text-sm text-[var(--danger)]">{error}</p>}

        <form
          onSubmit={handleSubmit}
          className={`flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] p-2.5 [box-shadow:var(--shadow-md),inset_0_1px_0_rgba(255,255,255,0.85)] dark:[box-shadow:var(--shadow-md),inset_0_1px_0_rgba(255,255,255,0.05)] focus-within:border-[var(--brand-teal)] focus-within:ring-4 focus-within:ring-[var(--focus-ring-alpha)] transition-all ${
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
                className="rounded-full border border-[var(--border)] bg-[var(--surface)]/80 px-4 py-2 text-xs font-medium text-[var(--muted)] shadow-[var(--shadow-xs)] hover:border-[var(--brand-teal)] hover:bg-[var(--brand-teal-soft)] hover:text-[var(--brand-navy)] dark:hover:text-[var(--text)] transition cursor-pointer"
              >
                {text}
              </button>
            ))}
          </div>
        )}
      </section>

      {!chatting && (
        <>
          <ActionCardsGrid />
          <HomeLiveStrip />
        </>
      )}
    </div>
  );
}
