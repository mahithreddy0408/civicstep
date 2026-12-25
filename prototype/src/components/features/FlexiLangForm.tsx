import React, { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCopy,
  Globe2,
  RotateCcw,
  Save,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { LANGUAGES, SERVICES, SERVICES_BY_ID } from '../../data';
import type { FormDraft, Language } from '../../types/civic';
import { Badge, Button, Card } from '../ui';

const COPY: Record<
  Language,
  {
    title: string;
    subtitle: string;
    savedCounter: (n: number) => string;
    switchHint: string;
    plainToggle: string;
    officialLabel: string;
    plainLabel: string;
    autoSavedAt: string;
    copySummary: string;
    resetDraft: string;
    proceedOffice: string;
    copiedToast: string;
    resetToast: string;
    fields: Record<
      keyof FormDraft,
      { label: string; officialHint: string; plainHint: string; placeholder: string }
    >;
    validationPhone: string;
    validationAge: string;
    validationIncome: string;
  }
> = {
  en: {
    title: 'FlexiLang Form Helper',
    subtitle:
      'Switch between English, Kannada, and Hindi mid-form — every typed field stays safely saved on your device.',
    savedCounter: (n) => `${n} field${n === 1 ? '' : 's'} saved safely`,
    switchHint: 'Try switching languages right now without losing anything',
    plainToggle: 'Plain Words',
    officialLabel: 'Official phrasing',
    plainLabel: 'Everyday words',
    autoSavedAt: 'Auto-saved locally',
    copySummary: 'Copy draft summary',
    resetDraft: 'Reset draft',
    proceedOffice: 'Proceed to Office-Ready',
    copiedToast: 'Form draft summary copied to clipboard',
    resetToast: 'Form draft cleared',
    validationPhone: 'Enter a valid 10-digit Indian mobile number.',
    validationAge: 'Age should be between 0 and 120.',
    validationIncome: 'Use numbers only (e.g. 120000).',
    fields: {
      serviceId: {
        label: 'Target Service',
        officialHint: 'Select the government service corresponding to this application draft.',
        plainHint: 'Pick which card or certificate you are preparing for.',
        placeholder: 'Select service',
      },
      fullName: {
        label: 'Applicant Full Name',
        officialHint: 'Enter legal name exactly as recorded on Proof of Identity (POI).',
        plainHint: 'Write your full name exactly like on your Aadhaar or ID card.',
        placeholder: 'e.g., Ramesh Gowda',
      },
      age: {
        label: 'Age (Years)',
        officialHint: 'Completed age as of the date of application.',
        plainHint: 'How many years old are you today?',
        placeholder: 'e.g., 42',
      },
      occupation: {
        label: 'Primary Occupation',
        officialHint: 'Principal livelihood activity for eligibility classification.',
        plainHint: 'What work do you mainly do?',
        placeholder: 'e.g., Farmer, Student, Homemaker',
      },
      villageOrArea: {
        label: 'Village / Locality / Ward',
        officialHint: 'Residential locality, gram panchayat, or municipal ward.',
        plainHint: 'Name of your village, street, or area.',
        placeholder: 'e.g., Kengeri / Hebbal',
      },
      district: {
        label: 'District',
        officialHint: 'Revenue district under whose jurisdiction the office falls.',
        plainHint: 'Which district do you live in?',
        placeholder: 'e.g., Bengaluru Urban',
      },
      annualIncome: {
        label: 'Annual Family Income (₹)',
        officialHint: 'Aggregate gross annual income of all earning household members.',
        plainHint: 'Total money your whole family earns in one year (in rupees).',
        placeholder: 'e.g., 140000',
      },
      rationCardNo: {
        label: 'Ration Card Number',
        officialHint: 'PDS card number (BPL / APL / AAY), if issued.',
        plainHint: 'Number printed on your family ration card (optional).',
        placeholder: 'e.g., KA-BPL-482910',
      },
      phone: {
        label: 'Mobile Number (OTP)',
        officialHint: 'Active 10-digit mobile number for SMS acknowledgment and OTP.',
        plainHint: 'Your phone number where you can receive text messages.',
        placeholder: 'e.g., 9876543210',
      },
      notes: {
        label: 'Questions or Missing Details',
        officialHint: 'Optional remarks regarding discrepancies or supporting records.',
        plainHint: 'Write anything you want to ask the officer or remember later.',
        placeholder: 'e.g., Name spelling mismatch on old electricity bill',
      },
    },
  },
  kn: {
    title: 'ಫ್ಲೆಕ್ಸಿಲ್ಯಾಂಗ್ ಫಾರ್ಮ್ ಸಹಾಯಕ',
    subtitle:
      'ಫಾರ್ಮ್ ತುಂಬುವ ನಡುವೆ ಇಂಗ್ಲಿಷ್, ಕನ್ನಡ ಮತ್ತು ಹಿಂದಿ ಬದಲಾಯಿಸಿ — ನಿಮ್ಮ ಎಲ್ಲಾ ಮಾಹಿತಿ ಸುರಕ್ಷಿತವಾಗಿ ಉಳಿಯುತ್ತದೆ.',
    savedCounter: (n) => `${n} ಮಾಹಿತಿಗಳು ಸುರಕ್ಷಿತವಾಗಿ ಉಳಿದಿವೆ`,
    switchHint: 'ಯಾವುದೇ ಮಾಹಿತಿ ಕಳೆದುಕೊಳ್ಳದೆ ಈಗಲೇ ಭಾಷೆ ಬದಲಾಯಿಸಿ ನೋಡಿ',
    plainToggle: 'ಸರಳ ಪದಗಳು',
    officialLabel: 'ಅಧಿಕೃತ ಭಾಷೆ',
    plainLabel: 'ಸರಳ ಭಾಷೆ',
    autoSavedAt: 'ಸ್ಥಳೀಯವಾಗಿ ಸ್ವಯಂ ಉಳಿಸಲಾಗಿದೆ',
    copySummary: 'ಡ್ರಾಫ್ಟ್ ಸಾರಾಂಶ ಕಾಪಿ ಮಾಡಿ',
    resetDraft: 'ಡ್ರಾಫ್ಟ್ ಮರುಹೊಂದಿಸಿ',
    proceedOffice: 'ಆಫೀಸ್-ರೆಡಿಗೆ ಮುಂದುವರಿಯಿರಿ',
    copiedToast: 'ಫಾರ್ಮ್ ಡ್ರಾಫ್ಟ್ ಸಾರಾಂಶ ಕಾಪಿ ಮಾಡಲಾಗಿದೆ',
    resetToast: 'ಫಾರ್ಮ್ ಡ್ರಾಫ್ಟ್ ತೆರವುಗೊಳಿಸಲಾಗಿದೆ',
    validationPhone: '10 ಅಂಕಿಯ ಸರಿಯಾದ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ.',
    validationAge: 'ವಯಸ್ಸು 0 ಮತ್ತು 120 ರ ನಡುವೆ ಇರಬೇಕು.',
    validationIncome: 'ಸಂಖ್ಯೆಗಳನ್ನು ಮಾತ್ರ ಬಳಸಿ (ಉದಾ: 120000).',
    fields: {
      serviceId: {
        label: 'ಆಯ್ದ ಸೇವೆ',
        officialHint: 'ಅರ್ಜಿಗೆ ಸಂಬಂಧಿಸಿದ ಸರ್ಕಾರಿ ಸೇವೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
        plainHint: 'ನೀವು ಯಾವ ಕಾರ್ಡ್ ಅಥವಾ ಪ್ರಮಾಣಪತ್ರಕ್ಕೆ ತಯಾರಾಗುತ್ತಿದ್ದೀರಿ?',
        placeholder: 'ಸೇವೆ ಆಯ್ಕೆಮಾಡಿ',
      },
      fullName: {
        label: 'ಅರ್ಜಿದಾರರ ಪೂರ್ಣ ಹೆಸರು',
        officialHint: 'ಗುರುತಿನ ದಾಖಲೆಯಲ್ಲಿ (POI) ಇರುವಂತೆಯೇ ಪೂರ್ಣ ಹೆಸರು ನಮೂದಿಸಿ.',
        plainHint: 'ಆಧಾರ್ ಅಥವಾ ಗುರುತಿನ ಚೀಟಿಯಲ್ಲಿರುವಂತೆಯೇ ನಿಮ್ಮ ಹೆಸರು ಬರೆಯಿರಿ.',
        placeholder: 'ಉದಾ: ರಮೇಶ್ ಗೌಡ',
      },
      age: {
        label: 'ವಯಸ್ಸು (ವರ್ಷಗಳು)',
        officialHint: 'ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ದಿನದಂದು ಪೂರ್ಣಗೊಂಡ ವಯಸ್ಸು.',
        plainHint: 'ನಿಮಗೆ ಈಗ ಎಷ್ಟು ವರ್ಷ?',
        placeholder: 'ಉದಾ: 42',
      },
      occupation: {
        label: 'ಮುಖ್ಯ ಉದ್ಯೋಗ',
        officialHint: 'ಅರ್ಹತೆ ವರ್ಗೀಕರಣಕ್ಕಾಗಿ ಪ್ರಮುಖ ಜೀವನೋಪಾಯ.',
        plainHint: 'ನೀವು ಮುಖ್ಯವಾಗಿ ಯಾವ ಕೆಲಸ ಮಾಡುತ್ತೀರಿ?',
        placeholder: 'ಉದಾ: ರೈತ, ವಿದ್ಯಾರ್ಥಿ, ಗೃಹಿಣಿ',
      },
      villageOrArea: {
        label: 'ಗ್ರಾಮ / ಪ್ರದೇಶ / ವಾರ್ಡ್',
        officialHint: 'ವಾಸಿಸುವ ಪ್ರದೇಶ, ಗ್ರಾಮ ಪಂಚಾಯಿತಿ ಅಥವಾ ವಾರ್ಡ್.',
        plainHint: 'ನಿಮ್ಮ ಊರು, ಬೀದಿ ಅಥವಾ ಏರಿಯಾದ ಹೆಸರು.',
        placeholder: 'ಉದಾ: ಕೆಂಗೇರಿ / ಹೆಬ್ಬಾಳ',
      },
      district: {
        label: 'ಜಿಲ್ಲೆ',
        officialHint: 'ಕಚೇರಿ ಒಳಪಡುವ ಕಂದಾಯ ಜಿಲ್ಲೆ.',
        plainHint: 'ನೀವು ಯಾವ ಜಿಲ್ಲೆಯಲ್ಲಿ ವಾಸಿಸುತ್ತೀರಿ?',
        placeholder: 'ಉದಾ: ಬೆಂಗಳೂರು ನಗರ',
      },
      annualIncome: {
        label: 'ವಾರ್ಷಿಕ ಕುಟುಂಬ ಆದಾಯ (₹)',
        officialHint: 'ಕುಟುಂಬದ ಎಲ್ಲಾ ಸದಸ್ಯರ ಒಟ್ಟು ವಾರ್ಷಿಕ ಆದಾಯ.',
        plainHint: 'ಒಂದು ವರ್ಷದಲ್ಲಿ ನಿಮ್ಮ ಕುಟುಂಬ ಗಳಿಸುವ ಒಟ್ಟು ಹಣ (ರೂಪಾಯಿಗಳಲ್ಲಿ).',
        placeholder: 'ಉದಾ: 140000',
      },
      rationCardNo: {
        label: 'ರೇಷನ್ ಕಾರ್ಡ್ ಸಂಖ್ಯೆ',
        officialHint: 'BPL / APL / AAY ರೇಷನ್ ಕಾರ್ಡ್ ಸಂಖ್ಯೆ (ಇದ್ದರೆ).',
        plainHint: 'ನಿಮ್ಮ ರೇಷನ್ ಕಾರ್ಡ್ ಮೇಲಿರುವ ಸಂಖ್ಯೆ (ಐಚ್ಛಿಕ).',
        placeholder: 'ಉದಾ: KA-BPL-482910',
      },
      phone: {
        label: 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ (OTP)',
        officialHint: 'SMS ಸ್ವೀಕೃತಿ ಮತ್ತು OTP ಗಾಗಿ 10 ಅಂಕಿಯ ಸಕ್ರಿಯ ಸಂಖ್ಯೆ.',
        plainHint: 'ಮೆಸೇಜ್ ಬರುವ ನಿಮ್ಮ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ.',
        placeholder: 'ಉದಾ: 9876543210',
      },
      notes: {
        label: 'ಪ್ರಶ್ನೆಗಳು ಅಥವಾ ಟಿಪ್ಪಣಿ',
        officialHint: 'ದಾಖಲೆ ವ್ಯತ್ಯಾಸ ಅಥವಾ ಸಹಾಯಕ ವಿವರಗಳಿಗೆ ಐಚ್ಛಿಕ ಟಿಪ್ಪಣಿ.',
        plainHint: 'ಅಧಿಕಾರಿಯನ್ನು ಕೇಳಬೇಕಾದ ಅಥವಾ ನೆನಪಿಡಬೇಕಾದ ವಿಷಯ ಬರೆಯಿರಿ.',
        placeholder: 'ಉದಾ: ಹಳೆಯ ವಿದ್ಯುತ್ ಬಿಲ್‌ನಲ್ಲಿ ಹೆಸರು ವ್ಯತ್ಯಾಸವಿದೆ',
      },
    },
  },
  hi: {
    title: 'फ़्लेक्सीलैंग फ़ॉर्म सहायक',
    subtitle:
      'फ़ॉर्म भरते समय कभी भी अंग्रेज़ी, कन्नड़ और हिंदी बदलें — आपका लिखा हर शब्द सुरक्षित रहता है।',
    savedCounter: (n) => `${n} जानकारी सुरक्षित रूप से सहेजी गईं`,
    switchHint: 'बिना कुछ खोए अभी भाषा बदलकर देखें',
    plainToggle: 'सरल शब्द',
    officialLabel: 'आधिकारिक भाषा',
    plainLabel: 'आसान शब्द',
    autoSavedAt: 'डिवाइस पर स्वतः सहेजा गया',
    copySummary: 'ड्राफ़्ट सारांश कॉपी करें',
    resetDraft: 'ड्राफ़्ट साफ़ करें',
    proceedOffice: 'ऑफ़िस-रेडी पर जाएँ',
    copiedToast: 'फ़ॉर्म ड्राफ़्ट सारांश कॉपी हो गया',
    resetToast: 'फ़ॉर्म ड्राफ़्ट साफ़ कर दिया गया',
    validationPhone: 'कृपया सही 10-अंकों का मोबाइल नंबर दर्ज करें।',
    validationAge: 'उम्र 0 से 120 के बीच होनी चाहिए।',
    validationIncome: 'केवल अंक लिखें (जैसे 120000)।',
    fields: {
      serviceId: {
        label: 'लक्षित सेवा',
        officialHint: 'इस आवेदन ड्राफ़्ट से संबंधित सरकारी सेवा चुनें।',
        plainHint: 'आप किस कार्ड या प्रमाणपत्र की तैयारी कर रहे हैं?',
        placeholder: 'सेवा चुनें',
      },
      fullName: {
        label: 'आवेदक का पूरा नाम',
        officialHint: 'पहचान प्रमाण (POI) के अनुसार बिल्कुल सही पूरा नाम लिखें।',
        plainHint: 'आधार या आईडी कार्ड जैसा ही अपना पूरा नाम लिखें।',
        placeholder: 'जैसे: रमेश गौड़ा',
      },
      age: {
        label: 'आयु (वर्ष)',
        officialHint: 'आवेदन तिथि पर पूर्ण की गई आयु।',
        plainHint: 'आप कितने साल के हैं?',
        placeholder: 'जैसे: 42',
      },
      occupation: {
        label: 'मुख्य व्यवसाय',
        officialHint: 'पात्रता वर्गीकरण हेतु मुख्य आजीविका।',
        plainHint: 'आप मुख्य रूप से क्या काम करते हैं?',
        placeholder: 'जैसे: किसान, छात्र, गृहिणी',
      },
      villageOrArea: {
        label: 'गाँव / क्षेत्र / वार्ड',
        officialHint: 'निवास स्थान, ग्राम पंचायत या नगर वार्ड।',
        plainHint: 'अपने गाँव, मोहल्ले या इलाके का नाम लिखें।',
        placeholder: 'जैसे: केंगेरी / हेब्बाल',
      },
      district: {
        label: 'ज़िला',
        officialHint: 'राजस्व ज़िला जिसके अंतर्गत कार्यालय आता है।',
        plainHint: 'आप किस ज़िले में रहते हैं?',
        placeholder: 'जैसे: बेंगलुरु अर्बन',
      },
      annualIncome: {
        label: 'वार्षिक पारिवारिक आय (₹)',
        officialHint: 'परिवार के सभी कमाने वाले सदस्यों की कुल वार्षिक आय।',
        plainHint: 'पूरा परिवार एक साल में कुल कितने रुपये कमाता है?',
        placeholder: 'जैसे: 140000',
      },
      rationCardNo: {
        label: 'राशन कार्ड नंबर',
        officialHint: 'यदि उपलब्ध हो तो PDS कार्ड संख्या (BPL / APL / AAY)।',
        plainHint: 'आपके राशन कार्ड पर छपा नंबर (वैकल्पिक)।',
        placeholder: 'जैसे: KA-BPL-482910',
      },
      phone: {
        label: 'मोबाइल नंबर (OTP)',
        officialHint: 'SMS रसीद और OTP हेतु सक्रिय 10-अंकीय मोबाइल नंबर।',
        plainHint: 'आपका फ़ोन नंबर जिस पर मैसेज आ सके।',
        placeholder: 'जैसे: 9876543210',
      },
      notes: {
        label: 'प्रश्न या अतिरिक्त नोट्स',
        officialHint: 'दस्तावेज़ विसंगति या सहायक जानकारी के लिए वैकल्पिक टिप्पणी।',
        plainHint: 'अधिकारी से पूछने या बाद में याद रखने वाली बात लिखें।',
        placeholder: 'जैसे: पुराने बिजली बिल में नाम की वर्तनी अलग है',
      },
    },
  },
};

export const FlexiLangForm: React.FC = () => {
  const {
    lang,
    setLang,
    plainWords,
    formDraft,
    updateFormDraft,
    resetFormDraft,
    openService,
    navigate,
    showToast,
  } = useApp();

  const L = COPY[lang] ?? COPY.en;
  const reducedMotion = useReducedMotion();
  const [localPlain, setLocalPlain] = useState<boolean>(plainWords);
  const [lastSaved, setLastSaved] = useState<string>(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  );

  useEffect(() => {
    setLocalPlain(plainWords);
  }, [plainWords]);

  const savedFieldCount = useMemo(() => {
    return Object.values(formDraft).filter((v) => String(v ?? '').trim().length > 0)
      .length;
  }, [formDraft]);

  const phoneError =
    formDraft.phone.trim().length > 0 &&
    !/^\d{10}$/.test(formDraft.phone.replace(/\s+/g, ''));

  const ageNum = Number(formDraft.age);
  const ageError =
    formDraft.age.trim().length > 0 &&
    (Number.isNaN(ageNum) || ageNum < 0 || ageNum > 120);

  const incomeError =
    formDraft.annualIncome.trim().length > 0 &&
    !/^\d+$/.test(formDraft.annualIncome.replace(/,/g, '').trim());

  const handleUpdate = (field: keyof FormDraft, value: string) => {
    updateFormDraft({ [field]: value });
    setLastSaved(
      new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    );
  };

  const handleCopySummary = async () => {
    const svc = SERVICES_BY_ID[formDraft.serviceId];
    const summary = [
      'CivicStep — FlexiLang Form Draft',
      `Service: ${svc ? svc.name[lang] : formDraft.serviceId || '-'}`,
      `Full Name: ${formDraft.fullName || '-'}`,
      `Age: ${formDraft.age || '-'}`,
      `Occupation: ${formDraft.occupation || '-'}`,
      `Village / Area: ${formDraft.villageOrArea || '-'}`,
      `District: ${formDraft.district || '-'}`,
      `Annual Income: ${formDraft.annualIncome || '-'}`,
      `Ration Card No: ${formDraft.rationCardNo || '-'}`,
      `Phone: ${formDraft.phone || '-'}`,
      `Notes: ${formDraft.notes || '-'}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      showToast(L.copiedToast, 'success');
    } catch {
      showToast(L.copiedToast, 'info');
    }
  };

  const inputClass = (hasError?: boolean) =>
    [
      'civic-touch w-full rounded-[12px] border px-3.5 py-2.5 text-sm text-[#0E2033] bg-white transition-colors',
      'placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/30 focus:border-[#0D9488]',
      hasError ? 'border-[#B91C1C]' : 'border-[#CBD5D1]',
    ].join(' ');

  const renderFieldLabel = (key: keyof FormDraft) => {
    const meta = L.fields[key];
    return (
      <div className="space-y-0.5 mb-1.5">
        <label
          htmlFor={`flexi-${key}`}
          className="block text-sm font-semibold text-[#0E2A47]"
        >
          {meta.label}
        </label>
        <p className="text-xs text-[#64748B] leading-snug">
          {localPlain ? meta.plainHint : meta.officialHint}
        </p>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0E2A47]">
          {L.title}
        </h1>
        <p className="text-sm sm:text-base text-[#43566A] max-w-2xl">
          {L.subtitle}
        </p>
      </div>

      {/* Prominent Sticky Zero-Loss Mid-Form Language Switch Bar */}
      <div className="sticky top-[68px] z-20 rounded-[16px] border border-[#B7DDD3] bg-white/95 backdrop-blur-md shadow-[0_6px_20px_rgba(14,42,71,0.08)] p-3 sm:p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Language live pills */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E6B5C]">
              <Globe2 className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">{L.switchHint}</span>
            </span>
            <div
              role="group"
              aria-label="Form language switcher"
              className="inline-flex rounded-full bg-[#EEF4F2] p-1 border border-[#D7E2DE]"
            >
              {LANGUAGES.map((item) => {
                const active = lang === item.code;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => setLang(item.code)}
                    className={[
                      'rounded-full px-3 py-1 text-xs sm:text-sm font-bold transition-all cursor-pointer',
                      active
                        ? 'bg-[#0E2A47] text-white shadow-sm'
                        : 'text-[#43566A] hover:text-[#0E2A47]',
                    ].join(' ')}
                  >
                    {item.nativeName}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Inline Plain-Words toggle */}
            <button
              type="button"
              onClick={() => setLocalPlain((prev) => !prev)}
              aria-pressed={localPlain}
              className={[
                'civic-touch inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer',
                localPlain
                  ? 'bg-[#E6F4F0] text-[#1E6B5C] border-[#B7DDD3]'
                  : 'bg-[#F6F8F7] text-[#43566A] border-[#D7E2DE]',
              ].join(' ')}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{localPlain ? L.plainLabel : L.officialLabel}</span>
            </button>

            {/* Emerald animated saved fields pill */}
            <motion.div
              key={savedFieldCount}
              initial={reducedMotion ? undefined : { scale: 0.94 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.2 }}
            >
              <Badge
                variant="emerald"
                size="md"
                icon={<CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                <span className="tabular-nums-civic">{L.savedCounter(savedFieldCount)}</span>
              </Badge>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Main 2-column guided form */}
      <Card padding="lg" className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Service selection */}
          <div>
            {renderFieldLabel('serviceId')}
            <select
              id="flexi-serviceId"
              value={formDraft.serviceId}
              onChange={(e) => handleUpdate('serviceId', e.target.value)}
              className={inputClass()}
            >
              {SERVICES.map((svc) => (
                <option key={svc.id} value={svc.id}>
                  {svc.name[lang]}
                </option>
              ))}
            </select>
          </div>

          {/* Full Name */}
          <div>
            {renderFieldLabel('fullName')}
            <input
              id="flexi-fullName"
              type="text"
              value={formDraft.fullName}
              onChange={(e) => handleUpdate('fullName', e.target.value)}
              placeholder={L.fields.fullName.placeholder}
              className={inputClass()}
            />
          </div>

          {/* Age */}
          <div>
            {renderFieldLabel('age')}
            <input
              id="flexi-age"
              type="number"
              min={0}
              max={120}
              value={formDraft.age}
              onChange={(e) => handleUpdate('age', e.target.value)}
              placeholder={L.fields.age.placeholder}
              className={inputClass(ageError)}
            />
            {ageError && (
              <p className="mt-1 text-xs font-medium text-[#B91C1C]">
                {L.validationAge}
              </p>
            )}
          </div>

          {/* Occupation */}
          <div>
            {renderFieldLabel('occupation')}
            <input
              id="flexi-occupation"
              type="text"
              value={formDraft.occupation}
              onChange={(e) => handleUpdate('occupation', e.target.value)}
              placeholder={L.fields.occupation.placeholder}
              className={inputClass()}
            />
          </div>

          {/* Village / Area */}
          <div>
            {renderFieldLabel('villageOrArea')}
            <input
              id="flexi-villageOrArea"
              type="text"
              value={formDraft.villageOrArea}
              onChange={(e) => handleUpdate('villageOrArea', e.target.value)}
              placeholder={L.fields.villageOrArea.placeholder}
              className={inputClass()}
            />
          </div>

          {/* District */}
          <div>
            {renderFieldLabel('district')}
            <input
              id="flexi-district"
              type="text"
              value={formDraft.district}
              onChange={(e) => handleUpdate('district', e.target.value)}
              placeholder={L.fields.district.placeholder}
              className={inputClass()}
            />
          </div>

          {/* Annual Income */}
          <div>
            {renderFieldLabel('annualIncome')}
            <input
              id="flexi-annualIncome"
              type="text"
              inputMode="numeric"
              value={formDraft.annualIncome}
              onChange={(e) => handleUpdate('annualIncome', e.target.value)}
              placeholder={L.fields.annualIncome.placeholder}
              className={inputClass(incomeError)}
            />
            {incomeError && (
              <p className="mt-1 text-xs font-medium text-[#B91C1C]">
                {L.validationIncome}
              </p>
            )}
          </div>

          {/* Ration Card No */}
          <div>
            {renderFieldLabel('rationCardNo')}
            <input
              id="flexi-rationCardNo"
              type="text"
              value={formDraft.rationCardNo}
              onChange={(e) => handleUpdate('rationCardNo', e.target.value)}
              placeholder={L.fields.rationCardNo.placeholder}
              className={inputClass()}
            />
          </div>

          {/* Phone */}
          <div>
            {renderFieldLabel('phone')}
            <input
              id="flexi-phone"
              type="tel"
              inputMode="numeric"
              value={formDraft.phone}
              onChange={(e) => handleUpdate('phone', e.target.value)}
              placeholder={L.fields.phone.placeholder}
              className={inputClass(phoneError)}
            />
            {phoneError && (
              <p className="mt-1 text-xs font-medium text-[#B91C1C]">
                {L.validationPhone}
              </p>
            )}
          </div>

          {/* Notes */}
          <div className="md:col-span-2">
            {renderFieldLabel('notes')}
            <textarea
              id="flexi-notes"
              rows={3}
              value={formDraft.notes}
              onChange={(e) => handleUpdate('notes', e.target.value)}
              placeholder={L.fields.notes.placeholder}
              className={inputClass()}
            />
          </div>
        </div>

        {/* Footer action bar */}
        <div className="pt-4 border-t border-[#E2E8E5] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="inline-flex items-center gap-1.5 text-xs text-[#64748B] tabular-nums-civic">
            <Save className="h-3.5 w-3.5 text-[#0F7A52]" aria-hidden="true" />
            <span>
              {L.autoSavedAt} · {lastSaved}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<ClipboardCopy className="h-4 w-4" aria-hidden="true" />}
              onClick={() => void handleCopySummary()}
            >
              {L.copySummary}
            </Button>

            <Button
              variant="ghost"
              size="sm"
              leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
              onClick={() => {
                resetFormDraft();
                showToast(L.resetToast, 'info');
              }}
            >
              {L.resetDraft}
            </Button>

            <Button
              variant="primary"
              rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
              onClick={() => {
                if (formDraft.serviceId) {
                  openService(formDraft.serviceId);
                }
                navigate('office-ready');
              }}
            >
              {L.proceedOffice}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default FlexiLangForm;
