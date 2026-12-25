import React, { useEffect, useRef, useState } from 'react';
import { Square, Volume2 } from 'lucide-react';
import type { Language } from '../../types/civic';
import {
  isSpeechSupported,
  speakText,
  stopSpeaking,
  subscribeSpeechStop,
} from '../../utils/storage';

export interface AudioButtonProps {
  text: string;
  lang: Language;
  label?: string;
  stopLabel?: string;
  size?: 'sm' | 'md';
  hideIfUnsupported?: boolean;
  className?: string;
}

const DEFAULT_LABELS: Record<Language, { listen: string; stop: string }> = {
  en: { listen: 'Listen', stop: 'Stop' },
  kn: { listen: 'ಕೇಳಿ', stop: 'ನಿಲ್ಲಿಸಿ' },
  hi: { listen: 'सुनें', stop: 'रोकें' },
};

export const AudioButton: React.FC<AudioButtonProps> = ({
  text,
  lang,
  label,
  stopLabel,
  size = 'sm',
  hideIfUnsupported = true,
  className = '',
}) => {
  const [supported] = useState(() => isSpeechSupported());
  const [speaking, setSpeaking] = useState(false);
  const speakingRef = useRef(false);

  useEffect(() => {
    speakingRef.current = speaking;
  }, [speaking]);

  useEffect(() => {
    const unsubscribe = subscribeSpeechStop(() => {
      speakingRef.current = false;
      setSpeaking(false);
    });
    return () => {
      unsubscribe();
      if (speakingRef.current) {
        stopSpeaking();
      }
    };
  }, []);

  if (!supported && hideIfUnsupported) {
    return null;
  }

  const defaults = DEFAULT_LABELS[lang] ?? DEFAULT_LABELS.en;
  const displayLabel = speaking
    ? (stopLabel ?? defaults.stop)
    : (label ?? defaults.listen);

  const handleToggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (!supported) return;

    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }

    const started = speakText(text, lang, {
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });

    if (started) {
      setSpeaking(true);
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={!supported}
      aria-pressed={speaking}
      aria-label={speaking ? `${displayLabel} reading` : `${displayLabel}: ${text.slice(0, 60)}`}
      className={[
        'no-print civic-touch inline-flex items-center rounded-full border font-semibold',
        'transition-all duration-150 cursor-pointer select-none whitespace-nowrap',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        size === 'sm' ? 'px-2.5 py-1 text-xs gap-1.5 min-h-[32px]' : 'px-3.5 py-1.5 text-sm gap-2 min-h-[38px]',
        speaking
          ? 'bg-[#1E6B5C] text-white border-[#1E6B5C] shadow-sm'
          : 'bg-[#E6F4F0] text-[#1E6B5C] border-[#B7DDD3] hover:bg-[#D5ECE5]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {speaking ? (
        <span className="relative inline-flex items-center justify-center">
          <span className="absolute inline-flex h-4 w-4 rounded-full bg-white/40 animate-ping" />
          <Square className="relative h-3 w-3 fill-current" aria-hidden="true" />
        </span>
      ) : (
        <Volume2 className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} aria-hidden="true" />
      )}
      <span>{displayLabel}</span>
    </button>
  );
};

export default AudioButton;
