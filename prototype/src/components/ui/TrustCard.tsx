import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  IndianRupee,
  Phone,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { Language, TrustCardInfo } from '../../types/civic';
import { Badge } from './Badge';

export interface TrustCardProps {
  trust: TrustCardInfo;
  lang: Language;
  compact?: boolean;
  className?: string;
}

const LABELS = {
  en: {
    heading: 'Verified Official Guidance',
    fresh: 'Recently Verified',
    reviewSoon: 'Needs Re-Check Soon',
    staleBanner:
      'Rules or fees for this service may update soon. Double-check on the official portal before paying.',
    source: 'Official Source',
    updated: 'Last Verified',
    fee: 'Official Fee',
    processing: 'Typical Time',
    safeguard: 'Zero Unofficial Fee Safeguard',
    helpline: 'Grievance Helpline',
    grievancePortal: 'Report issue',
    openPortal: 'Open Official Portal',
    verifiedBy: 'Checked by',
  },
  kn: {
    heading: 'ಪರಿಶೀಲಿಸಿದ ಅಧಿಕೃತ ಮಾರ್ಗದರ್ಶನ',
    fresh: 'ಇತ್ತೀಚೆಗೆ ಪರಿಶೀಲಿಸಲಾಗಿದೆ',
    reviewSoon: 'ಶೀಘ್ರದಲ್ಲೇ ಮರುಪರಿಶೀಲನೆ ಅಗತ್ಯ',
    staleBanner:
      'ಈ ಸೇವೆಯ ನಿಯಮಗಳು ಅಥವಾ ಶುಲ್ಕಗಳು ಶೀಘ್ರದಲ್ಲಿ ಬದಲಾಗಬಹುದು. ಹಣ ಪಾವತಿಸುವ ಮೊದಲು ಅಧಿಕೃತ ಪೋರ್ಟಲ್ ಪರಿಶೀಲಿಸಿ.',
    source: 'ಅಧಿಕೃತ ಮೂಲ',
    updated: 'ಕೊನೆಯ ಪರಿಶೀಲನೆ',
    fee: 'ಅಧಿಕೃತ ಶುಲ್ಕ',
    processing: 'ಸಾಮಾನ್ಯ ಸಮಯ',
    safeguard: 'ಅನಧಿಕೃತ ಶುಲ್ಕ ರಕ್ಷಣೆ',
    helpline: 'ದೂರು ಸಹಾಯವಾಣಿ',
    grievancePortal: 'ದೂರು ನೀಡಿ',
    openPortal: 'ಅಧಿಕೃತ ಪೋರ್ಟಲ್ ತೆರೆಯಿರಿ',
    verifiedBy: 'ಪರಿಶೀಲಿಸಿದವರು',
  },
  hi: {
    heading: 'सत्यापित आधिकारिक मार्गदर्शन',
    fresh: 'हाल ही में सत्यापित',
    reviewSoon: 'शीघ्र पुनः जांच आवश्यक',
    staleBanner:
      'इस सेवा के नियम या शुल्क जल्द बदल सकते हैं। भुगतान से पहले आधिकारिक पोर्टल पर पुष्टि करें।',
    source: 'आधिकारिक स्रोत',
    updated: 'अंतिम सत्यापन',
    fee: 'आधिकारिक शुल्क',
    processing: 'सामान्य समय',
    safeguard: 'शून्य अनधिकृत शुल्क सुरक्षा',
    helpline: 'शिकायत हेल्पलाइन',
    grievancePortal: 'शिकायत दर्ज करें',
    openPortal: 'आधिकारिक पोर्टल खोलें',
    verifiedBy: 'सत्यापनकर्ता',
  },
} as const;

