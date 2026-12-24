import { Link } from 'react-router-dom';
import { ArrowRight, LayoutGrid, Mic, Sparkles } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Card, ListenButton } from '@/components/ui';

export function ActionCardsGrid() {
  const { t, plainWords } = useApp();

  const actions = [
    {
      to: '/services',
      icon: LayoutGrid,
      title: t.home.actionFindService,
      description: plainWords
        ? 'Search easy step-by-step guides for Aadhaar, certificates, and bills.'
        : 'Browse essential government services with fees, timelines, and required documents.',
      cta: 'Open directory',
      accent: 'bg-[var(--brand-navy-soft)] text-[var(--brand-navy)] dark:text-[#93c5fd]',
    },
    {
      to: '/schemes',
      icon: Sparkles,
      title: t.home.actionCheckScheme,
      description: plainWords
        ? 'Answer 4 simple questions to see schemes that can help your family.'
        : 'Complete a quick eligibility check to discover matched welfare schemes.',
      cta: 'Start check',
      accent: 'bg-[var(--brand-teal-soft)] text-[var(--brand-teal)]',
    },
    {
      to: '/voice',
      icon: Mic,
      title: t.home.actionAskVoice,
      description: plainWords
        ? 'Speak in your own language to ask what papers you need.'
        : 'Talk to Sahaya Voice in any of 11 Indian languages with Sarvam AI & fallback.',
      cta: 'Launch voice',
      accent: 'bg-[var(--info-soft)] text-[var(--info)]',
    },
  ];

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-base font-bold text-[var(--text)]">
          {t.home.quickActionsTitle}
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <Card key={action.to} interactive className="flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${action.accent}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <ListenButton text={`${action.title}. ${action.description}`} />
                </div>

                <div className="space-y-1">
                  <h3 className="font-display text-sm font-bold text-[var(--text)]">
                    {action.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-[var(--muted)]">
                    {action.description}
                  </p>
                </div>
              </div>

              <Link
                to={action.to}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--brand-teal)] hover:underline"
              >
                <span>{action.cta}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
