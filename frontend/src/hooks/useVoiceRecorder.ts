import { useEffect, useRef, useState } from 'react';
import { voiceService } from '@/services/voiceService';

/** Records from the mic and turns the speech into text with Sarvam (saaras). */
export function useVoiceRecorder(onText: (text: string) => void, onError: (message: string) => void) {
  const [listening, setListening] = useState(false);
  const [converting, setConverting] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const timer = useRef(0);
  const handlers = useRef({ onText, onError });
  handlers.current = { onText, onError };

  // Release the microphone when leaving the page
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== 'inactive') {
        recorder.onstop = null;
        recorder.stop();
        recorder.stream.getTracks().forEach((track) => track.stop());
      }
    },
    []
  );

  async function toggle() {
    if (recorderRef.current?.state === 'recording') {
      recorderRef.current.stop();
      return;
    }
    voiceService.stopSpeaking();
    handlers.current.onError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      recorder.ondataavailable = (event) => chunks.push(event.data);
      recorder.onstop = async () => {
        window.clearTimeout(timer.current);
        stream.getTracks().forEach((track) => track.stop());
        setListening(false);
        setConverting(true);
        try {
          const text = await voiceService.transcribeBlob(new Blob(chunks, { type: recorder.mimeType }));
          if (text) handlers.current.onText(text);
          else handlers.current.onError('I could not hear anything. Please try again.');
        } catch (error) {
          handlers.current.onError(error instanceof Error ? error.message : 'Speech to text failed.');
        } finally {
          setConverting(false);
        }
      };
      recorderRef.current = recorder;
      recorder.start();
      // The backend accepts up to 30 seconds
      timer.current = window.setTimeout(() => recorder.stop(), 28_000);
      setListening(true);
    } catch {
      handlers.current.onError('Microphone is not available. Allow microphone access in your browser.');
    }
  }

  return { listening, converting, toggle };
}
