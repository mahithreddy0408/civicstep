import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileWarning,
  Info,
  Lock,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Upload,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SERVICES, SERVICES_BY_ID } from '../../data';
import type { DocScanResult, DocStatus, DocumentRequirement, Language } from '../../types/civic';
import { AudioButton, Badge, Button, Card } from '../ui';

const COPY: Record<
  Language,
  {
    title: string;
    subtitle: string;
    selectService: string;
    privacyTitle: string;
    privacyBody: string;
    privacyBullets: string[];
    privacyCheck: string;
    privacyEnableBtn: string;
    privacyVaultLink: string;
    checklistTitle: string;
    requiredLabel: string;
    optionalLabel: string;
    statusValid: string;
    statusNeedsFix: string;
    statusMissing: string;
    dropTitle: string;
    dropSubtitle: string;
    chooseFile: string;
    useCamera: string;
    tryValidSample: string;
    tryBadSample: string;
    scanningLabel: string;
    specHeading: string;
    formatLabel: string;
    maxSizeLabel: string;
    dimensionsLabel: string;
    tipLabel: string;
    whereToGetLabel: string;
    originalNeeded: string;
    copyOnly: string;
    resultHeading: string;
    fileLabel: string;
    sizeLabel: string;
    dimsLabel: string;
    expiryLabel: string;
    markReadyManual: string;
    readyBannerTitle: string;
    readyBannerBody: string;
    readyBannerCta: string;
    sampleTag: string;
    allRequiredReady: string;
    remainingDocs: string;
    checkedLocalBadge: string;
  }
