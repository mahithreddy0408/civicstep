import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, ExternalLink, RotateCcw, Sparkles } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { SCHEMES_DATA } from '@/data/mockCivicData';
import { Badge, Button, Card, ListenButton, ProgressSteps } from '@/components/ui';

interface Answers {
  role: string;
  income: string;
  area: string;
}

const STEPS = [
  {
    key: 'role' as const,
    question: 'Which profile best describes you or your family member?',
    options: [
      { value: 'student', label: 'Student' },
      { value: 'farmer', label: 'Farmer / Agricultural worker' },
      { value: 'woman', label: 'Woman applicant' },
      { value: 'senior', label: 'Senior citizen (60+)' },
    ],
  },
  {
    key: 'income' as const,
    question: 'What is your annual household income range?',
    options: [
      { value: 'low_income', label: 'Below ₹2.5 lakh' },
      { value: 'middle_income', label: '₹2.5 lakh – ₹6 lakh' },
      { value: 'other', label: 'Above ₹6 lakh' },
    ],
  },
  {
    key: 'area' as const,
    question: 'Where does your household reside?',
    options: [
      { value: 'rural', label: 'Rural / Gram Panchayat' },
      { value: 'urban', label: 'Urban / Municipal area' },
    ],
  },
];

export function SchemesPage() {
  const { t } = useApp();
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Answers>({
    role: 'student',
    income: 'low_income',
    area: 'rural',
  });
  const [showResults, setShowResults] = useState(false);

  const matched = useMemo(() => {
    const picked = [answers.role, answers.income, answers.area];
    return SCHEMES_DATA.map((scheme) => {
      const hits = scheme.eligibilityTags.filter((tag) => picked.includes(tag)).length;
      const score = Math.min(98, Math.max(35, Math.round((hits / 2) * 85 + 10)));
      return { ...scheme, matchScore: score };
    }).sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));
  }, [answers]);

  const currentStep = STEPS[stepIndex];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">{t.nav.schemes}</h1>
          <p className="text-sm text-[var(--muted)]">
            Answer 3 quick questions to surface likely welfare schemes and required proofs.
          </p>
        </div>
        {showResults && (
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            onClick={() => {
              setStepIndex(0);
              setShowResults(false);
            }}
          >
            Retake check
          </Button>
        )}
      </div>

      {!showResults ? (
        <Card className="mx-auto max-w-2xl space-y-6 p-6">
          <ProgressSteps
            currentStep={stepIndex + 1}
            totalSteps={STEPS.length}
            label={`Question ${stepIndex + 1} of ${STEPS.length}`}
          />

          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-[var(--text)]">
              {currentStep.question}
            </h2>
            <ListenButton text={currentStep.question} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentStep.options.map((opt) => {
              const selected = answers[currentStep.key] === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() =>
                    setAnswers((prev) => ({ ...prev, [currentStep.key]: opt.value }))
                  }
                  className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-3.5 text-left text-sm font-medium transition cursor-pointer ${
                    selected
                      ? 'border-[var(--brand-teal)] bg-[var(--brand-teal-soft)] text-[var(--brand-navy)] dark:text-[var(--text)]'
                      : 'border-[var(--border)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <span>{opt.label}</span>
                  {selected && <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--brand-teal)]" />}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-2">
            <Button
              variant="ghost"
              size="sm"
              disabled={stepIndex === 0}
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
            >
              Back
            </Button>
            {stepIndex < STEPS.length - 1 ? (
              <Button
                variant="primary"
                rightIcon={<ArrowRight className="h-4 w-4" />}
                onClick={() => setStepIndex((i) => i + 1)}
              >
                Next
              </Button>
            ) : (
              <Button
                variant="teal"
                leftIcon={<Sparkles className="h-4 w-4" />}
                onClick={() => setShowResults(true)}
              >
                See matched schemes
              </Button>
            )}
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {matched.map((scheme) => (
            <Card key={scheme.id} interactive className="flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge tone="teal">{scheme.matchScore}% match</Badge>
                    <Badge tone="neutral">{scheme.category}</Badge>
                  </div>
                  <ListenButton text={`${scheme.title}. Benefit: ${scheme.benefit}. ${scheme.summary}`} />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold">{scheme.title}</h2>
                  <p className="text-xs text-[var(--muted)]">{scheme.department}</p>
                </div>
                <p className="text-xs font-semibold text-[var(--brand-teal)]">{scheme.benefit}</p>
                <p className="text-xs text-[var(--muted)] leading-relaxed">{scheme.summary}</p>
              </div>

              <div className="space-y-3 border-t border-[var(--border)] pt-3">
                <div className="flex flex-wrap gap-1.5">
                  {scheme.requiredDocs.map((doc) => (
                    <span
                      key={doc}
                      className="rounded-md bg-[var(--surface-subtle)] border border-[var(--border)] px-2 py-0.5 text-[11px] text-[var(--muted)]"
                    >
                      {doc}
                    </span>
                  ))}
                </div>
                <a
                  href={scheme.applyUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--brand-teal)] hover:underline"
                >
                  Verify eligibility on official portal
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
