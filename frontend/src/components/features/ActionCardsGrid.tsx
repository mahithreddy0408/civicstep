import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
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
      topBar: 'from-[#112e53] to-[#2b5b99]',
      accent:
        'bg-[var(--brand-navy-soft)] text-[var(--brand-navy)] dark:text-[#93c5fd] ring-1 ring-[var(--brand-navy)]/10',
    },
    {
      to: '/schemes',
      icon: Sparkles,
      title: t.home.actionCheckScheme,
      description: plainWords
        ? 'Answer 3 simple questions to see schemes that can help your family.'
        : 'Complete a quick eligibility check to discover matched welfare schemes.',
      cta: 'Start check',
      topBar: 'from-[#2d7867] to-[#3fa58f]',
      accent: 'bg-[var(--brand-teal-soft)] text-[var(--brand-teal)] ring-1 ring-[var(--brand-teal)]/15',
    },
    {
      to: '/voice',
      icon: Mic,
      title: t.home.actionAskVoice,
      description: plainWords
        ? 'Speak in your own language to ask what papers you need.'
        : 'Talk to Sahaya Voice in any of 11 Indian languages.',
      cta: 'Launch voice',
      topBar: 'from-[#1d4ed8] to-[#3b82f6]',
      accent: 'bg-[var(--info-soft)] text-[var(--info)] ring-1 ring-[var(--info)]/15',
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
        {actions.map((action, index) => {
          const Icon = action.icon;
          return (
            <motion.div
              key={action.to}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.28,
                delay: 0.08 + index * 0.06,
                ease: [0.22, 1, 0.36, 1],
              }}
              whileHover={{ y: -3 }}
              className="group h-full"
            >
              <Card className="relative h-full overflow-hidden flex flex-col justify-between gap-4 hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-md)] transition-all">
                <div
                  aria-hidden="true"
                  className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${action.topBar} opacity-80 group-hover:opacity-100 transition-opacity`}
                />
                <div className="space-y-3 pt-1">
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${action.accent}`}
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
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--brand-teal)]"
                >
                  <span>{action.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
