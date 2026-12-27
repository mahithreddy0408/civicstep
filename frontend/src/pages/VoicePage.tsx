import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Volume2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { askAssistant } from '@/services/assistantService';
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
  const recorderRef = useRef<MediaRecorder | null>(null);
  const stopTimer = useRef(0);

  // Release the microphone when leaving the page
  useEffect(
    () => () => {
      window.clearTimeout(stopTimer.current);
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== 'inactive') {
        recorder.onstop = null;
        recorder.stop();
        recorder.stream.getTracks().forEach((track) => track.stop());
      }
    },
    []
  );

  async function processQuery(text: string) {
    setTurns((prev) => [...prev, { id: `u_${Date.now()}`, role: 'user', text }]);
    setStatusNote('Getting your answer...');
    const reply = await askAssistant(text, locale);
    setTurns((prev) => [
      ...prev,
      { id: `a_${Date.now()}`, role: 'assistant', text: reply, engine: 'assistant' },
    ]);
    setStatusNote('Speaking the reply...');
    await voiceService.speak(reply, locale);
    setStatusNote('Tap the microphone and speak in your language.');
  }

  async function handle(work: () => Promise<void>) {
    setSending(true);
    try {
      await work();
    } catch (error) {
      setStatusNote(error instanceof Error ? error.message : 'Something went wrong. Please try again.');
    } finally {
      setSending(false);
    }
  }

  async function toggleListening() {
    if (listening) {
      recorderRef.current?.stop();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      recorder.ondataavailable = (event) => chunks.push(event.data);
      recorder.onstop = () => {
        window.clearTimeout(stopTimer.current);
        stream.getTracks().forEach((track) => track.stop());
        setListening(false);
        void handle(async () => {
          setStatusNote('Converting your speech to text...');
          const text = await voiceService.transcribeBlob(new Blob(chunks, { type: recorder.mimeType }));
          if (!text) {
            setStatusNote('I could not hear anything. Please try again.');
            return;
          }
          setTranscript(text);
          await processQuery(text);
        });
      };
      recorderRef.current = recorder;
      recorder.start();
      // The backend accepts up to 30 seconds
      stopTimer.current = window.setTimeout(() => recorder.stop(), 28_000);
      setTranscript('');
      setListening(true);
      setStatusNote('Listening... tap again when you finish.');
    } catch {
      setStatusNote('Microphone is not available. Allow microphone access in your browser.');
    }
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
          onClick={() => void toggleListening()}
          disabled={sending}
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
            Heard: <span data-no-translate>&ldquo;{transcript}&rdquo;</span>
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
              onClick={() => void handle(() => processQuery(prompt))}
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
             data-no-translate>
              {turn.text}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
