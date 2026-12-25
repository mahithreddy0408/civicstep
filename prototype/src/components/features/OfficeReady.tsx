import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  MapPin,
  Printer,
  ScanLine,
  ShieldCheck,
  Ticket,
  Wifi,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SERVICES, SERVICES_BY_ID } from '../../data';
import type { DocStatus, Language } from '../../types/civic';
import { Badge, Button, Card, TrustCard } from '../ui';

const COPY: Record<
  Language,
  {
    title: string;
    subtitle: string;
    selectService: string;
    readyTitle: string;
    readySubtitle: string;
    missingTitle: (count: number) => string;
    missingSubtitle: string;
    markReady: string;
    scanNow: string;
    freshnessLabel: string;
    lastVerified: string;
    freshBadge: string;
    staleBadge: string;
    staleWarning: string;
    packetHeading: string;
    printBtn: string;
    downloadTxtBtn: string;
    offlineSaved: string;
    onlineCached: string;
    checklistHeading: string;
    required: string;
    optional: string;
    originalNeeded: string;
    statusHave: string;
    statusNeedsFix: string;
    statusMissing: string;
    officesHeading: string;
    distance: (km: number) => string;
    hours: string;
    counter: string;
    bestTime: string;
    tokenAccepted: string;
    openMaps: string;
    printSheetTitle: string;
    printGeneratedOn: string;
    officialFee: string;
    helpline: string;
  }
