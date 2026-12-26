import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { SCHEMES_DATA } from '@/data/mockCivicData';
import { apiRequest, getApiBaseUrl } from '@/services/api';
import { Badge, Button, Card, ListenButton, ProgressSteps, type BadgeTone } from '@/components/ui';

type EligibilityStatus = 'likely_match' | 'insufficient_info' | 'not_match';

interface Answers {
  role: string;
  income: string;
  area: string;
}

interface EvaluatedScheme {
  id: string;
  title: string;
  department: string;
  benefit: string;
  category: string;
  status: EligibilityStatus;
  reasons: string[];
  requiredDocs: string[];
  missingInfo: string[];
  applyUrl: string;
  isDemoEstimate: true;
}

interface EligibilityResponse {
  isDemoEstimate: true;
  disclaimer: string;
  summary: {
    likelyMatch: number;
    insufficientInfo: number;
    notMatch: number;
    total: number;
  };
  results: EvaluatedScheme[];
}

const DEMO_DISCLAIMER =
  'Demo estimate only based on unverified MVP data — not official government advice. Always verify actual eligibility, documents, and deadlines on the official portal.';

const STATUS_META: Record<EligibilityStatus, { label: string; tone: BadgeTone }> = {
  likely_match: { label: 'Likely match (demo)', tone: 'teal' },
  insufficient_info: { label: 'Insufficient info', tone: 'warning' },
  not_match: { label: 'Unlikely match (demo)', tone: 'neutral' },
};

const ROLE_VALUES = ['student', 'farmer', 'woman', 'senior'];
const INCOME_VALUES = ['low_income', 'middle_income', 'other'];
const AREA_VALUES = ['rural', 'urban'];

function evaluateLocally(answers: Answers): EligibilityResponse {
  const results: EvaluatedScheme[] = SCHEMES_DATA.map((scheme) => {
    const roleTags = scheme.eligibilityTags.filter((tag) => ROLE_VALUES.includes(tag));
    const incomeTags = scheme.eligibilityTags.filter((tag) => INCOME_VALUES.includes(tag));
    const areaTags = scheme.eligibilityTags.filter((tag) => AREA_VALUES.includes(tag));

    const reasons: string[] = [];
    const missingInfo: string[] = [];
    let hasMismatch = false;
    let hasMissing = false;

    const checks: Array<[string, string[], string]> = [
      ['applicant profile', roleTags, answers.role],
      ['annual household income', incomeTags, answers.income],
      ['residence area', areaTags, answers.area],
    ];

    for (const [label, tags, value] of checks) {
      if (tags.length === 0) continue;
      if (!value) {
        hasMissing = true;
        missingInfo.push(`Provide ${label} to evaluate this demo rule.`);
      } else if (tags.includes(value)) {
        reasons.push(`Matches demo ${label} tag.`);
      } else {
        hasMismatch = true;
        reasons.push(`Does not match demo ${label} tag.`);
      }
    }

    missingInfo.push('Official eligibility rules must be verified on the government portal.');

    const status: EligibilityStatus = hasMismatch
      ? 'not_match'
      : hasMissing
        ? 'insufficient_info'
        : 'likely_match';

    return {
      id: scheme.id,
      title: scheme.title,
      department: scheme.department,
      benefit: scheme.benefit,
      category: scheme.category,
      status,
      reasons,
      requiredDocs: scheme.requiredDocs,
      missingInfo,
      applyUrl: scheme.applyUrl,
      isDemoEstimate: true as const,
    };
  }).sort((a, b) => {
    const order: Record<EligibilityStatus, number> = {
      likely_match: 0,
      insufficient_info: 1,
      not_match: 2,
    };
    return order[a.status] - order[b.status];
  });

  return {
    isDemoEstimate: true,
    disclaimer: DEMO_DISCLAIMER,
    summary: {
      likelyMatch: results.filter((r) => r.status === 'likely_match').length,
      insufficientInfo: results.filter((r) => r.status === 'insufficient_info').length,
      notMatch: results.filter((r) => r.status === 'not_match').length,
      total: results.length,
    },
    results,
  };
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
  const [checking, setChecking] = useState(false);
  const [apiResult, setApiResult] = useState<EligibilityResponse | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const fallbackResult = useMemo(() => evaluateLocally(answers), [answers]);
  const evaluation = apiResult ?? fallbackResult;
  const currentStep = STEPS[stepIndex];

  async function runCheck() {
    setChecking(true);
    setNotice(null);
    let nextResult: EligibilityResponse | null = null;

    if (getApiBaseUrl()) {
      try {
        const res = await apiRequest<{ status?: string; data?: EligibilityResponse }>(
          '/api/eligibility/check',
          {
            method: 'POST',
            body: {
              role: answers.role,
              income: answers.income,
              area: answers.area,
            },
            timeoutMs: 8000,
          }
        );
        if (res.data?.results) {
          nextResult = res.data;
        }
      } catch (err) {
        const detail = err instanceof Error ? err.message : 'Eligibility service unreachable.';
        setNotice(`${detail} Showing local demo estimate.`);
      }
    }

    setApiResult(nextResult);
    setChecking(false);
    setShowResults(true);
  }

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
              setApiResult(null);
              setNotice(null);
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
                loading={checking}
                leftIcon={<Sparkles className="h-4 w-4" />}
                onClick={() => void runCheck()}
              >
                See matched schemes
              </Button>
            )}
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="flex items-start gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-3 text-xs text-[var(--muted)]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-teal)]" />
            <div className="space-y-1">
              <p className="font-medium text-[var(--text)]">
                Demo estimate — {evaluation.summary.likelyMatch} likely match
                {evaluation.summary.likelyMatch === 1 ? '' : 'es'},{' '}
                {evaluation.summary.insufficientInfo} needing more info,{' '}
                {evaluation.summary.notMatch} unlikely match
                {evaluation.summary.notMatch === 1 ? '' : 'es'}.
              </p>
              <p>{evaluation.disclaimer}</p>
              {notice && <p role="status">{notice}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {evaluation.results.map((scheme) => {
              const meta = STATUS_META[scheme.status];
              return (
                <Card key={scheme.id} interactive className="flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                        <Badge tone="neutral">{scheme.category}</Badge>
                      </div>
                      <ListenButton text={`${scheme.title}. Benefit: ${scheme.benefit}. ${meta.label}.`} />
                    </div>
                    <div>
                      <h2 className="font-display text-base font-bold">{scheme.title}</h2>
                      <p className="text-xs text-[var(--muted)]">{scheme.department}</p>
                    </div>
                    <p className="text-xs font-semibold text-[var(--brand-teal)]">{scheme.benefit}</p>
                    {scheme.reasons.length > 0 && (
                      <ul className="space-y-1 text-xs text-[var(--muted)] list-disc pl-4">
                        {scheme.reasons.map((reason) => (
                          <li key={reason}>{reason}</li>
                        ))}
                      </ul>
                    )}
                    {scheme.missingInfo.length > 0 && (
                      <div className="rounded-lg bg-[var(--surface-subtle)] border border-[var(--border)] px-3 py-2 text-[11px] text-[var(--muted)] space-y-0.5">
                        <p className="font-medium text-[var(--text)]">Not verified by this quick check:</p>
                        <ul className="list-disc pl-4 space-y-0.5">
                          {scheme.missingInfo.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}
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
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
