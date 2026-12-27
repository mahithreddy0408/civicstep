import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { MessageSquareText, Send } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import type { ChatMessage } from '@/types/civic';
import { apiRequest, getApiBaseUrl } from '@/services/api';
import { Badge, Button, Card, Input, ListenButton } from '@/components/ui';


function localCopilotAnswer(question: string): string {
  const q = question.toLowerCase();
  if (q.includes('income')) {
    return 'To get an Income Certificate, keep your Aadhaar card, address/ration card proof, salary slip or self-declaration, and 1 passport photo ready. Typical turnaround is 7–14 working days on your state e-District portal.';
  }
  if (q.includes('ifsc')) {
    return 'IFSC is an 11-character code on the first page of your bank passbook. Double-check that the 5th character is the digit zero (0), not the letter O.';
  }
  if (q.includes('scholarship') || q.includes('nsp')) {
    return 'For National Scholarship Portal (NSP) applications, keep your Income Certificate, previous marksheet, bank passbook copy, and institution bonafide certificate scanned under 5 MB.';
  }
  return 'Here is a quick checklist: verify your exact form on the official .gov.in portal, run your scans locally in DocScan for sharpness and size, and carry originals plus one self-attested photocopy.';
}

export function CoPilotPage() {
  const { t, locale, localeInfo } = useApp();
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      role: 'assistant',
      content: `Hi! I am CivicStep CoPilot (${localeInfo.nativeName}). Ask about required documents, form fields, fees, or deadlines.`,
      locale,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      source: 'local',
    },
  ]);

  async function sendMessage(text: string) {
    const clean = text.trim();
    if (!clean || sending) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: clean,
      locale,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    let replyContent = localCopilotAnswer(clean);
    let source: ChatMessage['source'] = 'local';
    setNotice(null);

    if (getApiBaseUrl()) {
      try {
        const res = await apiRequest<{ status?: string; data?: { reply?: string } }>(
          '/api/assistant/chat',
          {
            method: 'POST',
            body: { message: clean },
            timeoutMs: 30_000,
          }
        );
        if (res.data?.reply) {
          replyContent = res.data.reply;
          source = 'sarvam';
        }
      } catch (err) {
        const detail = err instanceof Error ? err.message : 'Assistant service unreachable.';
        setNotice(`${detail} Showing local guidance.`);
      }
    }

    setMessages((prev) => [
      ...prev,
      {
        id: `a_${Date.now()}`,
        role: 'assistant',
        content: replyContent,
        locale,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        source,
      },
    ]);
    setSending(false);
  }

  // Send the question typed on the home page, once
  const location = useLocation();
  const navigate = useNavigate();
  const sentFromHome = useRef(false);
  useEffect(() => {
    const question = (location.state as { question?: string } | null)?.question;
    if (!question || sentFromHome.current) return;
    sentFromHome.current = true;
    navigate(location.pathname, { replace: true, state: null });
    void sendMessage(question);
  }, []);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void sendMessage(input);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">{t.nav.copilot}</h1>
          <p className="text-sm text-[var(--muted)]">
            Ask about required documents, schemes, form fields, fees, or deadlines in your language.
          </p>
        </div>
        <Badge tone="teal">
          <MessageSquareText className="h-3 w-3" />
          {localeInfo.nativeName} · {localeInfo.code}
        </Badge>
      </div>

      <Card className="flex flex-col gap-4 min-h-[420px]">
        <div className="flex-1 space-y-3 overflow-y-auto max-h-[460px] pr-1">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col gap-1.5 ${
                msg.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-xl whitespace-pre-line rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[var(--brand-navy)] text-white'
                    : 'border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)]'
                }`}
              >
                {msg.content}
              </div>
              <div className="flex items-center gap-2 text-[10px] text-[var(--muted-subtle)] tabular-nums">
                <span>{msg.timestamp}</span>
                {msg.role === 'assistant' && <ListenButton text={msg.content} />}
              </div>
            </div>
          ))}
        </div>

        {notice && (
          <p role="status" className="text-[11px] text-[var(--muted)]">
            {notice}
          </p>
        )}

        <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-[var(--border)] pt-3">
          <Input
            placeholder="Ask about Income Certificate, IFSC code, NSP scholarship..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <Button
            type="submit"
            variant="teal"
            loading={sending}
            rightIcon={<Send className="h-3.5 w-3.5" />}
          >
            Send
          </Button>
        </form>
      </Card>
    </div>
  );
}