> = {
  en: {
    title: 'Office-Ready Packet',
    subtitle:
      'One final check before you travel — verify missing papers, official fees, freshness, and print an offline packet.',
    selectService: 'Choose service',
    readyTitle: 'Ready to visit',
    readySubtitle:
      'Every required document is marked ready. Bring the originals flagged below and pay only the official fee.',
    missingTitle: (count) =>
      `${count} document${count === 1 ? '' : 's'} still missing`,
    missingSubtitle:
      'Resolve these before leaving home to avoid an extra trip to the office.',
    markReady: 'Mark ready',
    scanNow: 'Scan now',
    freshnessLabel: 'Source Verification',
    lastVerified: 'Last Verified',
    freshBadge: 'Recently Verified',
    staleBadge: 'Review Soon',
    staleWarning:
      'This service is flagged for re-verification soon. Confirm fees or form rules on the official portal before travelling.',
    packetHeading: 'Offline-Ready Packet',
    printBtn: 'Print / Save PDF Packet',
    downloadTxtBtn: 'Download Text Checklist',
    offlineSaved: 'Offline mode · Packet saved locally',
    onlineCached: 'Saved locally for offline office visits',
    checklistHeading: 'Document Checklist',
    required: 'Required',
    optional: 'Optional',
    originalNeeded: 'Original needed',
    statusHave: 'Ready',
    statusNeedsFix: 'Needs Fix',
    statusMissing: 'Missing',
    officesHeading: 'Nearest Offices',
    distance: (km) => `${km} km away`,
    hours: 'Hours',
    counter: 'Counter',
    bestTime: 'Best time',
    tokenAccepted: 'Token support',
    openMaps: 'Open in Maps',
    printSheetTitle: 'CivicStep — Office-Ready Checklist Sheet',
    printGeneratedOn: 'Prepared on',
    officialFee: 'Official Fee',
    helpline: 'Grievance Helpline',
  },
  kn: {
    title: 'ಆಫೀಸ್-ರೆಡಿ ಪ್ಯಾಕೆಟ್',
    subtitle:
      'ಕಚೇರಿಗೆ ಹೋಗುವ ಮೊದಲು ಕೊನೆಯ ಪರಿಶೀಲನೆ — ಬಾಕಿ ದಾಖಲೆಗಳು, ಅಧಿಕೃತ ಶುಲ್ಕ ಮತ್ತು ಆಫ್‌ಲೈನ್ ಪ್ರಿಂಟ್ ಚೆಕ್‌ಲಿಸ್ಟ್.',
    selectService: 'ಸೇವೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    readyTitle: 'ಭೇಟಿಗೆ ಸಿದ್ಧ',
    readySubtitle:
      'ಎಲ್ಲಾ ಅಗತ್ಯ ದಾಖಲೆಗಳು ಸಿದ್ಧವಾಗಿವೆ. ಮೂಲ ದಾಖಲೆಗಳನ್ನು ತನ್ನಿ ಮತ್ತು ಅಧಿಕೃತ ಶುಲ್ಕ ಮಾತ್ರ ಪಾವತಿಸಿ.',
    missingTitle: (count) => `ಇನ್ನೂ ${count} ದಾಖಲೆ${count === 1 ? '' : 'ಗಳು'} ಬಾಕಿ ಇವೆ`,
    missingSubtitle:
      'ಮತ್ತೊಮ್ಮೆ ಕಚೇರಿಗೆ ಹೋಗುವುದನ್ನು ತಪ್ಪಿಸಲು ಹೊರಡುವ ಮೊದಲು ಇವುಗಳನ್ನು ಸಿದ್ಧಪಡಿಸಿ.',
    markReady: 'ಸಿದ್ಧ ಎಂದು ಗುರುತಿಸಿ',
    scanNow: 'ಈಗ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ',
    freshnessLabel: 'ಮೂಲ ಪರಿಶೀಲನೆ',
    lastVerified: 'ಕೊನೆಯ ಪರಿಶೀಲನೆ',
    freshBadge: 'ಇತ್ತೀಚೆಗೆ ಪರಿಶೀಲಿಸಲಾಗಿದೆ',
    staleBadge: 'ಶೀಘ್ರ ಮರುಪರಿಶೀಲನೆ',
    staleWarning:
      'ಈ ಸೇವೆಯ ನಿಯಮಗಳು ಶೀಘ್ರದಲ್ಲಿ ಬದಲಾಗಬಹುದು. ಪ್ರಯಾಣಿಸುವ ಮೊದಲು ಅಧಿಕೃತ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ದೃಢಪಡಿಸಿಕೊಳ್ಳಿ.',
    packetHeading: 'ಆಫ್‌ಲೈನ್-ರೆಡಿ ಪ್ಯಾಕೆಟ್',
    printBtn: 'ಪ್ರಿಂಟ್ / PDF ಉಳಿಸಿ',
    downloadTxtBtn: 'ಟೆಕ್ಸ್ಟ್ ಚೆಕ್‌ಲಿಸ್ಟ್ ಡೌನ್‌ಲೋಡ್',
    offlineSaved: 'ಆಫ್‌ಲೈನ್ ಮೋಡ್ · ಪ್ಯಾಕೆಟ್ ಸ್ಥಳೀಯವಾಗಿ ಉಳಿಸಲಾಗಿದೆ',
    onlineCached: 'ಆಫ್‌ಲೈನ್ ಬಳಕೆಗಾಗಿ ಸ್ಥಳೀಯವಾಗಿ ಉಳಿಸಲಾಗಿದೆ',
    checklistHeading: 'ದಾಖಲೆ ಚೆಕ್‌ಲಿಸ್ಟ್',
    required: 'ಅಗತ್ಯ',
    optional: 'ಐಚ್ಛಿಕ',
    originalNeeded: 'ಮೂಲ ಅಗತ್ಯ',
    statusHave: 'ಸಿದ್ಧ',
    statusNeedsFix: 'ಸರಿಪಡಿಸಬೇಕು',
    statusMissing: 'ಬಾಕಿ',
    officesHeading: 'ಹತ್ತಿರದ ಕಚೇರಿಗಳು',
    distance: (km) => `${km} ಕಿ.ಮೀ ದೂರ`,
    hours: 'ಸಮಯ',
    counter: 'ಕೌಂಟರ್',
    bestTime: 'ಉತ್ತಮ ಸಮಯ',
    tokenAccepted: 'ಟೋಕನ್ ಸೌಲಭ್ಯ',
    openMaps: 'ಮ್ಯಾಪ್‌ನಲ್ಲಿ ತೆರೆಯಿರಿ',
    printSheetTitle: 'CivicStep — ಆಫೀಸ್-ರೆಡಿ ಚೆಕ್‌ಲಿಸ್ಟ್ ಹಾಳೆ',
    printGeneratedOn: 'ಸಿದ್ಧಪಡಿಸಿದ ದಿನಾಂಕ',
    officialFee: 'ಅಧಿಕೃತ ಶುಲ್ಕ',
    helpline: 'ದೂರು ಸಹಾಯವಾಣಿ',
  },
  hi: {
    title: 'ऑफ़िस-रेडी पैकेट',
    subtitle:
      'घर से निकलने से पहले अंतिम जांच — छूटे हुए दस्तावेज़, आधिकारिक शुल्क और ऑफ़लाइन प्रिंट पैकेट।',
    selectService: 'सेवा चुनें',
    readyTitle: 'जाने के लिए तैयार',
    readySubtitle:
      'सभी ज़रूरी दस्तावेज़ तैयार हैं। नीचे लिखे मूल दस्तावेज़ साथ रखें और केवल आधिकारिक शुल्क दें।',
    missingTitle: (count) => `${count} दस्तावेज़ अभी भी बाकी हैं`,
    missingSubtitle:
      'दोबारा चक्कर लगाने से बचने के लिए घर से निकलने से पहले इन्हें पूरा करें।',
    markReady: 'तैयार चिह्नित करें',
    scanNow: 'अभी स्कैन करें',
    freshnessLabel: 'स्रोत सत्यापन',
    lastVerified: 'अंतिम सत्यापन',
    freshBadge: 'हाल ही में सत्यापित',
    staleBadge: 'पुनः जांच आवश्यक',
    staleWarning:
      'इस सेवा के नियम या शुल्क जल्द बदल सकते हैं। यात्रा से पहले आधिकारिक पोर्टल पर पुष्टि करें।',
    packetHeading: 'ऑफ़लाइन-रेडी पैकेट',
    printBtn: 'प्रिंट / PDF पैकेट सहेजें',
    downloadTxtBtn: 'टेक्स्ट चेकलिस्ट डाउनलोड करें',
    offlineSaved: 'ऑफ़लाइन मोड · पैकेट डिवाइस पर सहेजा गया',
    onlineCached: 'ऑफ़लाइन उपयोग हेतु डिवाइस पर सहेजा गया',
    checklistHeading: 'दस्तावेज़ चेकलिस्ट',
    required: 'अनिवार्य',
    optional: 'वैकल्पिक',
    originalNeeded: 'मूल दस्तावेज़ ज़रूरी',
    statusHave: 'तैयार',
    statusNeedsFix: 'सुधार ज़रूरी',
    statusMissing: 'बाकी',
    officesHeading: 'नज़दीकी कार्यालय',
    distance: (km) => `${km} कि.मी दूर`,
    hours: 'समय',
    counter: 'काउंटर',
    bestTime: 'सर्वोत्तम समय',
    tokenAccepted: 'टोकन सुविधा',
    openMaps: 'मैप्स में खोलें',
    printSheetTitle: 'CivicStep — ऑफ़िस-रेडी चेकलिस्ट शीट',
    printGeneratedOn: 'तैयार करने की तिथि',
    officialFee: 'आधिकारिक शुल्क',
    helpline: 'शिकायत हेल्पलाइन',
  },
};

