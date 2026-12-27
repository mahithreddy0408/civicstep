import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, CheckSquare, LayoutGrid, MapPin, ShieldCheck } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Card, ListenButton } from '@/components/ui';

export function ActionCardsGrid() {
  const { t, plainWords } = useApp();

  const actions = [
    {
      to: '/services',
      icon: LayoutGrid,
      title: 'Public Services',
      description: plainWords
        ? 'Search easy guides for Aadhaar, certificates, and bills.'
        : 'Browse government services with fees, timelines, and required docs.',
      cta: 'Browse services',
      topBar: 'from-[#112e53] to-[#2b5b99]',
      accent:
        'bg-[var(--brand-navy-soft)] text-[var(--brand-navy)] dark:text-[#93c5fd] ring-1 ring-[var(--brand-navy)]/10',
    },
    {
      to: '/checklist',
      icon: CheckSquare,
      title: 'Document Checklist',
      description: plainWords
        ? 'Pick any document and tick off what you need to carry.'
        : 'Search a document, add custom items, print, or share on WhatsApp.',
      cta: 'Open checklist',
      topBar: 'from-[#2d7867] to-[#3fa58f]',
      accent: 'bg-[var(--brand-teal-soft)] text-[var(--brand-teal)] ring-1 ring-[var(--brand-teal)]/15',
    },
    {
      to: '/offices',
      icon: MapPin,
      title: 'Find a Center',
      description: plainWords
        ? 'Locate nearby Aadhaar, Passport, RTO, or MeeSeva offices.'
        : 'Google Maps directions, timings, and visit tips for local centers.',
      cta: 'Find nearby',
      topBar: 'from-[#1e4a7a] to-[#3a75b5]',
      accent:
        'bg-[var(--brand-navy-soft)] text-[var(--brand-navy)] dark:text-[#93c5fd] ring-1 ring-[var(--brand-navy)]/10',
    },
    {
      to: '/digilocker',
      icon: ShieldCheck,
      title: 'DigiLocker Guide',
      description: plainWords
        ? 'See which papers you can get on your phone without visiting.'
        : 'Check which documents are instant digital vs. require a visit.',
      cta: 'Check wallet',
      topBar: 'from-[#246153] to-[#3fa58f]',
      accent: 'bg-[var(--brand-teal-soft)] text-[var(--brand-teal)] ring-1 ring-[var(--brand-teal)]/15',
    },
  ];

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-base font-bold text-[var(--text)]">
          {t.home.quickActionsTitle}
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {actions.map((action, index) => {
          const Icon = action.icon;
          return (
            <motion.div
              key={action.to}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.26,
                delay: 0.06 + index * 0.05,
                ease: [0.22, 1, 0.36, 1],
              }}
              whileHover={{ y: -3 }}
              className="group h-full"
            >
              <Card className="relative h-full overflow-hidden flex flex-col justify-between gap-4 hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-md)] transition-all">
                <div
                  aria-hidden="true"
                  className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${action.topBar} opacity-85 group-hover:opacity-100 transition-opacity`}
                />
                <div className="space-y-3 pt-1">
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${action.accent}`}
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
