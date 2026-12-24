import { CheckCircle2, Globe, Lock, Mic, ShieldCheck } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export function AuthBrandPanel() {
  const { t } = useApp();

  const highlights = [
    {
      icon: Globe,
      title: '11 Indian languages',
      detail: 'UI, voice guidance, and AI help tailored to your script.',
    },
    {
      icon: Lock,
      title: 'Zero-upload DocScan',
      detail: 'Documents are checked strictly on your device.',
    },
    {
      icon: Mic,
      title: 'Sahaya Voice assistant',
      detail: 'Ask by voice with Sarvam AI & browser fallback.',
    },
  ];

  return (
    <aside className="civic-hero-surface relative hidden lg:flex lg:flex-col lg:justify-between overflow-hidden p-10 xl:p-12">
      {/* Subtle geometric accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/5 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-emerald-300/10 blur-2xl"
      />

      <div className="relative flex items-center gap-3">
        <img
          src="/civicstep-logo.png"
          alt="CivicStep"
          className="h-11 w-11 rounded-2xl bg-white/95 object-contain p-1.5 shadow-sm"
        />
        <div>
          <div className="font-display text-lg font-bold text-white leading-tight">{t.appName}</div>
          <div className="text-xs text-white/75">Civic Trust Platform</div>
        </div>
      </div>

      <div className="relative space-y-6 my-auto py-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white">
          <ShieldCheck className="h-3.5 w-3.5" />
          Public services made clear
        </span>
        <h1 className="font-display text-3xl xl:text-4xl font-bold leading-tight text-white">
          Prepare every document right, the first time.
        </h1>
        <p className="max-w-md text-sm leading-relaxed text-white/80">
          Step-by-step checklists, eligibility guidance, plain-language form help, and private
          on-device document checks across India.
        </p>

        <ul className="space-y-3.5 pt-2">
          {highlights.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.title} className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/12 text-white">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">{item.title}</div>
                  <div className="text-xs text-white/75">{item.detail}</div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="relative flex items-center gap-2 text-xs text-white/75">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
        <span>{t.govNotice}</span>
      </div>
    </aside>
  );
}