export const OfficeReady: React.FC = () => {
  const {
    lang,
    plainWords,
    activeServiceId,
    openService,
    navigate,
    getDocStatus,
    setDocStatus,
    isOnline,
    showToast,
  } = useApp();

  const L = COPY[lang] ?? COPY.en;
  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    SERVICES_BY_ID[activeServiceId] ? activeServiceId : SERVICES[0].id
  );

  useEffect(() => {
    if (SERVICES_BY_ID[activeServiceId]) {
      setSelectedServiceId(activeServiceId);
    }
  }, [activeServiceId]);

  const service = SERVICES_BY_ID[selectedServiceId] ?? SERVICES[0];

  const { requiredDocs, missingDocs, allReady } = useMemo(() => {
    const req = service.documents.filter((d) => d.required);
    const miss = req.filter((d) => getDocStatus(service.id, d.id) !== 'have');
    return {
      requiredDocs: req,
      missingDocs: miss,
      allReady: req.length > 0 && miss.length === 0,
    };
  }, [service, getDocStatus]);

  const handleDownloadTxt = () => {
    const lines: string[] = [
      'CivicStep — Office-Ready Checklist',
      '==================================',
      `Service: ${service.name[lang]}`,
      `Status: ${allReady ? L.readyTitle : L.missingTitle(missingDocs.length)}`,
      `Official Source: ${service.trust.sourceName[lang]} (${service.trust.portalUrl})`,
      `Last Verified: ${service.trust.lastUpdated} (${service.trust.freshness})`,
      `Official Fee: ${service.trust.officialFee[lang]}`,
      `Processing Time: ${service.trust.processingTime[lang]}`,
      `Anti-bribe Safeguard: ${service.trust.bribeWarning[lang]}`,
      `Grievance Helpline: ${service.trust.grievanceHelpline}`,
      '',
      'DOCUMENTS:',
      ...service.documents.map((doc) => {
        const st = getDocStatus(service.id, doc.id);
        const mark = st === 'have' ? '[READY]' : st === 'needs_fix' ? '[NEEDS FIX]' : '[MISSING]';
        const orig = doc.originalNeeded ? ' (Bring original)' : '';
        return `${mark} ${doc.name[lang]}${doc.required ? ' *Required' : ' (Optional)'}${orig} — ${doc.spec.format}, max ${doc.spec.maxSizeLabel}`;
      }),
      '',
      'NEAREST OFFICES:',
      ...service.offices.map(
        (office) =>
          `- ${office.name[lang]} (${office.distanceKm} km) | ${office.hours[lang]} | ${office.counter[lang]} | Best time: ${office.bestTime[lang]}`
      ),
      '',
      `Prepared on: ${new Date().toLocaleString()}`,
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `civicstep-${service.slug}-checklist.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    showToast(
      lang === 'kn'
        ? 'ಚೆಕ್‌ಲಿಸ್ಟ್ ಡೌನ್‌ಲೋಡ್ ಆಗಿದೆ'
        : lang === 'hi'
          ? 'चेकलिस्ट डाउनलोड हो गई'
          : 'Downloaded offline text checklist',
      'success'
    );
  };

  const statusPill = (status: DocStatus) => {
    if (status === 'have') {
      return (
        <Badge
          variant="emerald"
          size="sm"
          icon={<CheckCircle2 className="h-3 w-3" aria-hidden="true" />}
        >
          {L.statusHave}
        </Badge>
      );
    }
    if (status === 'needs_fix') {
      return (
        <Badge
          variant="amber"
          size="sm"
          icon={<AlertTriangle className="h-3 w-3" aria-hidden="true" />}
        >
          {L.statusNeedsFix}
        </Badge>
      );
    }
    return (
      <Badge
        variant="crimson"
        size="sm"
        icon={<XCircle className="h-3 w-3" aria-hidden="true" />}
      >
        {L.statusMissing}
      </Badge>
    );
  };

  const isFresh = service.trust.freshness === 'fresh';

  return (
    <div className="space-y-6 print-full-width">
      {/* Clean print-only summary header for single-page Office-Ready sheet */}
      <div className="hidden print:block border-b-2 border-[#0E2A47] pb-3 mb-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[#0E2A47]">{L.printSheetTitle}</h1>
            <p className="text-base font-semibold text-[#0E2033] mt-0.5">
              {service.name[lang]}
            </p>
          </div>
          <div className="text-right text-xs text-[#43566A]">
            <div>
              {L.printGeneratedOn}: {new Date().toLocaleDateString()}
            </div>
            <div>
              {L.lastVerified}: {service.trust.lastUpdated}
            </div>
          </div>
        </div>
        <div className="mt-2 flex flex-wrap gap-4 text-xs text-[#0E2033]">
          <span>
            <strong>{L.officialFee}:</strong> {service.trust.officialFee[lang]}
          </span>
          <span>
            <strong>{L.helpline}:</strong> {service.trust.grievanceHelpline}
          </span>
          <span>
            <strong>Status:</strong>{' '}
            {allReady ? L.readyTitle : L.missingTitle(missingDocs.length)}
          </span>
        </div>
      </div>

      {/* Screen Header */}
      <div className="no-print flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0E2A47]">
            {L.title}
          </h1>
          <p className="text-sm sm:text-base text-[#43566A] max-w-2xl">
            {L.subtitle}
          </p>
        </div>

        <Badge
          variant={isOnline ? 'teal' : 'offline'}
          size="md"
          icon={
            isOnline ? (
              <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
            )
          }
        >
          {isOnline ? L.onlineCached : L.offlineSaved}
        </Badge>
      </div>

      {/* Service selector */}
      <Card padding="sm" className="no-print space-y-2.5">
        <div className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
          {L.selectService}
        </div>
        <div className="flex flex-wrap gap-2">
          {SERVICES.map((svc) => {
            const active = svc.id === service.id;
            return (
              <button
                key={svc.id}
                type="button"
                onClick={() => {
                  setSelectedServiceId(svc.id);
                  openService(svc.id);
                }}
                className={[
                  'civic-touch rounded-full border px-3 py-1.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer',
                  active
                    ? 'bg-[#0E2A47] text-white border-[#0E2A47] shadow-sm'
                    : 'bg-[#F6F8F7] text-[#43566A] border-[#D7E2DE] hover:bg-[#EEF4F2] hover:text-[#0E2033]',
                ].join(' ')}
              >
                {svc.shortName[lang]}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Signature Status Banner */}
      {allReady ? (
        <Card
          tint="emerald"
          padding="lg"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-2 border-[#0F7A52]/40"
        >
          <div className="flex items-start gap-4">
            <div className="h-12 w-12 rounded-full bg-[#0F7A52] text-white flex items-center justify-center shrink-0 shadow-sm">
              <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-bold text-[#0F7A52]">
                {L.readyTitle}
              </h2>
              <p className="text-sm sm:text-base text-[#0E2033]">
                {L.readySubtitle}
              </p>
            </div>
          </div>
          <Badge variant="emerald" size="md">
            {requiredDocs.length}/{requiredDocs.length}
          </Badge>
        </Card>
      ) : (
        <Card tint="amber" padding="lg" className="space-y-4 border-2 border-[#B45309]/35">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3.5">
              <div className="h-11 w-11 rounded-full bg-[#B45309] text-white flex items-center justify-center shrink-0">
                <AlertTriangle className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#92400E]">
                  {L.missingTitle(missingDocs.length)}
                </h2>
                <p className="text-sm text-[#78350F]">{L.missingSubtitle}</p>
              </div>
            </div>
          </div>

          <div className="space-y-2 no-print">
            {missingDocs.map((doc) => (
              <div
                key={doc.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] bg-white border border-[#F2D199] px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-sm text-[#0E2033]">
                    {plainWords ? doc.plainName[lang] : doc.name[lang]}
                  </div>
                  <div className="text-xs text-[#64748B]">
                    {doc.spec.format} · ≤ {doc.spec.maxSizeLabel}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="soft-emerald"
                    size="sm"
                    onClick={() => {
                      setDocStatus(service.id, doc.id, 'have');
                      showToast(
                        lang === 'kn'
                          ? 'ಸಿದ್ಧ ಎಂದು ಗುರುತಿಸಲಾಗಿದೆ'
                          : lang === 'hi'
                            ? 'तैयार चिह्नित किया गया'
                            : `Marked "${doc.name.en}" ready`,
                        'success'
                      );
                    }}
                  >
                    {L.markReady}
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={<ScanLine className="h-3.5 w-3.5" aria-hidden="true" />}
                    onClick={() => {
                      openService(service.id);
                      navigate('scan');
                    }}
                  >
                    {L.scanNow}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Verification Freshness Stamp + Offline Packet Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card
          tint={isFresh ? 'none' : 'amber'}
          padding="md"
          className="lg:col-span-7 flex flex-col justify-between gap-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {isFresh ? (
                <ShieldCheck className="h-5 w-5 text-[#0F7A52]" aria-hidden="true" />
              ) : (
                <AlertTriangle className="h-5 w-5 text-[#B45309]" aria-hidden="true" />
              )}
              <span className="font-display font-bold text-sm text-[#0E2A47]">
                {L.freshnessLabel}
              </span>
            </div>
            <Badge variant={isFresh ? 'emerald' : 'amber'} size="sm">
              {isFresh ? L.freshBadge : L.staleBadge}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#0E2033]">
            <span className="inline-flex items-center gap-1.5 font-semibold tabular-nums-civic">
              <Clock className="h-4 w-4 text-[#1E6B5C]" aria-hidden="true" />
              {L.lastVerified}: {service.trust.lastUpdated}
            </span>
            <span className="inline-flex items-center rounded-full bg-[#EEF4F2] border border-[#D7E2DE] px-2.5 py-0.5 text-xs font-semibold text-[#0E2A47]">
              {service.trust.sourceName[lang]}
            </span>
          </div>

          {!isFresh && (
            <p className="text-xs sm:text-sm font-medium text-[#92400E] leading-snug">
              {L.staleWarning}
            </p>
          )}
        </Card>

        <Card padding="md" className="no-print lg:col-span-5 flex flex-col justify-between gap-3">
          <div className="font-display font-bold text-sm text-[#0E2A47]">
            {L.packetHeading}
          </div>
          <div className="flex flex-col sm:flex-row lg:flex-col gap-2">
            <Button
              variant="primary"
              fullWidth
              leftIcon={<Printer className="h-4 w-4" aria-hidden="true" />}
              onClick={() => window.print()}
            >
              {L.printBtn}
            </Button>
            <Button
              variant="secondary"
              fullWidth
              leftIcon={<Download className="h-4 w-4" aria-hidden="true" />}
              onClick={handleDownloadTxt}
            >
              {L.downloadTxtBtn}
            </Button>
          </div>
        </Card>
      </div>

      {/* Document Checklist (visible on screen AND print) */}
      <Card padding="none" className="overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E2E8E5] bg-[#EEF4F2]/70 flex items-center justify-between">
          <h2 className="font-display font-bold text-base text-[#0E2A47]">
            {L.checklistHeading} — {service.shortName[lang]}
          </h2>
          <span className="text-xs font-semibold text-[#43566A] tabular-nums-civic">
            {requiredDocs.length - missingDocs.length}/{requiredDocs.length} {L.statusHave}
          </span>
        </div>
        <div className="divide-y divide-[#E2E8E5]">
          {service.documents.map((doc) => {
            const st = getDocStatus(service.id, doc.id);
            return (
              <div
                key={doc.id}
                className="px-4 py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-[#0E2033]">
                      {plainWords ? doc.plainName[lang] : doc.name[lang]}
                    </span>
                    <span className="text-[11px] font-medium text-[#64748B]">
                      {doc.required ? L.required : L.optional}
                    </span>
                    {doc.originalNeeded && (
                      <Badge variant="neutral" size="sm">
                        {L.originalNeeded}
                      </Badge>
                    )}
                  </div>
                  <div className="text-xs text-[#64748B] mt-0.5">
                    {doc.spec.format} · ≤ {doc.spec.maxSizeLabel} · {doc.feeHint[lang]}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {statusPill(st)}
                  <button
                    type="button"
                    onClick={() =>
                      setDocStatus(service.id, doc.id, st === 'have' ? 'missing' : 'have')
                    }
                    className="no-print text-xs font-semibold text-[#1E6B5C] hover:underline cursor-pointer"
                  >
                    {st === 'have' ? L.statusMissing : L.markReady}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Full Trust Card */}
      <TrustCard trust={service.trust} lang={lang} />

      {/* Nearest Offices */}
      <section className="space-y-3">
        <h2 className="font-display text-lg sm:text-xl font-bold text-[#0E2A47] flex items-center gap-2">
          <MapPin className="h-5 w-5 text-[#1E6B5C]" aria-hidden="true" />
          {L.officesHeading}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {service.offices.map((office) => (
            <Card key={office.id} padding="md" className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display font-bold text-base text-[#0E2A47]">
                    {office.name[lang]}
                  </h3>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {office.area} ·{' '}
                    <span className="font-semibold text-[#1E6B5C] tabular-nums-civic">
                      {L.distance(office.distanceKm)}
                    </span>
                  </p>
                </div>
                {office.acceptsToken && (
                  <Badge
                    variant="teal"
                    size="sm"
                    icon={<Ticket className="h-3 w-3" aria-hidden="true" />}
                  >
                    {L.tokenAccepted}
                  </Badge>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm text-[#43566A]">
                <div className="rounded-[10px] bg-[#F6F8F7] border border-[#E2E8E5] px-3 py-2">
                  <div className="text-[11px] font-semibold uppercase text-[#64748B]">
                    {L.hours}
                  </div>
                  <div className="font-medium text-[#0E2033]">{office.hours[lang]}</div>
                </div>
                <div className="rounded-[10px] bg-[#F6F8F7] border border-[#E2E8E5] px-3 py-2">
                  <div className="text-[11px] font-semibold uppercase text-[#64748B]">
                    {L.counter}
                  </div>
                  <div className="font-medium text-[#0E2033]">{office.counter[lang]}</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-xs text-[#43566A]">
                  <strong className="text-[#0E2A47]">{L.bestTime}:</strong>{' '}
                  {office.bestTime[lang]}
                </span>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(office.mapsQuery)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="print-no-url inline-flex items-center gap-1.5 rounded-[10px] border border-[#CBD5D1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0E2A47] hover:bg-[#EEF4F2] transition-colors"
                >
                  <MapPin className="h-3.5 w-3.5 text-[#1E6B5C]" aria-hidden="true" />
                  <span>{L.openMaps}</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
};

export default OfficeReady;
