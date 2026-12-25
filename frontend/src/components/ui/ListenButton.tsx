import { useState } from 'react';
import { Square, Volume2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { voiceService } from '@/services/voiceService';

export interface ListenButtonProps {
  text: string;
  label?: string;
  tone?: 'default' | 'inverted';
  className?: string;
}

export function ListenButton({
  text,
  label,
  tone = 'default',
  className = '',
}: ListenButtonProps) {
  const { locale, t } = useApp();
  const [speaking, setSpeaking] = useState(false);

  async function handleToggle() {
    if (speaking) {
      voiceService.stopSpeaking();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    try {
      await voiceService.speak(text, locale);
    } finally {
      window.setTimeout(() => setSpeaking(false), 1800);
    }
  }

  const toneClass =
    tone === 'inverted'
      ? 'bg-white/15 hover:bg-white/25 text-white border border-white/20'
      : 'bg-[var(--surface-subtle)] hover:border-[var(--border-strong)] text-[var(--text)] border border-[var(--border)]';

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={speaking ? 'Stop reading' : label ?? t.listen}
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer whitespace-nowrap ${toneClass} ${className}`}
    >
      {speaking ? <Square className="h-3 w-3 fill-current" /> : <Volume2 className="h-3.5 w-3.5" />}
      <span>{label ?? t.listen}</span>
    </button>
  );
}