> = {
  en: {
    title: 'DocScan AI — Local Document Check',
    subtitle:
      'Verify format, file size, and readability before you upload or visit an office. Everything runs on your device.',
    selectService: 'Choose service',
    privacyTitle: 'On-Device Privacy Shield',
    privacyBody:
      'Your documents are validated locally inside your browser. Files are never uploaded to any external server or stored online in this demo.',
    privacyBullets: [
      'Real file type, size, and image dimension checks run 100% client-side.',
      'No cloud uploads, no tracking, and zero third-party access.',
      'You can revoke consent or clear local data anytime in the Privacy Vault.',
    ],
    privacyCheck: 'I understand my files stay on this device and are not uploaded anywhere.',
    privacyEnableBtn: 'I understand — enable local document check',
    privacyVaultLink: 'Open Privacy Vault',
    checklistTitle: 'Required Documents',
    requiredLabel: 'Required',
    optionalLabel: 'Optional',
    statusValid: 'Valid',
    statusNeedsFix: 'Needs Fix',
    statusMissing: 'Missing',
    dropTitle: 'Drop your document photo or PDF here',
    dropSubtitle: 'Checks format, file size, and photo dimensions immediately on-device.',
    chooseFile: 'Choose File',
    useCamera: 'Take Photo',
    tryValidSample: 'Try Valid Sample',
    tryBadSample: 'Try Oversized / Wrong Format Sample',
    scanningLabel: 'Checking file locally…',
    specHeading: 'Official Document Requirements',
    formatLabel: 'Accepted Format',
    maxSizeLabel: 'Max File Size',
    dimensionsLabel: 'Dimensions',
    tipLabel: 'Practical Photo Tip',
    whereToGetLabel: 'Where to get it',
    originalNeeded: 'Carry original',
    copyOnly: 'Copy / digital OK',
    resultHeading: 'Latest Check Result',
    fileLabel: 'File',
    sizeLabel: 'Size',
    dimsLabel: 'Dimensions',
    expiryLabel: 'Suggested Expiry',
    markReadyManual: 'Mark as ready manually',
    readyBannerTitle: 'All required documents look ready!',
    readyBannerBody: 'Jump to Office-Ready to view your printable checklist, official fees, and nearest centre.',
    readyBannerCta: 'Check Office-Ready Status',
    sampleTag: 'Demo sample',
    allRequiredReady: 'ready',
    remainingDocs: 'still needed',
    checkedLocalBadge: 'Local check active',
  },
  kn: {
    title: 'ಡಾಕ್‌ಸ್ಕ್ಯಾನ್ AI — ಸ್ಥಳೀಯ ದಾಖಲೆ ಪರಿಶೀಲನೆ',
    subtitle:
      'ಅಪ್‌ಲೋಡ್ ಮಾಡುವ ಅಥವಾ ಕಚೇರಿಗೆ ಹೋಗುವ ಮೊದಲು ಫಾರ್ಮ್ಯಾಟ್, ಗಾತ್ರ ಮತ್ತು ಸ್ಪಷ್ಟತೆಯನ್ನು ನಿಮ್ಮ ಸಾಧನದಲ್ಲೇ ಪರಿಶೀಲಿಸಿ.',
    selectService: 'ಸೇವೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    privacyTitle: 'ಸಾಧನದಲ್ಲೇ ಗೌಪ್ಯತಾ ರಕ್ಷಣೆ',
    privacyBody:
      'ನಿಮ್ಮ ದಾಖಲೆಗಳನ್ನು ನಿಮ್ಮ ಬ್ರೌಸರ್‌ನಲ್ಲೇ ಪರಿಶೀಲಿಸಲಾಗುತ್ತದೆ. ಈ ಡೆಮೊದಲ್ಲಿ ಯಾವುದೇ ಫೈಲ್ ಹೊರಗಿನ ಸರ್ವರ್‌ಗೆ ಅಪ್‌ಲೋಡ್ ಆಗುವುದಿಲ್ಲ.',
    privacyBullets: [
      'ಫೈಲ್ ಪ್ರಕಾರ, ಗಾತ್ರ ಮತ್ತು ಚಿತ್ರದ ಅಳತೆಗಳು 100% ನಿಮ್ಮ ಸಾಧನದಲ್ಲೇ ನಡೆಯುತ್ತವೆ.',
      'ಕ್ಲೌಡ್ ಅಪ್‌ಲೋಡ್ ಇಲ್ಲ, ಟ್ರ್ಯಾಕಿಂಗ್ ಇಲ್ಲ, ಮೂರನೇ ವ್ಯಕ್ತಿ ಪ್ರವೇಶವಿಲ್ಲ.',
      'ಗೌಪ್ಯತಾ ವಾಲ್ಟ್‌ನಲ್ಲಿ ಯಾವಾಗ ಬೇಕಾದರೂ ಡೇಟಾ ಅಳಿಸಬಹುದು.',
    ],
    privacyCheck: 'ನನ್ನ ಫೈಲ್‌ಗಳು ಈ ಸಾಧನದಲ್ಲೇ ಇರುತ್ತವೆ ಮತ್ತು ಎಲ್ಲಿಗೂ ಅಪ್‌ಲೋಡ್ ಆಗುವುದಿಲ್ಲ ಎಂದು ನನಗೆ ತಿಳಿದಿದೆ.',
    privacyEnableBtn: 'ಅರ್ಥವಾಯಿತು — ಸ್ಥಳೀಯ ಪರಿಶೀಲನೆ ಸಕ್ರಿಯಗೊಳಿಸಿ',
    privacyVaultLink: 'ಗೌಪ್ಯತಾ ವಾಲ್ಟ್ ತೆರೆಯಿರಿ',
    checklistTitle: 'ಅಗತ್ಯ ದಾಖಲೆಗಳು',
    requiredLabel: 'ಅಗತ್ಯ',
    optionalLabel: 'ಐಚ್ಛಿಕ',
    statusValid: 'ಸರಿಯಾಗಿದೆ',
    statusNeedsFix: 'ಸರಿಪಡಿಸಬೇಕು',
    statusMissing: 'ಬಾಕಿ ಇದೆ',
    dropTitle: 'ದಾಖಲೆಯ ಫೋಟೋ ಅಥವಾ PDF ಇಲ್ಲಿ ಡ್ರಾಪ್ ಮಾಡಿ',
    dropSubtitle: 'ಫಾರ್ಮ್ಯಾಟ್, ಫೈಲ್ ಗಾತ್ರ ಮತ್ತು ಚಿತ್ರದ ಅಳತೆಯನ್ನು ತಕ್ಷಣ ಪರಿಶೀಲಿಸುತ್ತದೆ.',
    chooseFile: 'ಫೈಲ್ ಆಯ್ಕೆಮಾಡಿ',
    useCamera: 'ಫೋಟೋ ತೆಗೆಯಿರಿ',
    tryValidSample: 'ಸರಿಯಾದ ಮಾದರಿ ಪ್ರಯತ್ನಿಸಿ',
    tryBadSample: 'ದೊಡ್ಡ / ತಪ್ಪು ಮಾದರಿ ಪ್ರಯತ್ನಿಸಿ',
    scanningLabel: 'ಫೈಲ್ ಸ್ಥಳೀಯವಾಗಿ ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ…',
    specHeading: 'ಅಧಿಕೃತ ದಾಖಲೆ ನಿಯಮಗಳು',
    formatLabel: 'ಅಂಗೀಕೃತ ಫಾರ್ಮ್ಯಾಟ್',
    maxSizeLabel: 'ಗರಿಷ್ಠ ಗಾತ್ರ',
    dimensionsLabel: 'ಅಳತೆ',
    tipLabel: 'ಉಪಯುಕ್ತ ಫೋಟೋ ಸಲಹೆ',
    whereToGetLabel: 'ಎಲ್ಲಿ ಪಡೆಯುವುದು',
    originalNeeded: 'ಮೂಲ ದಾಖಲೆ ತನ್ನಿ',
    copyOnly: 'ನಕಲು / ಡಿಜಿಟಲ್ ಸಾಕು',
    resultHeading: 'ಇತ್ತೀಚಿನ ಪರಿಶೀಲನಾ ಫಲಿತಾಂಶ',
    fileLabel: 'ಫೈಲ್',
    sizeLabel: 'ಗಾತ್ರ',
    dimsLabel: 'ಅಳತೆ',
    expiryLabel: 'ಅವಧಿ',
    markReadyManual: 'ಸ್ವಯಂ ಆಗಿ ಸಿದ್ಧ ಎಂದು ಗುರುತಿಸಿ',
    readyBannerTitle: 'ಎಲ್ಲಾ ಅಗತ್ಯ ದಾಖಲೆಗಳು ಸಿದ್ಧವಾಗಿವೆ!',
    readyBannerBody: 'ಪ್ರಿಂಟ್ ಮಾಡಬಹುದಾದ ಚೆಕ್‌ಲಿಸ್ಟ್, ಅಧಿಕೃತ ಶುಲ್ಕ ಮತ್ತು ಹತ್ತಿರದ ಕೇಂದ್ರಕ್ಕಾಗಿ ಆಫೀಸ್-ರೆಡಿ ನೋಡಿ.',
    readyBannerCta: 'ಆಫೀಸ್-ರೆಡಿ ಸ್ಥಿತಿ ನೋಡಿ',
    sampleTag: 'ಡೆಮೊ ಮಾದರಿ',
    allRequiredReady: 'ಸಿದ್ಧ',
    remainingDocs: 'ಬಾಕಿ',
    checkedLocalBadge: 'ಸ್ಥಳೀಯ ಪರಿಶೀಲನೆ ಸಕ್ರಿಯ',
  },
  hi: {
    title: 'डॉकस्कैन AI — लोकल दस्तावेज़ जांच',
    subtitle:
      'अपलोड करने या दफ़्तर जाने से पहले फ़ॉर्मेट, फ़ाइल साइज़ और स्पष्टता अपने डिवाइस पर ही जांचें।',
    selectService: 'सेवा चुनें',
    privacyTitle: 'ऑन-डिवाइस प्राइवेसी शील्ड',
    privacyBody:
      'आपके दस्तावेज़ आपके ब्राउज़र के भीतर ही स्थानीय रूप से जांचे जाते हैं। इस डेमो में कोई फ़ाइल किसी बाहरी सर्वर पर अपलोड नहीं होती।',
    privacyBullets: [
      'फ़ाइल प्रकार, आकार और इमेज आयाम की जांच 100% आपके डिवाइस पर होती है।',
      'कोई क्लाउड अपलोड नहीं, कोई ट्रैकिंग नहीं और किसी तीसरे पक्ष की पहुंच नहीं।',
      'प्राइवेसी वॉल्ट से आप कभी भी सहमति वापस ले सकते हैं या डेटा मिटा सकते हैं।',
    ],
    privacyCheck: 'मैं समझता/समझती हूँ कि मेरी फ़ाइलें इसी डिवाइस पर रहेंगी और कहीं अपलोड नहीं होंगी।',
    privacyEnableBtn: 'मैं समझ गया — लोकल जांच चालू करें',
    privacyVaultLink: 'प्राइवेसी वॉल्ट खोलें',
    checklistTitle: 'आवश्यक दस्तावेज़',
    requiredLabel: 'अनिवार्य',
    optionalLabel: 'वैकल्पिक',
    statusValid: 'मान्य',
    statusNeedsFix: 'सुधार ज़रूरी',
    statusMissing: 'गायब',
    dropTitle: 'दस्तावेज़ की फ़ोटो या PDF यहाँ छोड़ें',
    dropSubtitle: 'फ़ॉर्मेट, फ़ाइल साइज़ और इमेज आयाम तुरंत जांचता है।',
    chooseFile: 'फ़ाइल चुनें',
    useCamera: 'फ़ोटो लें',
    tryValidSample: 'मान्य सैंपल आज़माएँ',
    tryBadSample: 'ओवरसाइज़्ड / गलत फ़ॉर्मेट सैंपल आज़माएँ',
    scanningLabel: 'लोकल जांच जारी है…',
    specHeading: 'आधिकारिक दस्तावेज़ आवश्यकताएँ',
    formatLabel: 'स्वीकृत फ़ॉर्मेट',
    maxSizeLabel: 'अधिकतम साइज़',
    dimensionsLabel: 'आयाम',
    tipLabel: 'व्यावहारिक फ़ोटो टिप',
    whereToGetLabel: 'कहाँ से प्राप्त करें',
    originalNeeded: 'मूल दस्तावेज़ साथ लाएँ',
    copyOnly: 'कॉपी / डिजिटल मान्य',
    resultHeading: 'नवीनतम जांच परिणाम',
    fileLabel: 'फ़ाइल',
    sizeLabel: 'साइज़',
    dimsLabel: 'आयाम',
    expiryLabel: 'सुझाई गई वैधता',
    markReadyManual: 'हाथ से तैयार चिह्नित करें',
    readyBannerTitle: 'सभी ज़रूरी दस्तावेज़ तैयार लग रहे हैं!',
    readyBannerBody: 'प्रिंटेबल चेकलिस्ट, आधिकारिक शुल्क और नज़दीकी केंद्र देखने के लिए ऑफ़िस-रेडी पर जाएँ।',
    readyBannerCta: 'ऑफ़िस-रेडी स्थिति देखें',
    sampleTag: 'डेमो सैंपल',
    allRequiredReady: 'तैयार',
    remainingDocs: 'बाकी',
    checkedLocalBadge: 'लोकल जांच सक्रिय',
  },
};