export const TrustCard: React.FC<TrustCardProps> = ({
  trust,
  lang,
  compact = false,
  className = '',
}) => {
  const L = LABELS[lang] ?? LABELS.en;
  const isFresh = trust.freshness === 'fresh';

  return (
    <section
      aria-label={L.heading}
      className={[
        'civic-card overflow-hidden',
        isFresh ? 'border-[#CFE3DC]' : 'border-[#EBC88B]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {/* Header strip */}
      <div
        className={[
          'flex flex-wrap items-center justify-between gap-2 border-b',
          compact ? 'px-3.5 py-2.5' : 'px-4 py-3 sm:px-5',
          isFresh
            ? 'bg-[#EEF4F2] border-[#DCE8E4]'
            : 'bg-[#FEF3E2] border-[#F2D199]',
        ].join(' ')}
      >
        <div className="flex items-center gap-2 min-w-0">
          {isFresh ? (
            <ShieldCheck
              className="h-4 w-4 sm:h-5 sm:w-5 text-[#0F7A52] shrink-0"
              aria-hidden="true"
            />
          ) : (
            <AlertTriangle
              className="h-4 w-4 sm:h-5 sm:w-5 text-[#B45309] shrink-0"
              aria-hidden="true"
            />
          )}
          <span className="font-display font-bold text-sm text-[#0E2A47] truncate">
            {L.heading}
          </span>
        </div>

        <Badge
          variant={isFresh ? 'emerald' : 'amber'}
          size="sm"
          icon={
            isFresh ? (
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            )
          }
        >
          {isFresh ? L.fresh : L.reviewSoon}
        </Badge>
      </div>

      {/* Stale rule notice when flagged review_soon */}
      {!isFresh && (
        <div className="flex items-start gap-2 px-4 py-2.5 bg-[#FFF9EE] border-b border-[#F2D199] text-xs sm:text-sm text-[#92400E]">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-snug">{L.staleBanner}</p>
        </div>
      )}

      {/* Body grid */}
      <div className={compact ? 'p-3.5 space-y-3' : 'p-4 sm:p-5 space-y-4'}>
        <div
          className={[
            'grid gap-3',
            compact ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-3',
          ].join(' ')}
        >
          {/* Official Source */}
          <div className="space-y-0.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              {L.source}
            </div>
            <div className="text-sm font-semibold text-[#0E2033]">
              {trust.sourceName[lang]}
            </div>
            {!compact && (
              <div className="text-xs text-[#64748B]">
                {L.updated}:{' '}
                <span className="font-medium text-[#43566A] tabular-nums-civic">
                  {trust.lastUpdated}
                </span>
              </div>
            )}
          </div>

          {/* Official Fee */}
          <div className="space-y-0.5">
            <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              <IndianRupee className="h-3 w-3" aria-hidden="true" />
              {L.fee}
            </div>
            <div className="text-sm font-semibold text-[#0E2033]">
              {trust.officialFee[lang]}
            </div>
            {compact && (
              <div className="text-xs text-[#64748B] tabular-nums-civic">
                {L.updated}: {trust.lastUpdated}
              </div>
            )}
          </div>

          {/* Processing Time */}
          {!compact && (
            <div className="space-y-0.5">
              <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                <Clock className="h-3 w-3" aria-hidden="true" />
                {L.processing}
              </div>
              <div className="text-sm font-semibold text-[#0E2033]">
                {trust.processingTime[lang]}
              </div>
              <div className="text-xs text-[#64748B]">
                {L.verifiedBy}: {trust.verifiedBy[lang]}
              </div>
            </div>
          )}
        </div>

        {/* Anti-bribe / zero unofficial fee safeguard */}
        <div className="flex items-start gap-2.5 rounded-[12px] bg-[#E5F5EE] border border-[#BCE3D2] px-3 py-2.5 text-xs sm:text-sm text-[#0D5B3E]">
          <ShieldAlert
            className="h-4 w-4 text-[#0F7A52] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <span className="font-bold text-[#0F7A52]">{L.safeguard}: </span>
            <span className="text-[#0E2033]">{trust.bribeWarning[lang]}</span>
          </div>
        </div>

        {/* Actions row */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-sm">
            <a
              href={`tel:${trust.grievanceHelpline.replace(/[^\d+]/g, '')}`}
              className="print-no-url inline-flex items-center gap-1.5 font-semibold text-[#0E2A47] hover:text-[#1E6B5C] transition-colors"
            >
              <Phone className="h-3.5 w-3.5 text-[#1E6B5C]" aria-hidden="true" />
              <span>
                {L.helpline}:{' '}
                <span className="tabular-nums-civic">{trust.grievanceHelpline}</span>
              </span>
            </a>

            {!compact && (
              <a
                href={trust.grievanceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#43566A] hover:text-[#0E2A47] underline underline-offset-2 decoration-[#CBD5D1] hover:decoration-[#0E2A47]"
              >
                {L.grievancePortal}
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
          </div>

          <a
            href={trust.portalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="civic-touch inline-flex items-center gap-1.5 rounded-[10px] bg-[#0E2A47] px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#163B63] transition-colors"
          >
            <span>{trust.portalLabel || L.openPortal}</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
};

export default TrustCard;
