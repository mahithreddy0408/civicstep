import { useRef, useState } from 'react';
import { Mic, MicOff, Volume2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { apiRequest, getApiBaseUrl } from '@/services/api';
import { voiceService } from '@/services/voiceService';
import { Badge, Button, Card } from '@/components/ui';

interface VoiceTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  engine?: string;
}

const SUGGESTED_PROMPTS = [
  'What documents do I need for an Income Certificate?',
  'How do I update my Aadhaar address online?',
  'Am I eligible for PM-JAY free hospital card?',
];

function buildLocalReply(prompt: string): string {
  const lower = prompt.toLowerCase();
  if (lower.includes('income')) {
    return 'For an Income Certificate, carry your Aadhaar card, ration card or address proof, salary slip or self-declaration, and one passport-size photograph. Apply on your state e-District portal.';
  }
  if (lower.includes('aadhaar')) {
    return 'You can update your Aadhaar address online at myaadhaar.uidai.gov.in with a valid address proof for ₹50. For mobile number updates, visit your nearest Aadhaar Seva Kendra.';
  }
  if (lower.includes('pm-jay') || lower.includes('ayushman') || lower.includes('hospital')) {
    return 'Ayushman Bharat PM-JAY gives eligible families cashless hospital care up to ₹5 lakh per year. Check eligibility on beneficiary.nha.gov.in using your Aadhaar or Ration Card.';
  }
  return 'I heard your question. Check the Services Directory for step-by-step checklists, or scan your documents locally in DocScan before visiting the office.';
}

export function VoicePage() {
  const { t, locale, localeInfo } = useApp();
  const [listening, setListening] = useState(false);
  const [sending, setSending] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [statusNote, setStatusNote] = useState('Tap the microphone and speak in your language.');
  const [turns, setTurns] = useState<VoiceTurn[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Namaste! Ask Sahaya Voice about government services, documents, or schemes in ${localeInfo.englishName} (${localeInfo.nativeName}).`,
      engine: 'ready',
    },
  ]);
  const listenerRef = useRef<ReturnType<typeof voiceService.createBrowserListener>>(null);

  async function processQuery(text: string) {
    const clean = text.trim();
    if (!clean || sending) return;

    setSending(true);
    setTurns((prev) => [...prev, { id: `u_${Date.now()}`, role: 'user', text: clean }]);
    setStatusNote(`Getting answer in ${localeInfo.nativeName}...`);

    let reply = buildLocalReply(clean);
    let replyEngine: 'assistant' | 'local' = 'local';
    let fallbackPrefix = '';

    if (getApiBaseUrl()) {
      try {
        const res = await apiRequest<{ status?: string; data?: { reply?: string } }>(
          '/api/assistant/chat',
          {
            method: 'POST',
            body: { message: clean },
            timeoutMs: 10_000,
          }
        );
        if (res.data?.reply) {
          reply = res.data.reply;
          replyEngine = 'assistant';
        }
      } catch (err) {
        const detail = err instanceof Error ? err.message : 'Assistant service unreachable.';
        fallbackPrefix = `${detail} Using local reply. `;
      }
    }

    setTurns((prev) => [
      ...prev,
      { id: `a_${Date.now() + 1}`, role: 'assistant', text: reply, engine: replyEngine },
    ]);

    try {
      const speakRes = await voiceService.speak(reply, locale);
      if (speakRes.engine === 'sarvam') {
        setStatusNote(`${fallbackPrefix}Speaking reply via backend audio in ${localeInfo.nativeName}.`);
      } else if (speakRes.engine === 'browser') {
        setStatusNote(`${fallbackPrefix}Speaking reply via browser voice in ${localeInfo.nativeName}.`);
      } else {
        setStatusNote(`${fallbackPrefix}Reply shown below.`);
      }
    } finally {
      setSending(false);
    }
  }

  function toggleListening() {
    if (listening) {
      listenerRef.current?.stop();
      setListening(false);
      return;
    }

    const recognition = voiceService.createBrowserListener(locale, {
      onTranscript: (text) => {
        setTranscript(text);
        void processQuery(text);
      },
      onError: (err) => {
        setStatusNote(`Mic notice: ${err}. You can also tap a quick prompt below.`);
        setListening(false);
      },
      onEnd: () => setListening(false),
    });

    if (!recognition) {
      setStatusNote(
        'Voice input is not supported in this browser. Tap a suggested question below to hear the answer.'
      );
      return;
    }

    listenerRef.current = recognition;
    setTranscript('');
    setListening(true);
    setStatusNote(`Listening in ${localeInfo.nativeName} (${localeInfo.speechCode})...`);
    recognition.start();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">{t.nav.voice}</h1>
          <p className="text-sm text-[var(--muted)]">
            Speak naturally and get clear spoken answers in any of 11 Indian languages.
          </p>
        </div>
        <Badge tone="teal">
          {localeInfo.nativeName} · {localeInfo.shortLabel}
        </Badge>
      </div>

      {/* Voice Recorder Hero */}
      <section className="civic-hero-surface rounded-2xl p-6 sm:p-8 flex flex-col items-center text-center gap-4">
        <button
          type="button"
          onClick={toggleListening}
          aria-label={listening ? 'Stop listening' : 'Start listening'}
          className={`flex h-20 w-20 items-center justify-center rounded-full border-2 transition cursor-pointer ${
            listening
              ? 'bg-rose-500 border-white/80 animate-pulse'
              : 'bg-white/15 border-white/40 hover:bg-white/25'
          }`}
        >
          {listening ? (
            <MicOff className="h-8 w-8 text-white" />
          ) : (
            <Mic className="h-8 w-8 text-white" />
          )}
        </button>

        {/* Animated waveform bars */}
        <div className="flex h-7 items-center gap-1" aria-hidden="true">
          {[14, 24, 18, 28, 16, 26, 20, 14].map((height, idx) => (
            <span
              key={idx}
              style={{
                height: listening ? `${height}px` : '6px',
                transitionDelay: `${idx * 35}ms`,
              }}
              className="w-1.5 rounded-full bg-white/75 transition-all duration-300"
            />
          ))}
        </div>

        <p className="max-w-md text-xs text-white/85">{statusNote}</p>
        {transcript && (
          <div className="rounded-xl bg-white/12 px-3.5 py-2 text-xs text-white">
            Heard: &ldquo;{transcript}&rdquo;
          </div>
        )}
      </section>

      {/* Suggested Questions */}
      <Card className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-subtle)]">
          Try asking
        </h2>
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_PROMPTS.map((prompt) => (
            <Button
              key={prompt}
              variant="secondary"
              size="sm"
              disabled={sending}
              leftIcon={<Volume2 className="h-3.5 w-3.5 text-[var(--brand-teal)]" />}
              onClick={() => void processQuery(prompt)}
            >
              {prompt}
            </Button>
          ))}
        </div>
      </Card>

      {/* Conversation Transcript */}
      <Card className="space-y-3">
        <h2 className="font-display text-sm font-bold">Voice transcript</h2>
        <div className="space-y-2.5">
          {turns.map((turn) => (
            <div
              key={turn.id}
              className={`rounded-xl px-4 py-3 text-xs leading-relaxed ${
                turn.role === 'user'
                  ? 'ml-auto max-w-lg bg-[var(--brand-navy)] text-white'
                  : 'mr-auto max-w-xl border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)]'
              }`}
            >
              {turn.text}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