function readImageDimensions(file: File): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    if (!file.type.startsWith('image/')) {
      resolve(null);
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const dims = { width: img.naturalWidth, height: img.naturalHeight };
      URL.revokeObjectURL(url);
      resolve(dims);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

function formatMimeShort(mime: string): string {
  if (mime === 'application/pdf') return 'PDF';
  if (mime === 'image/jpeg') return 'JPEG';
  if (mime === 'image/png') return 'PNG';
  if (mime === 'image/webp') return 'WEBP';
  return mime || 'unknown';
}

export const DocScanAI: React.FC = () => {
  const {
    lang,
    plainWords,
    activeServiceId,
    openService,
    navigate,
    getDocStatus,
    setDocStatus,
    scanResults,
    recordScanResult,
    docConsentGiven,
    setDocConsentGiven,
    setPrivacyModalOpen,
    showToast,
  } = useApp();

  const L = COPY[lang] ?? COPY.en;
  const reducedMotion = useReducedMotion();

  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    SERVICES_BY_ID[activeServiceId] ? activeServiceId : SERVICES[0].id
  );
  const service = SERVICES_BY_ID[selectedServiceId] ?? SERVICES[0];

  const [selectedDocId, setSelectedDocId] = useState<string>(
    service.documents[0]?.id ?? ''
  );
  const [consentChecked, setConsentChecked] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (SERVICES_BY_ID[activeServiceId]) {
      setSelectedServiceId(activeServiceId);
    }
  }, [activeServiceId]);

  useEffect(() => {
    const exists = service.documents.some((d) => d.id === selectedDocId);
    if (!exists) {
      setSelectedDocId(service.documents[0]?.id ?? '');
    }
  }, [service, selectedDocId]);

  const activeDoc: DocumentRequirement | undefined = useMemo(
    () => service.documents.find((d) => d.id === selectedDocId) ?? service.documents[0],
    [service, selectedDocId]
  );

  const requiredDocs = useMemo(
    () => service.documents.filter((d) => d.required),
    [service]
  );

  const readiness = useMemo(() => {
    const readyCount = requiredDocs.filter(
      (d) => getDocStatus(service.id, d.id) === 'have'
    ).length;
    return {
      readyCount,
      total: requiredDocs.length,
      missing: Math.max(0, requiredDocs.length - readyCount),
      allReady: requiredDocs.length > 0 && readyCount === requiredDocs.length,
    };
  }, [requiredDocs, getDocStatus, service.id]);

  const activeScanResult: DocScanResult | undefined = activeDoc
    ? scanResults[`${service.id}:${activeDoc.id}`]
    : undefined;

  const handleSelectService = (svcId: string) => {
    setSelectedServiceId(svcId);
    openService(svcId);
  };

  const runValidation = async (file: File) => {
    if (!activeDoc) return;
    setIsScanning(true);

    const dims = await readImageDimensions(file);
    await new Promise((r) => setTimeout(r, reducedMotion ? 120 : 850));

    const sizeKB = Math.max(1, Math.round(file.size / 1024));
    const accepted = activeDoc.spec.acceptedTypes;
    const typeOk = accepted.includes(file.type);
    const sizeOk = sizeKB <= activeDoc.spec.maxSizeKB;
    const lowRes = dims ? dims.width < 300 || dims.height < 300 : false;

    const issuesEn: string[] = [];
    const issuesKn: string[] = [];
    const issuesHi: string[] = [];

    if (!typeOk) {
      issuesEn.push(
        `File type ${formatMimeShort(file.type)} is not accepted (need ${activeDoc.spec.format}).`
      );
      issuesKn.push(
        `ಫೈಲ್ ಪ್ರಕಾರ ${formatMimeShort(file.type)} ಅಂಗೀಕೃತವಾಗಿಲ್ಲ (${activeDoc.spec.format} ಅಗತ್ಯ).`
      );
      issuesHi.push(
        `फ़ाइल प्रकार ${formatMimeShort(file.type)} मान्य नहीं है (${activeDoc.spec.format} चाहिए)।`
      );
    }

    if (!sizeOk) {
      issuesEn.push(
        `File size ${sizeKB} KB exceeds limit of ${activeDoc.spec.maxSizeLabel} (${activeDoc.spec.maxSizeKB} KB).`
      );
      issuesKn.push(
        `ಫೈಲ್ ಗಾತ್ರ ${sizeKB} KB ಮಿತಿ ${activeDoc.spec.maxSizeLabel} ಮೀರಿದೆ.`
      );
      issuesHi.push(
        `फ़ाइल आकार ${sizeKB} KB अधिकतम सीमा ${activeDoc.spec.maxSizeLabel} से अधिक है।`
      );
    }

    if (lowRes && dims) {
      issuesEn.push(
        `Image resolution ${dims.width}×${dims.height}px looks too small and may appear blurry.`
      );
      issuesKn.push(
        `ಚಿತ್ರದ ಅಳತೆ ${dims.width}×${dims.height}px ತುಂಬಾ ಚಿಕ್ಕದಾಗಿದೆ; ಮಸುಕಾಗಿ ಕಾಣಬಹುದು.`
      );
      issuesHi.push(
        `इमेज रिज़ॉल्यूशन ${dims.width}×${dims.height}px बहुत छोटा है; यह धुंधली दिख सकती है।`
      );
    }

    const status: DocStatus =
      issuesEn.length === 0 ? 'have' : 'needs_fix';

    const result: DocScanResult = {
      docId: activeDoc.id,
      fileName: file.name,
      status,
      detail:
        status === 'have'
          ? {
              en: `Passed local checks: ${formatMimeShort(file.type)}, ${sizeKB} KB${dims ? `, ${dims.width}×${dims.height}px` : ''}. Clear and within official limit.`,
              kn: `ಸ್ಥಳೀಯ ಪರಿಶೀಲನೆ ಯಶಸ್ವಿ: ${formatMimeShort(file.type)}, ${sizeKB} KB${dims ? `, ${dims.width}×${dims.height}px` : ''}. ಅಧಿಕೃತ ಮಿತಿಯಲ್ಲಿದೆ.`,
              hi: `लोकल जांच पास: ${formatMimeShort(file.type)}, ${sizeKB} KB${dims ? `, ${dims.width}×${dims.height}px` : ''}। आधिकारिक सीमा के भीतर।`,
            }
          : {
              en: issuesEn.join(' '),
              kn: issuesKn.join(' '),
              hi: issuesHi.join(' '),
            },
      expiryDate: status === 'have' ? activeDoc.sampleExpiry : undefined,
      fileSizeKB: sizeKB,
      mimeType: file.type,
      dimensions: dims ? `${dims.width}×${dims.height}px` : undefined,
      checkedAt: Date.now(),
      isSample: false,
    };

    recordScanResult(service.id, activeDoc.id, result);
    setIsScanning(false);

    if (status === 'have') {
      showToast(
        lang === 'kn'
          ? 'ದಾಖಲೆ ಸರಿಯಾಗಿದೆ ಎಂದು ಗುರುತಿಸಲಾಗಿದೆ'
          : lang === 'hi'
            ? 'दस्तावेज़ मान्य के रूप में सहेजा गया'
            : 'Document passed local check & marked ready',
        'success'
      );
    } else {
      showToast(
        lang === 'kn'
          ? 'ಫೈಲ್‌ನಲ್ಲಿ ಸರಿಪಡಿಸಬೇಕಾದ ಅಂಶಗಳಿವೆ'
          : lang === 'hi'
            ? 'फ़ाइल में सुधार की आवश्यकता है'
            : 'Document needs a quick fix before submitting',
        'warning'
      );
    }
  };

  const runSampleScan = async (kind: 'valid' | 'bad') => {
    if (!activeDoc) return;
    setIsScanning(true);
    await new Promise((r) => setTimeout(r, reducedMotion ? 120 : 750));

    if (kind === 'valid') {
      const targetKB = Math.max(48, Math.min(340, Math.round(activeDoc.spec.maxSizeKB * 0.42)));
      const result: DocScanResult = {
        docId: activeDoc.id,
        fileName: `${activeDoc.id}-sample-clear.jpg`,
        status: 'have',
        detail: {
          en: `Passed local checks: JPEG, ${targetKB} KB, 1280×960px. All corners readable and within the ${activeDoc.spec.maxSizeLabel} limit.`,
          kn: `ಸ್ಥಳೀಯ ಪರಿಶೀಲನೆ ಯಶಸ್ವಿ: JPEG, ${targetKB} KB, 1280×960px. ಎಲ್ಲಾ ಮೂಲೆಗಳು ಸ್ಪಷ್ಟವಾಗಿವೆ ಮತ್ತು ${activeDoc.spec.maxSizeLabel} ಮಿತಿಯೊಳಗಿವೆ.`,
          hi: `लोकल जांच पास: JPEG, ${targetKB} KB, 1280×960px। चारों कोने साफ़ हैं और ${activeDoc.spec.maxSizeLabel} सीमा के भीतर हैं।`,
        },
        expiryDate: activeDoc.sampleExpiry,
        fileSizeKB: targetKB,
        mimeType: 'image/jpeg',
        dimensions: '1280×960px',
        checkedAt: Date.now(),
        isSample: true,
      };
      recordScanResult(service.id, activeDoc.id, result);
      showToast(
        lang === 'kn'
          ? 'ಮಾದರಿ ದಾಖಲೆ ಯಶಸ್ವಿಯಾಗಿ ಪರಿಶೀಲಿಸಲಾಗಿದೆ'
          : lang === 'hi'
            ? 'सैंपल दस्तावेज़ जांच में पास हुआ'
            : 'Valid sample passed & checklist updated',
        'success'
      );
    } else {
      const badKB = activeDoc.spec.maxSizeKB + 1240;
      const result: DocScanResult = {
        docId: activeDoc.id,
        fileName: `${activeDoc.id}-sample-oversized.heic`,
        status: 'needs_fix',
        detail: {
          en: `File type HEIC is not accepted (need ${activeDoc.spec.format}) and size ${badKB} KB exceeds the ${activeDoc.spec.maxSizeLabel} limit. Convert to JPG/PDF and compress.`,
          kn: `HEIC ಫಾರ್ಮ್ಯಾಟ್ ಅಂಗೀಕೃತವಾಗಿಲ್ಲ (${activeDoc.spec.format} ಅಗತ್ಯ) ಮತ್ತು ಗಾತ್ರ ${badKB} KB ಮಿತಿ ${activeDoc.spec.maxSizeLabel} ಮೀರಿದೆ.`,
          hi: `HEIC फ़ॉर्मेट मान्य नहीं है (${activeDoc.spec.format} चाहिए) और आकार ${badKB} KB सीमा ${activeDoc.spec.maxSizeLabel} से अधिक है।`,
        },
        fileSizeKB: badKB,
        mimeType: 'image/heic',
        dimensions: '4032×3024px',
        checkedAt: Date.now(),
        isSample: true,
      };
      recordScanResult(service.id, activeDoc.id, result);
      showToast(
        lang === 'kn'
          ? 'ಮಾದರಿ ತಪ್ಪುಗಳನ್ನು ಪತ್ತೆ ಮಾಡಲಾಗಿದೆ'
          : lang === 'hi'
            ? 'सैंपल फ़ाइल में त्रुटियां मिलीं'
            : 'Detected oversized / unsupported format in sample',
        'warning'
      );
    }

    setIsScanning(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void runValidation(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void runValidation(file);
    }
  };

  const statusBadge = (status: DocStatus) => {
    if (status === 'have') {
      return (
        <Badge
          variant="emerald"
          size="sm"
          icon={<CheckCircle2 className="h-3 w-3" aria-hidden="true" />}
        >
          {L.statusValid}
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2">
            <Badge
              variant={docConsentGiven ? 'emerald' : 'teal'}
              size="sm"
              icon={<Lock className="h-3 w-3" aria-hidden="true" />}
            >
              {docConsentGiven ? L.checkedLocalBadge : L.privacyTitle}
            </Badge>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0E2A47]">
            {L.title}
          </h1>
          <p className="text-sm sm:text-base text-[#43566A] max-w-2xl">
            {L.subtitle}
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          leftIcon={<ShieldCheck className="h-4 w-4 text-[#1E6B5C]" aria-hidden="true" />}
          onClick={() => setPrivacyModalOpen(true)}
        >
          {L.privacyVaultLink}
        </Button>
      </div>

      {/* Service selector */}
      <Card padding="sm" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="docscan-service-select"
            className="text-xs font-semibold uppercase tracking-wider text-[#64748B]"
          >
            {L.selectService}
          </label>
          <span className="text-xs font-semibold text-[#0E2A47] tabular-nums-civic">
            {readiness.readyCount}/{readiness.total} {L.allRequiredReady}
            {readiness.missing > 0 ? ` · ${readiness.missing} ${L.remainingDocs}` : ''}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {SERVICES.map((svc) => {
            const selected = svc.id === service.id;
            return (
              <button
                key={svc.id}
                type="button"
                onClick={() => handleSelectService(svc.id)}
                className={[
                  'civic-touch rounded-full border px-3 py-1.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer',
                  selected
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

      {/* First-class Privacy & Local Consent Gate */}
      {!docConsentGiven ? (
        <motion.div
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          <Card tint="teal" padding="lg" className="max-w-3xl mx-auto space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start gap-4">
              <div className="h-12 w-12 rounded-[14px] bg-[#1E6B5C] text-white flex items-center justify-center shrink-0 shadow-sm">
                <ShieldCheck className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="space-y-2 flex-1">
                <h2 className="font-display text-xl font-bold text-[#0E2A47]">
                  {L.privacyTitle}
                </h2>
                <p className="text-sm sm:text-base text-[#0E2033] leading-relaxed">
                  {L.privacyBody}
                </p>
              </div>
            </div>

            <ul className="space-y-2.5 rounded-[14px] bg-white border border-[#B7DDD3] p-4">
              {L.privacyBullets.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-[#43566A]">
                  <CheckCircle2
                    className="h-4 w-4 text-[#0F7A52] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <label className="flex items-start gap-3 rounded-[12px] bg-white/90 border border-[#CFE3DC] p-3.5 cursor-pointer">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-[#1E6B5C] text-[#1E6B5C] focus:ring-[#0D9488]"
              />
              <span className="text-sm font-medium text-[#0E2033] leading-snug">
                {L.privacyCheck}
              </span>
            </label>

            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 pt-1 min-w-0">
              <Button
                variant="teal"
                size="lg"
                disabled={!consentChecked}
                leftIcon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
                className="w-full sm:w-auto max-w-full min-w-0 text-sm sm:text-base [&>span]:whitespace-normal [&>span]:leading-snug"
                onClick={() => {
                  setDocConsentGiven(true);
                  showToast(
                    lang === 'kn'
                      ? 'ಸ್ಥಳೀಯ ದಾಖಲೆ ಪರಿಶೀಲನೆ ಸಕ್ರಿಯವಾಗಿದೆ'
                      : lang === 'hi'
                        ? 'लोकल दस्तावेज़ जांच चालू हो गई'
                        : 'Local document check enabled',
                    'success'
                  );
                }}
              >
                {L.privacyEnableBtn}
              </Button>

              <button
                type="button"
                onClick={() => setPrivacyModalOpen(true)}
                className="text-sm font-semibold text-[#1E6B5C] underline underline-offset-4 hover:text-[#0E2A47] cursor-pointer"
              >
                {L.privacyVaultLink}
              </button>
            </div>
          </Card>
        </motion.div>
      ) : (
        <>
          {/* Ready Banner when all required documents pass */}
          {readiness.allReady && (
            <motion.div
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card
                tint="emerald"
                padding="md"
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-full bg-[#0F7A52] text-white flex items-center justify-center shrink-0">
                    <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="font-display font-bold text-base sm:text-lg text-[#0E2A47]">
                      {L.readyBannerTitle}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#0D5B3E]">
                      {L.readyBannerBody}
                    </p>
                  </div>
                </div>
                <Button
                  variant="primary"
                  rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                  onClick={() => {
                    openService(service.id);
                    navigate('office-ready');
                  }}
                >
                  {L.readyBannerCta}
                </Button>
              </Card>
            </motion.div>
          )}

          {/* Split workspace */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left column: Required document checklist slots */}
            <Card padding="none" className="lg:col-span-5 overflow-hidden">
              <div className="px-4 py-3.5 border-b border-[#E2E8E5] bg-[#EEF4F2]/70 flex items-center justify-between gap-2">
                <h2 className="font-display font-bold text-sm sm:text-base text-[#0E2A47]">
                  {L.checklistTitle}
                </h2>
                <Badge variant={readiness.allReady ? 'emerald' : 'amber'} size="sm">
                  {readiness.readyCount}/{readiness.total}
                </Badge>
              </div>

              <div className="divide-y divide-[#E2E8E5]">
                {service.documents.map((doc) => {
                  const status = getDocStatus(service.id, doc.id);
                  const isSelected = activeDoc?.id === doc.id;
                  const result = scanResults[`${service.id}:${doc.id}`];
                  const label = plainWords ? doc.plainName[lang] : doc.name[lang];

                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => setSelectedDocId(doc.id)}
                      className={[
                        'w-full text-left px-4 py-3.5 transition-colors cursor-pointer flex items-start justify-between gap-3',
                        isSelected
                          ? 'bg-[#E6F4F0]/80 border-l-4 border-l-[#1E6B5C]'
                          : 'bg-white hover:bg-[#F6F8F7] border-l-4 border-l-transparent',
                      ].join(' ')}
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-sm text-[#0E2033]">
                            {label}
                          </span>
                          <span className="text-[11px] font-medium text-[#64748B]">
                            ({doc.required ? L.requiredLabel : L.optionalLabel})
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                          <span>{doc.spec.format}</span>
                          <span>·</span>
                          <span>≤ {doc.spec.maxSizeLabel}</span>
                          {result?.expiryDate && status === 'have' && (
                            <>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1 text-[#0F7A52] font-medium tabular-nums-civic">
                                <Clock className="h-3 w-3" aria-hidden="true" />
                                {result.expiryDate}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="shrink-0">{statusBadge(status)}</div>
                    </button>
                  );
                })}
              </div>
            </Card>

            {/* Right column: Validator dropzone + Spec card */}
            {activeDoc && (
              <div className="lg:col-span-7 space-y-4">
                <Card padding="md" className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-lg font-bold text-[#0E2A47]">
                          {plainWords ? activeDoc.plainName[lang] : activeDoc.name[lang]}
                        </h2>
                        {statusBadge(getDocStatus(service.id, activeDoc.id))}
                      </div>
                      <p className="text-sm text-[#43566A]">
                        {activeDoc.description[lang]}
                      </p>
                    </div>
                    <AudioButton
                      text={`${activeDoc.name[lang]}. ${activeDoc.spec.tip[lang]}`}
                      lang={lang}
                    />
                  </div>

                  {/* Hidden inputs */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={activeDoc.spec.acceptedTypes.join(',')}
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <input
                    ref={cameraInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  {/* Dropzone with animated scanning laser */}
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    className={[
                      'relative overflow-hidden rounded-[16px] border-2 border-dashed p-6 sm:p-8 text-center transition-all',
                      isDragging
                        ? 'border-[#0D9488] bg-[#E6F4F0]'
                        : 'border-[#BDD1C9] bg-[#F6F8F7] hover:border-[#1E6B5C]',
                    ].join(' ')}
                  >
                    {/* Animated scanning laser bar */}
                    {isScanning && (
                      <motion.div
                        aria-hidden="true"
                        initial={{ top: '0%' }}
                        animate={{ top: ['0%', '96%', '0%'] }}
                        transition={{
                          duration: 1.4,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                        className="pointer-events-none absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-[#0D9488] to-transparent shadow-[0_0_16px_rgba(13,148,136,0.75)]"
                      />
                    )}

                    <div className="relative z-10 flex flex-col items-center gap-3">
                      <div
                        className={[
                          'h-12 w-12 rounded-full flex items-center justify-center',
                          isScanning
                            ? 'bg-[#0D9488] text-white'
                            : 'bg-[#E6F4F0] text-[#1E6B5C]',
                        ].join(' ')}
                      >
                        {isScanning ? (
                          <ScanLine className="h-6 w-6 animate-pulse" aria-hidden="true" />
                        ) : (
                          <Upload className="h-6 w-6" aria-hidden="true" />
                        )}
                      </div>

                      <div className="space-y-1">
                        <p className="font-display font-bold text-base text-[#0E2A47]">
                          {isScanning ? L.scanningLabel : L.dropTitle}
                        </p>
                        <p className="text-xs sm:text-sm text-[#64748B]">
                          {L.dropSubtitle}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                        <Button
                          variant="primary"
                          size="sm"
                          disabled={isScanning}
                          leftIcon={<Upload className="h-4 w-4" aria-hidden="true" />}
                          onClick={() => fileInputRef.current?.click()}
                        >
                          {L.chooseFile}
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={isScanning}
                          leftIcon={<Camera className="h-4 w-4" aria-hidden="true" />}
                          onClick={() => cameraInputRef.current?.click()}
                        >
                          {L.useCamera}
                        </Button>
                      </div>

                      {/* Instant Sample Demo Scanner */}
                      <div className="w-full max-w-md pt-3 mt-1 border-t border-[#D7E2DE] flex flex-wrap items-center justify-center gap-2">
                        <Button
                          variant="soft-emerald"
                          size="sm"
                          disabled={isScanning}
                          leftIcon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
                          onClick={() => void runSampleScan('valid')}
                        >
                          {L.tryValidSample}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={isScanning}
                          className="border border-[#F2D199] bg-[#FEF3E2]/70 text-[#B45309] hover:bg-[#FEF3E2]"
                          leftIcon={<FileWarning className="h-3.5 w-3.5" aria-hidden="true" />}
                          onClick={() => void runSampleScan('bad')}
                        >
                          {L.tryBadSample}
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Latest scan result card */}
                  {activeScanResult && (
                    <div
                      className={[
                        'rounded-[14px] border p-4 space-y-2.5',
                        activeScanResult.status === 'have'
                          ? 'bg-[#E5F5EE]/80 border-[#BCE3D2]'
                          : 'bg-[#FEF3E2]/80 border-[#F2D199]',
                      ].join(' ')}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {activeScanResult.status === 'have' ? (
                            <FileCheck2 className="h-5 w-5 text-[#0F7A52]" aria-hidden="true" />
                          ) : (
                            <AlertTriangle className="h-5 w-5 text-[#B45309]" aria-hidden="true" />
                          )}
                          <span className="font-display font-bold text-sm text-[#0E2A47]">
                            {L.resultHeading}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {activeScanResult.isSample && (
                            <Badge variant="neutral" size="sm">
                              {L.sampleTag}
                            </Badge>
                          )}
                          {statusBadge(activeScanResult.status)}
                        </div>
                      </div>

                      <p className="text-sm text-[#0E2033] leading-relaxed">
                        {activeScanResult.detail[lang]}
                      </p>

                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#43566A] tabular-nums-civic">
                        {activeScanResult.fileName && (
                          <span>
                            <strong>{L.fileLabel}:</strong> {activeScanResult.fileName}
                          </span>
                        )}
                        {activeScanResult.fileSizeKB !== undefined && (
                          <span>
                            <strong>{L.sizeLabel}:</strong> {activeScanResult.fileSizeKB} KB
                          </span>
                        )}
                        {activeScanResult.dimensions && (
                          <span>
                            <strong>{L.dimsLabel}:</strong> {activeScanResult.dimensions}
                          </span>
                        )}
                        {activeScanResult.expiryDate && (
                          <span>
                            <strong>{L.expiryLabel}:</strong> {activeScanResult.expiryDate}
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Quick manual toggle */}
                  {getDocStatus(service.id, activeDoc.id) !== 'have' && (
                    <div className="flex justify-end">
                      <Button
                        variant="ghost"
                        size="sm"
                        leftIcon={<CheckCircle2 className="h-4 w-4 text-[#0F7A52]" aria-hidden="true" />}
                        onClick={() => {
                          setDocStatus(service.id, activeDoc.id, 'have');
                          showToast(
                            lang === 'kn'
                              ? 'ಸಿದ್ಧ ಎಂದು ಗುರುತಿಸಲಾಗಿದೆ'
                              : lang === 'hi'
                                ? 'तैयार चिह्नित किया गया'
                                : 'Marked ready in checklist',
                            'success'
                          );
                        }}
                      >
                        {L.markReadyManual}
                      </Button>
                    </div>
                  )}
                </Card>

                {/* Official spec comparison card */}
                <Card padding="md" className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display font-bold text-sm text-[#0E2A47] flex items-center gap-1.5">
                      <Info className="h-4 w-4 text-[#1E6B5C]" aria-hidden="true" />
                      {L.specHeading}
                    </h3>
                    <Badge
                      variant={activeDoc.originalNeeded ? 'amber' : 'neutral'}
                      size="sm"
                    >
                      {activeDoc.originalNeeded ? L.originalNeeded : L.copyOnly}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                    <div className="rounded-[12px] bg-[#F6F8F7] border border-[#E2E8E5] p-3">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                        {L.formatLabel}
                      </div>
                      <div className="mt-0.5 font-semibold text-[#0E2033]">
                        {activeDoc.spec.format}
                      </div>
                    </div>
                    <div className="rounded-[12px] bg-[#F6F8F7] border border-[#E2E8E5] p-3">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                        {L.maxSizeLabel}
                      </div>
                      <div className="mt-0.5 font-semibold text-[#0E2033] tabular-nums-civic">
                        {activeDoc.spec.maxSizeLabel} ({activeDoc.spec.maxSizeKB} KB)
                      </div>
                    </div>
                    <div className="rounded-[12px] bg-[#F6F8F7] border border-[#E2E8E5] p-3">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                        {L.dimensionsLabel}
                      </div>
                      <div className="mt-0.5 font-semibold text-[#0E2033]">
                        {activeDoc.spec.dimensions ?? 'A4 / clear full page'}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-[12px] bg-[#E6F4F0]/70 border border-[#B7DDD3] px-3.5 py-2.5 text-xs sm:text-sm text-[#0E2033]">
                    <span className="font-bold text-[#1E6B5C]">{L.tipLabel}: </span>
                    {activeDoc.spec.tip[lang]}
                  </div>

                  <div className="text-xs text-[#64748B]">
                    <strong className="text-[#43566A]">{L.whereToGetLabel}:</strong>{' '}
                    {activeDoc.whereToGet[lang]} · {activeDoc.feeHint[lang]}
                  </div>
                </Card>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default DocScanAI;
