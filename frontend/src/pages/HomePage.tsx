import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic, Send } from 'lucide-react';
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
  const { t } = useApp();
  const navigate = useNavigate();
  const [question, setQuestion] = useState('');

  const firstName = user?.fullName?.split(/\s+/)[0] || '';
  const greeting = firstName ? `${t.home.greeting}, ${firstName}` : t.home.greeting;

  function ask(text: string) {
    const clean = text.trim();
    if (clean) navigate('/copilot', { state: { question: clean } });
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    ask(question);
  }

  return (
    <div className="space-y-6">
      <section className="civic-hero-surface rounded-2xl px-5 py-10 sm:px-10 min-h-[60vh] flex flex-col items-center justify-center text-center gap-6">
        <div className="space-y-2">
          <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white">
            {greeting}
          </h1>
          <p className="text-sm text-white/80">{t.tagline}</p>
        </div>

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
            aria-label="Send question"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--brand-teal)] text-white cursor-pointer"
          >
            <Send className="h-5 w-5" />
          </button>
        </form>

        <div className="flex flex-wrap justify-center gap-2">
          {SUGGESTIONS.map((text) => (
            <button
              key={text}
              type="button"
              onClick={() => ask(text)}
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
