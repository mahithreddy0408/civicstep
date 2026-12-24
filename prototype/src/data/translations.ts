import type { GlossaryTerm, Language, LocalizedText } from '../types/civic';

export function t(entry: LocalizedText, lang: Language): string {
  return entry[lang] || entry.en;
}

export const LANGUAGES: { code: Language; nativeName: string; englishName: string; shortLabel: string }[] = [
  { code: 'en', nativeName: 'English', englishName: 'English', shortLabel: 'EN' },
  { code: 'kn', nativeName: 'ಕನ್ನಡ', englishName: 'Kannada', shortLabel: 'ಕನ್ನಡ' },
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi', shortLabel: 'हिन्दी' },
];

export const UI_COPY = {
  brand: {
    name: {
      en: 'CivicStep',
      kn: 'ಸಿವಿಕ್‌ಸ್ಟೆಪ್',
      hi: 'सिविकस्टेप',
    },
    tagline: {
      en: 'Every Document. One Visit.',
      kn: 'ಪ್ರತಿ ದಾಖಲೆ. ಒಂದೇ ಭೇಟಿ.',
      hi: 'हर दस्तावेज़। एक ही भेंट।',
    },
    subtitle: {
      en: 'Multilingual guidance for Indian government services',
      kn: 'ಭಾರತೀಯ ಸರ್ಕಾರಿ ಸೇವೆಗಳಿಗೆ ಬಹುಭಾಷಾ ಮಾರ್ಗದರ್ಶಿ',
      hi: 'भारतीय सरकारी सेवाओं के लिए बहुभाषी मार्गदर्शक',
    },
    guidanceNotice: {
      en: 'Independent guidance app — always verify final rules on official .gov.in portals.',
      kn: 'ಸ್ವತಂತ್ರ ಮಾರ್ಗದರ್ಶಿ ಆ್ಯಪ್ — ಅಂತಿಮ ನಿಯಮಗಳನ್ನು ಅಧಿಕೃತ .gov.in ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಖಚಿತಪಡಿಸಿ.',
      hi: 'स्वतंत्र मार्गदर्शक ऐप — अंतिम नियम हमेशा आधिकारिक .gov.in पोर्टल पर जाँचें।',
    },
  },

  nav: {
    home: { en: 'Home', kn: 'ಮುಖಪುಟ', hi: 'होम' },
    services: { en: 'Services', kn: 'ಸೇವೆಗಳು', hi: 'सेवाएँ' },
    schemes: { en: 'Schemes', kn: 'ಯೋಜನೆಗಳು', hi: 'योजनाएँ' },
    voice: { en: 'Sahaya Voice', kn: 'ಸಹಾಯ ಧ್ವನಿ', hi: 'सहाय वॉइस' },
    scan: { en: 'DocScan', kn: 'ದಾಖಲೆ ಸ್ಕ್ಯಾನ್', hi: 'डॉकस्कैन' },
    office: { en: 'Office-Ready', kn: 'ಕಚೇರಿ ಸಿದ್ಧ', hi: 'ऑफिस-रेडी' },
    form: { en: 'Form Helper', kn: 'ಫಾರ್ಮ್ ಸಹಾಯಕ', hi: 'फ़ॉर्म सहायक' },
    copilot: { en: 'Co-Pilot', kn: 'ಸಹ-ಸಹಾಯಕ', hi: 'को-पायलट' },
    insights: { en: 'Research', kn: 'ಸಂಶೋಧನೆ', hi: 'शोध' },
    more: { en: 'More', kn: 'ಇನ್ನಷ್ಟು', hi: 'अधिक' },
    simpleMode: { en: 'Simple Mode', kn: 'ಸರಳ ಮೋಡ್', hi: 'सरल मोड' },
    plainWords: { en: 'Plain Words', kn: 'ಸರಳ ಪದಗಳು', hi: 'आसान शब्द' },
    offlineReady: { en: 'Offline Ready', kn: 'ಆಫ್‌ಲೈನ್ ಸಿದ್ಧ', hi: 'ऑफ़लाइन तैयार' },
    guestMode: { en: 'Guest', kn: 'ಅತಿಥಿ', hi: 'अतिथि' },
    switchLanguage: { en: 'Language', kn: 'ಭಾಷೆ', hi: 'भाषा' },
    activePersona: { en: 'Demo Profile', kn: 'ಮಾದರಿ ಪ್ರೊಫೈಲ್', hi: 'डेमो प्रोफ़ाइल' },
    privacyCenter: { en: 'Privacy & Data', kn: 'ಗೌಪ್ಯತೆ ಮತ್ತು ಡೇಟಾ', hi: 'गोपनीयता व डेटा' },
    trackApps: { en: 'Track', kn: 'ಸ್ಥಿತಿ', hi: 'स्थिति' },
  },

  onboarding: {
    welcomeTitle: {
      en: 'Government paperwork, without the guesswork.',
      kn: 'ಸರ್ಕಾರಿ ದಾಖಲೆ ಕೆಲಸಗಳು, ಯಾವುದೇ ಗೊಂದಲವಿಲ್ಲದೆ.',
      hi: 'सरकारी काग़ज़ी काम, बिना किसी उलझन के।',
    },
    welcomeSubtitle: {
      en: 'Check eligibility, verify documents before you queue, and see official fees clearly — in your language.',
      kn: 'ಸರತಿ ಸಾಲಿನಲ್ಲಿ ನಿಲ್ಲುವ ಮುನ್ನ ಅರ್ಹತೆ ಮತ್ತು ದಾಖಲೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ, ಅಧಿಕೃತ ಶುಲ್ಕವನ್ನು ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ ತಿಳಿಯಿರಿ.',
      hi: 'कतार में लगने से पहले पात्रता और दस्तावेज़ जाँचें, और सरकारी शुल्क साफ़-साफ़ अपनी भाषा में जानें।',
    },
    chooseLanguage: {
      en: 'Choose your language',
      kn: 'ನಿಮ್ಮ ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ',
      hi: 'अपनी भाषा चुनें',
    },
    continueGuest: {
      en: 'Continue as Guest (No Login)',
      kn: 'ಅತಿಥಿಯಾಗಿ ಮುಂದುವರಿಯಿರಿ (ಲಾಗಿನ್ ಬೇಡ)',
      hi: 'अतिथि के रूप में आगे बढ़ें (लॉगिन नहीं)',
    },
    guestHint: {
      en: 'Explore every checklist and tool immediately. Everything stays on this device.',
      kn: 'ಎಲ್ಲಾ ಪಟ್ಟಿ ಮತ್ತು ಸಾಧನಗಳನ್ನು ತಕ್ಷಣ ಬಳಸಿ. ಎಲ್ಲಾ ಮಾಹಿತಿ ನಿಮ್ಮ ಸಾಧನದಲ್ಲೇ ಇರುತ್ತದೆ.',
      hi: 'सभी सूचियाँ और टूल तुरंत इस्तेमाल करें। सारी जानकारी इसी डिवाइस पर रहती है।',
    },
    signInOtp: {
      en: 'Optional: Mobile OTP (Demo)',
      kn: 'ಐಚ್ಛಿಕ: ಮೊಬೈಲ್ OTP (ಮಾದರಿ)',
      hi: 'वैकल्पिक: मोबाइल OTP (डेमो)',
    },
    otpNote: {
      en: 'Simulated OTP for demo — no real SMS is sent and no phone number leaves your browser.',
      kn: 'ಮಾದರಿ OTP ಮಾತ್ರ — ಯಾವುದೇ ನಿಜವಾದ SMS ಕಳುಹಿಸಲಾಗುವುದಿಲ್ಲ.',
      hi: 'यह केवल डेमो OTP है — कोई असली SMS नहीं भेजा जाता।',
    },
    tryPersona: {
      en: 'Or jump in with a real user journey',
      kn: 'ಅಥವಾ ನೈಜ ಬಳಕೆದಾರರ ಮಾದರಿಯೊಂದಿಗೆ ಪ್ರಾರಂಭಿಸಿ',
      hi: 'या किसी असली उपयोगकर्ता यात्रा से शुरू करें',
    },
    skipIntro: {
      en: 'Skip',
      kn: 'ಬಿಟ್ಟುಬಿಡಿ',
      hi: 'छोड़ें',
    },
    getStarted: {
      en: 'Start CivicStep',
      kn: 'ಸಿವಿಕ್‌ಸ್ಟೆಪ್ ಪ್ರಾರಂಭಿಸಿ',
      hi: 'सिविकस्टेप शुरू करें',
    },
    noForcedLoginBadge: {
      en: 'No login required',
      kn: 'ಲಾಗಿನ್ ಅಗತ್ಯವಿಲ್ಲ',
      hi: 'लॉगिन ज़रूरी नहीं',
    },
    phonePlaceholder: {
      en: 'Enter 10-digit mobile number',
      kn: '10 ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ',
      hi: '10 अंकों का मोबाइल नंबर लिखें',
    },
    otpPlaceholder: {
      en: 'Enter 6-digit demo OTP (123456)',
      kn: '6 ಅಂಕಿಯ ಮಾದರಿ OTP ನಮೂದಿಸಿ (123456)',
      hi: '6 अंकों का डेमो OTP लिखें (123456)',
    },
    sendOtp: {
      en: 'Send Demo OTP',
      kn: 'ಮಾದರಿ OTP ಕಳುಹಿಸಿ',
      hi: 'डेमो OTP भेजें',
    },
    verifyOtp: {
      en: 'Verify & Enter',
      kn: 'ಪರಿಶೀಲಿಸಿ ಪ್ರವೇಶಿಸಿ',
      hi: 'जाँचें और आगे बढ़ें',
    },
    haveCoPilotCode: {
      en: 'Have a Co-Pilot helper code?',
      kn: 'ಸಹ-ಸಹಾಯಕ ಕೋಡ್ ಇದೆಯೇ?',
      hi: 'क्या आपके पास को-पायलट कोड है?',
    },
  },

  home: {
    greeting: {
      en: 'What do you need help with today?',
      kn: 'ಇಂದು ನಿಮಗೆ ಯಾವ ಸೇವೆಗೆ ಸಹಾಯ ಬೇಕು?',
      hi: 'आज आपको किस काम में मदद चाहिए?',
    },
    searchPlaceholder: {
      en: 'Search Aadhaar, Income Certificate, Passport, PAN…',
      kn: 'ಆಧಾರ್, ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ, ಪಾಸ್‌ಪೋರ್ಟ್, ಪ್ಯಾನ್ ಹುಡುಕಿ…',
      hi: 'आधार, आय प्रमाण पत्र, पासपोर्ट, पैन खोजें…',
    },
    lifeSituationsTitle: {
      en: 'Start by life situation',
      kn: 'ನಿಮ್ಮ ಅಗತ್ಯದ ಪ್ರಕಾರ ಆರಂಭಿಸಿ',
      hi: 'अपनी ज़रूरत से शुरू करें',
    },
    popularServicesTitle: {
      en: 'Most needed services',
      kn: 'ಹೆಚ್ಚು ಬಳಕೆಯ ಸೇವೆಗಳು',
      hi: 'सबसे ज़रूरी सेवाएँ',
    },
    viewAllServices: {
      en: 'All 9 services',
      kn: 'ಎಲ್ಲಾ 9 ಸೇವೆಗಳು',
      hi: 'सभी 9 सेवाएँ',
    },
    quickToolsTitle: {
      en: 'Prepare in one visit',
      kn: 'ಒಂದೇ ಭೇಟಿಯಲ್ಲಿ ಸಿದ್ಧರಾಗಿ',
      hi: 'एक ही भेंट में तैयारी करें',
    },
    journeyTitle: {
      en: 'Your 5-step civic journey',
      kn: 'ನಿಮ್ಮ 5 ಹಂತದ ಸೇವಾ ಪಯಣ',
      hi: 'आपकी 5-चरणीय नागरिक यात्रा',
    },
    activeApplicationsTitle: {
      en: 'Tracked applications',
      kn: 'ಟ್ರ್ಯಾಕ್ ಮಾಡಿದ ಅರ್ಜಿಗಳು',
      hi: 'ट्रैक किए गए आवेदन',
    },
    personasTitle: {
      en: 'Try a guided persona',
      kn: 'ಮಾರ್ಗದರ್ಶಿತ ಮಾದರಿ ಪ್ರೊಫೈಲ್ ಪ್ರಯತ್ನಿಸಿ',
      hi: 'निर्देशित डेमो प्रोफ़ाइल आज़माएँ',
    },
    personasSubtitle: {
      en: 'See how CivicStep adapts language, Simple Mode, and checklists for different citizens.',
      kn: 'ವಿಭಿನ್ನ ನಾಗರಿಕರಿಗೆ ಸಿವಿಕ್‌ಸ್ಟೆಪ್ ಭಾಷೆ, ಸರಳ ಮೋಡ್ ಮತ್ತು ಪಟ್ಟಿಗಳನ್ನು ಹೇಗೆ ಹೊಂದಿಸುತ್ತದೆ ನೋಡಿ.',
      hi: 'देखें कि सिविकस्टेप अलग-अलग नागरिकों के लिए भाषा, सरल मोड और सूचियाँ कैसे बदलता है।',
    },
    resumeBannerTitle: {
      en: 'Continue where you left off',
      kn: 'ನೀವು ನಿಲ್ಲಿಸಿದಲ್ಲಿಂದ ಮುಂದುವರಿಸಿ',
      hi: 'जहाँ छोड़ा था वहीं से जारी रखें',
    },
    resumeCta: {
      en: 'Resume checklist',
      kn: 'ಪಟ್ಟಿ ಮುಂದುವರಿಸಿ',
      hi: 'सूची जारी रखें',
    },
    surveyBadge: {
      en: 'Based on 132 Bengaluru survey responses',
      kn: 'ಬೆಂಗಳೂರಿನ 132 ಸಮೀಕ್ಷಾ ಪ್ರತಿಕ್ರಿಯೆಗಳ ಆಧಾರದಲ್ಲಿ',
      hi: 'बेंगलुरु की 132 सर्वे प्रतिक्रियाओं पर आधारित',
    },
  },

  stages: {
    find: {
      label: { en: 'Find', kn: 'ಹುಡುಕಿ', hi: 'खोजें' },
      desc: {
        en: 'Discover the right service or scheme',
        kn: 'ಸರಿಯಾದ ಸೇವೆ ಅಥವಾ ಯೋಜನೆ ತಿಳಿಯಿರಿ',
        hi: 'सही सेवा या योजना पहचानें',
      },
    },
    check: {
      label: { en: 'Check', kn: 'ಪರಿಶೀಲಿಸಿ', hi: 'जाँचें' },
      desc: {
        en: 'Confirm eligibility & official rules',
        kn: 'ಅರ್ಹತೆ ಮತ್ತು ಅಧಿಕೃತ ನಿಯಮಗಳನ್ನು ದೃಢೀಕರಿಸಿ',
        hi: 'पात्रता व सरकारी नियम जाँचें',
      },
    },
    prepare: {
      label: { en: 'Prepare', kn: 'ಸಿದ್ಧಗೊಳಿಸಿ', hi: 'तैयार करें' },
      desc: {
        en: 'Scan files & build your folder packet',
        kn: 'ದಾಖಲೆ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ ಫೋಲ್ಡರ್ ಸಿದ್ಧಗೊಳಿಸಿ',
        hi: 'फ़ाइलें जाँचें व फ़ोल्डर पैकेट बनाएँ',
      },
    },
    apply: {
      label: { en: 'Apply', kn: 'ಅರ್ಜಿ ಸಲ್ಲಿಸಿ', hi: 'आवेदन करें' },
      desc: {
        en: 'Fill cleanly or visit with a token',
        kn: 'ಆನ್‌ಲೈನ್ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ ಅಥವಾ ಕಚೇರಿಗೆ ಭೇಟಿ ನೀಡಿ',
        hi: 'ऑनलाइन भरें या केंद्र पर जाएँ',
      },
    },
    track: {
      label: { en: 'Track', kn: 'ಸ್ಥಿತಿ ನೋಡಿ', hi: 'ट्रैक करें' },
      desc: {
        en: 'Follow progress until approved',
        kn: 'ಮಂಜೂರಾತಿ ಸಿಗುವವರೆಗೂ ಸ್ಥಿತಿ ಗಮನಿಸಿ',
        hi: 'मंज़ूरी मिलने तक स्थिति देखें',
      },
    },
  },

  lifeSituations: {
    'need-id': {
      label: { en: 'Need ID Proof', kn: 'ಗುರುತಿನ ಚೀಟಿ ಬೇಕು', hi: 'पहचान पत्र चाहिए' },
      desc: {
        en: 'Aadhaar, PAN, Voter ID',
        kn: 'ಆಧಾರ್, ಪ್ಯಾನ್, ಮತದಾರರ ಚೀಟಿ',
        hi: 'आधार, पैन, वोटर आईडी',
      },
    },
    'student-scholarship': {
      label: { en: 'Student / Scholarship', kn: 'ವಿದ್ಯಾರ್ಥಿ / ವಿದ್ಯಾರ್ಥಿವೇತನ', hi: 'छात्र / छात्रवृत्ति' },
      desc: {
        en: 'Income, Caste, SSP Scholarship',
        kn: 'ಆದಾಯ, ಜಾತಿ, SSP ವಿದ್ಯಾರ್ಥಿವೇತನ',
        hi: 'आय, जाति, SSP छात्रवृत्ति',
      },
    },
    'family-benefits': {
      label: { en: 'Family & Ration', kn: 'ಕುಟುಂಬ ಮತ್ತು ರೇಷನ್', hi: 'परिवार और राशन' },
      desc: {
        en: 'Ration Card, Guarantees, Pensions',
        kn: 'ರೇಷನ್ ಕಾರ್ಡ್, ಗ್ಯಾರಂಟಿ, ಪಿಂಚಣಿ',
        hi: 'राशन कार्ड, योजनाएँ, पेंशन',
      },
    },
    'travel-driving': {
      label: { en: 'Travel & Driving', kn: 'ಪ್ರಯಾಣ ಮತ್ತು ಡ್ರೈವಿಂಗ್', hi: 'यात्रा और ड्राइविंग' },
      desc: {
        en: 'Passport & Driving License',
        kn: 'ಪಾಸ್‌ಪೋರ್ಟ್ ಮತ್ತು ಡ್ರೈವಿಂಗ್ ಲೈಸೆನ್ಸ್',
        hi: 'पासपोर्ट और ड्राइविंग लाइसेंस',
      },
    },
    'senior-support': {
      label: { en: 'Senior Citizen Help', kn: 'ಹಿರಿಯ ನಾಗರಿಕರ ಸಹಾಯ', hi: 'वरिष्ठ नागरिक मदद' },
      desc: {
        en: 'Updates, Pension & Health Card',
        kn: 'ಅಪ್‌ಡೇಟ್, ಪಿಂಚಣಿ ಮತ್ತು ಆರೋಗ್ಯ ಕಾರ್ಡ್',
        hi: 'अपडेट, पेंशन व स्वास्थ्य कार्ड',
      },
    },
    'income-proof': {
      label: { en: 'Certificates', kn: 'ಪ್ರಮಾಣಪತ್ರಗಳು', hi: 'प्रमाण पत्र' },
      desc: {
        en: 'Income & Caste Certificates',
        kn: 'ಆದಾಯ ಮತ್ತು ಜಾತಿ ಪ್ರಮಾಣಪತ್ರಗಳು',
        hi: 'आय और जाति प्रमाण पत्र',
      },
    },
  },

  services: {
    directoryTitle: {
      en: 'Government Services Directory',
      kn: 'ಸರ್ಕಾರಿ ಸೇವೆಗಳ ಪಟ್ಟಿ',
      hi: 'सरकारी सेवा निर्देशिका',
    },
    directorySubtitle: {
      en: 'All 9 most difficult services identified in our Bengaluru citizen survey — verified steps, official fees, and document specs.',
      kn: 'ನಮ್ಮ ಬೆಂಗಳೂರು ಸಮೀಕ್ಷೆಯಲ್ಲಿ ಕಷ್ಟಕರ ಎಂದು ಗುರುತಿಸಲಾದ 9 ಸೇವೆಗಳು — ದೃಢೀಕೃತ ಹಂತಗಳು, ಅಧಿಕೃತ ಶುಲ್ಕ ಮತ್ತು ದಾಖಲೆ ನಿಯಮಗಳು.',
      hi: 'हमारे बेंगलुरु सर्वे में सबसे कठिन पाई गईं 9 सेवाएँ — सत्यापित चरण, सरकारी शुल्क और दस्तावेज़ नियम।',
    },
    filterAll: { en: 'All', kn: 'ಎಲ್ಲಾ', hi: 'सभी' },
    categoryIdentity: { en: 'Identity', kn: 'ಗುರುತು', hi: 'पहचान' },
    categoryCertificates: { en: 'Certificates', kn: 'ಪ್ರಮಾಣಪತ್ರಗಳು', hi: 'प्रमाण पत्र' },
    categoryTravel: { en: 'Travel', kn: 'ಪ್ರಯಾಣ', hi: 'यात्रा' },
    categoryBenefits: { en: 'Benefits', kn: 'ಸೌಲಭ್ಯಗಳು', hi: 'लाभ' },
    categoryEducation: { en: 'Education', kn: 'ಶಿಕ್ಷಣ', hi: 'शिक्षा' },
    surveyDifficulty: { en: 'Difficulty', kn: 'ಕಷ್ಟದ ಮಟ್ಟ', hi: 'कठिनाई' },
    surveyMentions: { en: 'survey mentions', kn: 'ಸಮೀಕ್ಷಾ ಉಲ್ಲೇಖಗಳು', hi: 'सर्वे उल्लेख' },
    onlineAvailable: { en: 'Online available', kn: 'ಆನ್‌ಲೈನ್ ಲಭ್ಯ', hi: 'ऑनलाइन उपलब्ध' },
    officeRequired: { en: 'Office visit needed', kn: 'ಕಚೇರಿ ಭೇಟಿ ಅಗತ್ಯ', hi: 'दफ़्तर जाना ज़रूरी' },
    estimatedMinutes: { en: 'min prep', kn: 'ನಿಮಿಷ ಸಿದ್ಧತೆ', hi: 'मिनट तैयारी' },
    eligibilityHeading: { en: 'Who can apply', kn: 'ಯಾರು ಅರ್ಜಿ ಸಲ್ಲಿಸಬಹುದು', hi: 'कौन आवेदन कर सकता है' },
    documentsHeading: { en: 'Required documents', kn: 'ಅಗತ್ಯವಿರುವ ದಾಖಲೆಗಳು', hi: 'ज़रूरी दस्तावेज़' },
    stepsHeading: { en: 'Step-by-step process', kn: 'ಹಂತ-ಹಂತದ ಪ್ರಕ್ರಿಯೆ', hi: 'चरण-दर-चरण प्रक्रिया' },
    officesHeading: { en: 'Nearby Bengaluru centres', kn: 'ಸಮೀಪದ ಬೆಂಗಳೂರು ಕೇಂದ್ರಗಳು', hi: 'नज़दीकी बेंगलुरु केंद्र' },
    trustHeading: { en: 'Official source & fee guarantee', kn: 'ಅಧಿಕೃತ ಮೂಲ ಮತ್ತು ಶುಲ್ಕ ಖಾತರಿ', hi: 'आधिकारिक स्रोत व शुल्क गारंटी' },
    haveIt: { en: 'I have this', kn: 'ನನ್ನ ಬಳಿ ಇದೆ', hi: 'मेरे पास है' },
    missingIt: { en: 'Missing', kn: 'ಇಲ್ಲ', hi: 'नहीं है' },
    needsFix: { en: 'Needs fix', kn: 'ಸರಿಪಡಿಸಬೇಕು', hi: 'सुधार ज़रूरी' },
    originalRequired: { en: 'Carry original', kn: 'ಮೂಲ ಪ್ರತಿ ತನ್ನಿ', hi: 'मूल प्रति लाएँ' },
    copyAccepted: { en: 'Copy / digital OK', kn: 'ನಕಲು / ಡಿಜಿಟಲ್ ಸಾಕು', hi: 'कॉपी / डिजिटल चलेगा' },
    requiredBadge: { en: 'Required', kn: 'ಕಡ್ಡಾಯ', hi: 'अनिवार्य' },
    optionalBadge: { en: 'Optional', kn: 'ಐಚ್ಛಿಕ', hi: 'वैकल्पिक' },
    whereToGetLabel: { en: 'Where to get it', kn: 'ಎಲ್ಲಿ ಪಡೆಯುವುದು', hi: 'कहाँ से मिलेगा' },
    feeHintLabel: { en: 'Official fee hint', kn: 'ಅಧಿಕೃತ ಶುಲ್ಕ', hi: 'सरकारी शुल्क' },
    openOfficeReady: { en: 'Open Office-Ready Folder', kn: 'ಕಚೇರಿ-ಸಿದ್ಧ ಫೋಲ್ಡರ್ ತೆರೆಯಿರಿ', hi: 'ऑफिस-रेडी फ़ोल्डर खोलें' },
    openDocScan: { en: 'Check files in DocScan', kn: 'ಡಾಕ್‌ಸ್ಕ್ಯಾನ್‌ನಲ್ಲಿ ಪರಿಶೀಲಿಸಿ', hi: 'डॉकस्कैन में जाँचें' },
    openFormHelper: { en: 'Prepare Form Draft', kn: 'ಫಾರ್ಮ್ ಕರಡು ಸಿದ್ಧಗೊಳಿಸಿ', hi: 'फ़ॉर्म ड्राफ़्ट तैयार करें' },
    staleRuleWarning: {
      en: 'Rules marked "Review soon" may have seasonal updates. Please confirm on the official portal before paying or travelling.',
      kn: '"ಶೀಘ್ರ ಪರಿಶೀಲನೆ" ಗುರುತಿನ ನಿಯಮಗಳಲ್ಲಿ ಬದಲಾವಣೆ ಇರಬಹುದು. ಪಾವತಿ ಅಥವಾ ಭೇಟಿಯ ಮುನ್ನ ಅಧಿಕೃತ ಪೋರ್ಟಲ್ ಪರಿಶೀಲಿಸಿ.',
      hi: '"जल्द समीक्षा करें" चिह्नित नियमों में बदलाव हो सकता है। भुगतान या जाने से पहले आधिकारिक पोर्टल जाँचें।',
    },
    glossaryTip: {
      en: 'Tap dotted terms for plain-language explanations',
      kn: 'ಸರಳ ಅರ್ಥಕ್ಕಾಗಿ ಚುಕ್ಕೆ ಗೆರೆಯ ಪದಗಳ ಮೇಲೆ ಟ್ಯಾಪ್ ಮಾಡಿ',
      hi: 'आसान मतलब जानने के लिए बिंदीदार शब्दों पर टैप करें',
    },
    progressLabel: {
      en: 'Checklist progress',
      kn: 'ಪಟ್ಟಿ ಪ್ರಗತಿ',
      hi: 'सूची प्रगति',
    },
  },

  schemes: {
    title: {
      en: 'Scheme Matcher',
      kn: 'ಯೋಜನೆ ಹೊಂದಾಣಿಕೆ',
      hi: 'योजना मैचर',
    },
    subtitle: {
      en: 'Answer 3 quick details to see Karnataka & Central schemes you may qualify for — no login needed.',
      kn: 'ನೀವು ಅರ್ಹರಾಗಬಹುದಾದ ಕರ್ನಾಟಕ ಮತ್ತು ಕೇಂದ್ರ ಯೋಜನೆಗಳನ್ನು ತಿಳಿಯಲು 3 ಸರಳ ಮಾಹಿತಿ ನೀಡಿ.',
      hi: 'आप जिन कर्नाटक और केंद्र योजनाओं के पात्र हो सकते हैं, उन्हें देखने के लिए 3 आसान विवरण चुनें।',
    },
    ageLabel: { en: 'Age', kn: 'ವಯಸ್ಸು', hi: 'उम्र' },
    occupationLabel: { en: 'Occupation', kn: 'ಉದ್ಯೋಗ', hi: 'व्यवसाय' },
    incomeLabel: { en: 'Annual family income', kn: 'ವಾರ್ಷಿಕ ಕುಟುಂಬ ಆದಾಯ', hi: 'वार्षिक पारिवारिक आय' },
    occAll: { en: 'Any / All', kn: 'ಎಲ್ಲಾ', hi: 'कोई भी' },
    occFarmer: { en: 'Farmer', kn: 'ರೈತ', hi: 'किसान' },
    occStudent: { en: 'Student', kn: 'ವಿದ್ಯಾರ್ಥಿ', hi: 'छात्र' },
    occDailyWage: { en: 'Daily Wage / Driver', kn: 'ಕೂಲಿ / ಚಾಲಕ', hi: 'दैनिक मज़दूर / चालक' },
    occSelfEmployed: { en: 'Self-Employed / Vendor', kn: 'ಸ್ವಯಂ ಉದ್ಯೋಗಿ / ವ್ಯಾಪಾರಿ', hi: 'स्वरोज़गार / विक्रेता' },
    occSenior: { en: 'Senior Citizen', kn: 'ಹಿರಿಯ ನಾಗರಿಕ', hi: 'वरिष्ठ नागरिक' },
    occHomemaker: { en: 'Homemaker', kn: 'ಗೃಹಿಣಿ', hi: 'गृहिणी' },
    incBelow1L: { en: 'Below ₹1 Lakh', kn: '₹1 ಲಕ್ಷದ ಒಳಗೆ', hi: '₹1 लाख से कम' },
    inc1L3L: { en: '₹1 Lakh – ₹3 Lakh', kn: '₹1 ಲಕ್ಷ – ₹3 ಲಕ್ಷ', hi: '₹1 लाख – ₹3 लाख' },
    incAbove3L: { en: 'Above ₹3 Lakh', kn: '₹3 ಲಕ್ಷಕ್ಕಿಂತ ಹೆಚ್ಚು', hi: '₹3 लाख से अधिक' },
    matchedCount: { en: 'matching schemes', kn: 'ಹೊಂದುವ ಯೋಜನೆಗಳು', hi: 'मिलती-जुलती योजनाएँ' },
    prepareDocs: { en: 'Prepare required docs', kn: 'ಅಗತ್ಯ ದಾಖಲೆ ಸಿದ್ಧಗೊಳಿಸಿ', hi: 'ज़रूरी दस्तावेज़ तैयार करें' },
    officialPortal: { en: 'Official portal', kn: 'ಅಧಿಕೃತ ಪೋರ್ಟಲ್', hi: 'आधिकारिक पोर्टल' },
    benefitLabel: { en: 'Benefit', kn: 'ಸೌಲಭ್ಯ', hi: 'लाभ' },
    noMatches: {
      en: 'No exact match for these filters. Try widening occupation or income range.',
      kn: 'ಈ ಆಯ್ಕೆಗಳಿಗೆ ನಿಖರ ಹೊಂದಾಣಿಕೆ ಸಿಗಲಿಲ್ಲ. ಉದ್ಯೋಗ ಅಥವಾ ಆದಾಯ ಶ್ರೇಣಿ ಬದಲಾಯಿಸಿ.',
      hi: 'इन विकल्पों से कोई सटीक योजना नहीं मिली। व्यवसाय या आय सीमा बदलकर देखें।',
    },
    resetFilters: { en: 'Reset filters', kn: 'ಫಿಲ್ಟರ್ ಮರುಹೊಂದಿಸಿ', hi: 'फ़िल्टर रीसेट करें' },
    docsNeeded: { en: 'Documents usually needed', kn: 'ಸಾಮಾನ್ಯವಾಗಿ ಬೇಕಾಗುವ ದಾಖಲೆಗಳು', hi: 'आमतौर पर ज़रूरी दस्तावेज़' },
  },

  voice: {
    title: {
      en: 'Sahaya Voice Assist',
      kn: 'ಸಹಾಯ ಧ್ವನಿ ಮಾರ್ಗದರ್ಶಿ',
      hi: 'सहाय वॉइस असिस्ट',
    },
    subtitle: {
      en: 'Ask in English, Kannada, or Hindi by voice or quick chips. Hear calm, step-by-step answers aloud.',
      kn: 'ಇಂಗ್ಲಿಷ್, ಕನ್ನಡ ಅಥವಾ ಹಿಂದಿಯಲ್ಲಿ ಧ್ವನಿ ಮೂಲಕ ಅಥವಾ ಬಟನ್ ಒತ್ತಿ ಕೇಳಿ. ಸ್ಪಷ್ಟ ಉತ್ತರಗಳನ್ನು ಕೇಳಿಸಿಕೊಳ್ಳಿ.',
      hi: 'अंग्रेज़ी, कन्नड़ या हिन्दी में बोलकर या बटन दबाकर पूछें। आसान जवाब सुनें।',
    },
    tapToSpeak: { en: 'Tap to speak', kn: 'ಮಾತನಾಡಲು ಒತ್ತಿ', hi: 'बोलने के लिए दबाएँ' },
    listening: { en: 'Listening…', kn: 'ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದ್ದೇನೆ…', hi: 'सुन रहे हैं…' },
    stopListening: { en: 'Stop listening', kn: 'ಕೇಳುವುದನ್ನು ನಿಲ್ಲಿಸಿ', hi: 'सुनना बंद करें' },
    readAloud: { en: 'Read aloud', kn: 'ಓದಿ ಕೇಳಿಸಿ', hi: 'बोलकर सुनाएँ' },
    stopReading: { en: 'Stop audio', kn: 'ಧ್ವನಿ ನಿಲ್ಲಿಸಿ', hi: 'ऑडियो रोकें' },
    typePlaceholder: {
      en: 'Type your question (e.g. "documents for income certificate")',
      kn: 'ನಿಮ್ಮ ಪ್ರಶ್ನೆ ಟೈಪ್ ಮಾಡಿ (ಉದಾ: "ಆದಾಯ ಪ್ರಮಾಣಪತ್ರಕ್ಕೆ ಏನು ಬೇಕು?")',
      hi: 'अपना सवाल लिखें (जैसे: "आय प्रमाण पत्र के लिए क्या चाहिए?")',
    },
    sendQuestion: { en: 'Ask', kn: 'ಕೇಳಿ', hi: 'पूछें' },
    quickPromptsTitle: { en: 'Try asking', kn: 'ಇದನ್ನು ಕೇಳಿ ನೋಡಿ', hi: 'यह पूछकर देखें' },
    micUnavailable: {
      en: 'Voice microphone is unavailable in this browser. Type your question or tap a quick prompt below.',
      kn: 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಮೈಕ್ ಲಭ್ಯವಿಲ್ಲ. ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ ಅಥವಾ ಸಲಹೆ ಪ್ರಶ್ನೆಯನ್ನು ಆರಿಸಿ.',
      hi: 'इस ब्राउज़र में माइक उपलब्ध नहीं है। नीचे लिखें या सुझाया गया सवाल चुनें।',
    },
    localNotice: {
      en: 'Runs locally on your device — no voice recordings are uploaded to any server.',
      kn: 'ನಿಮ್ಮ ಸಾಧನದಲ್ಲೇ ಕಾರ್ಯನಿರ್ವಹಿಸುತ್ತದೆ — ಯಾವುದೇ ಧ್ವನಿ ರೆಕಾರ್ಡಿಂಗ್ ಸರ್ವರ್‌ಗೆ ಹೋಗುವುದಿಲ್ಲ.',
      hi: 'आपके डिवाइस पर ही चलता है — कोई आवाज़ रिकॉर्डिंग सर्वर पर नहीं भेजी जाती।',
    },
    openRelatedService: { en: 'Open service guide', kn: 'ಸೇವಾ ಮಾರ್ಗದರ್ಶಿ ತೆರೆಯಿರಿ', hi: 'सेवा गाइड खोलें' },
  },

  scan: {
    title: {
      en: 'DocScan Pre-Check',
      kn: 'ಡಾಕ್‌ಸ್ಕ್ಯಾನ್ ಪೂರ್ವ ಪರಿಶೀಲನೆ',
      hi: 'डॉकस्कैन पूर्व जाँच',
    },
    subtitle: {
      en: 'Verify file type, size, and pixel dimensions right inside your browser before uploading to any government portal.',
      kn: 'ಯಾವುದೇ ಸರ್ಕಾರಿ ಪೋರ್ಟಲ್‌ಗೆ ಅಪ್‌ಲೋಡ್ ಮಾಡುವ ಮುನ್ನ ಫೈಲ್ ಪ್ರಕಾರ, ಗಾತ್ರ ಮತ್ತು ಅಳತೆಯನ್ನು ಬ್ರೌಸರ್‌ನಲ್ಲೇ ಪರಿಶೀಲಿಸಿ.',
      hi: 'सरकारी पोर्टल पर अपलोड करने से पहले फ़ाइल प्रकार, साइज़ और माप इसी ब्राउज़र में जाँचें।',
    },
    selectService: { en: 'Select service', kn: 'ಸೇವೆ ಆಯ್ಕೆಮಾಡಿ', hi: 'सेवा चुनें' },
    privacyBanner: {
      en: 'Zero-upload guarantee: files are inspected strictly in your browser memory. Nothing leaves your device.',
      kn: 'ಶೂನ್ಯ-ಅಪ್‌ಲೋಡ್ ಖಾತರಿ: ಫೈಲ್‌ಗಳು ನಿಮ್ಮ ಬ್ರೌಸರ್‌ನಲ್ಲೇ ಪರಿಶೀಲಿಸಲ್ಪಡುತ್ತವೆ. ಏನೂ ಹೊರಗೆ ಹೋಗುವುದಿಲ್ಲ.',
      hi: 'ज़ीरो-अपलोड गारंटी: फ़ाइलें केवल आपके ब्राउज़र में जाँची जाती हैं। कुछ भी बाहर नहीं भेजा जाता।',
    },
    uploadFile: { en: 'Check a file', kn: 'ಫೈಲ್ ಪರಿಶೀಲಿಸಿ', hi: 'फ़ाइल जाँचें' },
    runSampleCheck: { en: 'Try sample check', kn: 'ಮಾದರಿ ಪರಿಶೀಲನೆ ಮಾಡಿ', hi: 'डेमो जाँच करें' },
    statusPass: { en: 'Looks ready', kn: 'ಸಿದ್ಧವಾಗಿದೆ', hi: 'तैयार है' },
    statusWarn: { en: 'Needs attention', kn: 'ಗಮನ ಅಗತ್ಯ', hi: 'ध्यान चाहिए' },
    statusMissing: { en: 'Not checked yet', kn: 'ಇನ್ನೂ ಪರಿಶೀಲಿಸಿಲ್ಲ', hi: 'अभी जाँचा नहीं गया' },
    expiryWarning: { en: 'Check expiry / validity date', kn: 'ಮಾನ್ಯತಾ ದಿನಾಂಕ ಪರಿಶೀಲಿಸಿ', hi: 'वैधता तिथि जाँचें' },
    saveToChecklist: { en: 'Saved to your checklist', kn: 'ನಿಮ್ಮ ಪಟ್ಟಿಯಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ', hi: 'आपकी सूची में सहेजा गया' },
    maxLabel: { en: 'Max size', kn: 'ಗರಿಷ್ಠ ಗಾತ್ರ', hi: 'अधिकतम साइज़' },
    formatsLabel: { en: 'Accepted', kn: 'ಸ್ವೀಕಾರಾರ್ಹ', hi: 'स्वीकृत' },
    dimensionsLabel: { en: 'Dimensions', kn: 'ಅಳತೆ', hi: 'माप' },
    clearResult: { en: 'Remove check', kn: 'ತೆಗೆದುಹಾಕಿ', hi: 'हटाएँ' },
    sampleTag: { en: 'Simulated demo check', kn: 'ಮಾದರಿ ಪರಿಶೀಲನೆ', hi: 'डेमो जाँच' },
    realTag: { en: 'Real local file check', kn: 'ನಿಜವಾದ ಸ್ಥಳೀಯ ಪರಿಶೀಲನೆ', hi: 'असली स्थानीय जाँच' },
  },

  office: {
    title: {
      en: 'Office-Ready Folder & Verification',
      kn: 'ಕಚೇರಿ-ಸಿದ್ಧ ಫೋಲ್ಡರ್ ಮತ್ತು ದೃಢೀಕರಣ',
      hi: 'ऑफिस-रेडी फ़ोल्डर व सत्यापन',
    },
    subtitle: {
      en: 'Walk in once with the exact folder order, fee expectation, and printed checklist.',
      kn: 'ಸರಿಯಾದ ಫೋಲ್ಡರ್ ಕ್ರಮ, ಅಧಿಕೃತ ಶುಲ್ಕ ಮತ್ತು ಮುದ್ರಿತ ಪಟ್ಟಿಯೊಂದಿಗೆ ಒಂದೇ ಬಾರಿ ಕಚೇರಿಗೆ ಭೇಟಿ ನೀಡಿ.',
      hi: 'सही फ़ोल्डर क्रम, सरकारी शुल्क और प्रिंट की गई सूची के साथ एक ही बार दफ़्तर जाएँ।',
    },
    readinessScore: { en: 'Readiness', kn: 'ಸಿದ್ಧತೆ', hi: 'तैयारी' },
    allReadyMsg: {
      en: 'You are ready for one-visit submission!',
      kn: 'ಒಂದೇ ಭೇಟಿಯಲ್ಲಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಲು ನೀವು ಸಿದ್ಧರಾಗಿದ್ದೀರಿ!',
      hi: 'आप एक ही भेंट में आवेदन के लिए तैयार हैं!',
    },
    missingMsg: {
      en: 'Complete the missing items below before travelling to the centre.',
      kn: 'ಕೇಂದ್ರಕ್ಕೆ ಹೊರಡುವ ಮುನ್ನ ಕೆಳಗಿನ ಬಾಕಿ ದಾಖಲೆಗಳನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ.',
      hi: 'केंद्र जाने से पहले नीचे छूटे दस्तावेज़ पूरे करें।',
    },
    printPacket: { en: 'Print Office-Ready Packet', kn: 'ಕಚೇರಿ ಪ್ಯಾಕೆಟ್ ಮುದ್ರಿಸಿ', hi: 'ऑफिस पैकेट प्रिंट करें' },
    folderOrder: { en: 'Physical folder order', kn: 'ಫೋಲ್ಡರ್ ಜೋಡಣೆ ಕ್ರಮ', hi: 'फ़ोल्डर लगाने का क्रम' },
    centresTitle: { en: 'Suggested Bengaluru centres', kn: 'ಸೂಚಿಸಲಾದ ಬೆಂಗಳೂರು ಕೇಂದ್ರಗಳು', hi: 'सुझाए गए बेंगलुरु केंद्र' },
    tokenSupported: { en: 'Online token supported', kn: 'ಆನ್‌ಲೈನ್ ಟೋಕನ್ ಲಭ್ಯ', hi: 'ऑनलाइन टोकन उपलब्ध' },
    walkInOnly: { en: 'Walk-in counter', kn: 'ನೇರ ಕೌಂಟರ್ ಭೇಟಿ', hi: 'सीधा काउंटर' },
    bestTimeLabel: { en: 'Best time to visit', kn: 'ಭೇಟಿ ನೀಡಲು ಉತ್ತಮ ಸಮಯ', hi: 'जाने का सबसे अच्छा समय' },
    openMaps: { en: 'Open Maps', kn: 'ಮ್ಯಾಪ್ಸ್ ತೆರೆಯಿರಿ', hi: 'मैप्स खोलें' },
    bribeShieldTitle: { en: 'Zero unofficial fee safeguard', kn: 'ಅನಧಿಕೃತ ಶುಲ್ಕ ರಕ್ಷಣೆ', hi: 'अवैध शुल्क सुरक्षा' },
    antiCorruptionNote: {
      en: 'Pay only the official receipted fee shown above. Ask for a printed acknowledgement slip with your application number.',
      kn: 'ಮೇಲೆ ತೋರಿಸಿದ ಅಧಿಕೃತ ರಸೀದಿ ಶುಲ್ಕವನ್ನು ಮಾತ್ರ ಪಾವತಿಸಿ. ಅರ್ಜಿ ಸಂಖ್ಯೆಯಿರುವ ಮುದ್ರಿತ ರಸೀದಿ ಕೇಳಿ ಪಡೆಯಿರಿ.',
      hi: 'ऊपर दिखाया गया सरकारी रसीद शुल्क ही दें। आवेदन संख्या वाली प्रिंट की गई पावती पर्ची ज़रूर लें।',
    },
    missingFixTitle: { en: 'Still missing or needs fix', kn: 'ಬಾಕಿ ಅಥವಾ ಸರಿಪಡಿಸಬೇಕಾದವು', hi: 'बाकी या सुधार योग्य' },
    readyDocsTitle: { en: 'Packed & verified', kn: 'ಸಿದ್ಧ ಮತ್ತು ದೃಢೀಕೃತ', hi: 'पैक व जाँचे गए' },
  },

  form: {
    title: {
      en: 'Form Helper & Draft Saver',
      kn: 'ಫಾರ್ಮ್ ಸಹಾಯಕ ಮತ್ತು ಕರಡು ಉಳಿಕೆ',
      hi: 'फ़ॉर्म सहायक व ड्राफ़्ट सेवर',
    },
    subtitle: {
      en: 'Prepare details in calm steps before opening the official portal. Copy any field cleanly with one tap.',
      kn: 'ಅಧಿಕೃತ ಪೋರ್ಟಲ್ ತೆರೆಯುವ ಮುನ್ನ ವಿವರಗಳನ್ನು ಶಾಂತವಾಗಿ ಸಿದ್ಧಗೊಳಿಸಿ. ಒಂದೇ ಟ್ಯಾಪ್‌ನಲ್ಲಿ ಕಾಪಿ ಮಾಡಿ.',
      hi: 'आधिकारिक पोर्टल खोलने से पहले विवरण आराम से भरें। एक टैप में कोई भी जानकारी कॉपी करें।',
    },
    autoSaved: { en: 'Saved on device', kn: 'ಸಾಧನದಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ', hi: 'डिवाइस पर सहेजा गया' },
    copyField: { en: 'Copy', kn: 'ಕಾಪಿ', hi: 'कॉपी' },
    copied: { en: 'Copied', kn: 'ಕಾಪಿ ಆಯಿತು', hi: 'कॉपी हुआ' },
    copySummary: { en: 'Copy full summary', kn: 'ಪೂರ್ಣ ಸಾರಾಂಶ ಕಾಪಿ', hi: 'पूरा सारांश कॉपी' },
    clearDraft: { en: 'Clear draft', kn: 'ಕರಡು ಅಳಿಸಿ', hi: 'ड्राफ़्ट साफ़ करें' },
    openPortal: { en: 'Open official portal', kn: 'ಅಧಿಕೃತ ಪೋರ್ಟಲ್ ತೆರೆಯಿರಿ', hi: 'आधिकारिक पोर्टल खोलें' },
    fullName: { en: 'Full name (as on Aadhaar)', kn: 'ಪೂರ್ಣ ಹೆಸರು (ಆಧಾರ್ ಪ್ರಕಾರ)', hi: 'पूरा नाम (आधार के अनुसार)' },
    age: { en: 'Age', kn: 'ವಯಸ್ಸು', hi: 'उम्र' },
    occupation: { en: 'Occupation', kn: 'ಉದ್ಯೋಗ', hi: 'व्यवसाय' },
    villageOrArea: { en: 'Area / Locality / Village', kn: 'ಪ್ರದೇಶ / ಬಡಾವಣೆ / ಗ್ರಾಮ', hi: 'इलाका / मोहल्ला / गाँव' },
    district: { en: 'District', kn: 'ಜಿಲ್ಲೆ', hi: 'ज़िला' },
    annualIncome: { en: 'Annual family income (₹)', kn: 'ವಾರ್ಷಿಕ ಕುಟುಂಬ ಆದಾಯ (₹)', hi: 'वार्षिक पारिवारिक आय (₹)' },
    rationCardNo: { en: 'Ration card number (optional)', kn: 'ರೇಷನ್ ಕಾರ್ಡ್ ಸಂಖ್ಯೆ (ಐಚ್ಛಿಕ)', hi: 'राशन कार्ड नंबर (वैकल्पिक)' },
    phone: { en: 'Mobile number linked to Aadhaar', kn: 'ಆಧಾರ್‌ಗೆ ಲಿಂಕ್ ಆದ ಮೊಬೈಲ್', hi: 'आधार से जुड़ा मोबाइल नंबर' },
    notes: { en: 'Reminders / RD or acknowledgement no.', kn: 'ಜ್ಞಾಪನೆಗಳು / RD ಅಥವಾ ಅರ್ಜಿ ಸಂಖ್ಯೆ', hi: 'रिमाइंडर / RD या आवेदन संख्या' },
    localWarning: {
      en: 'Tip: Drafts stay purely in your browser storage. Never share passwords or OTPs with anyone.',
      kn: 'ಸಲಹೆ: ಕರಡುಗಳು ನಿಮ್ಮ ಬ್ರೌಸರ್‌ನಲ್ಲೇ ಉಳಿಯುತ್ತವೆ. ಪಾಸ್‌ವರ್ಡ್ ಅಥವಾ OTP ಅನ್ನು ಯಾರೊಂದಿಗೂ ಹಂಚಿಕೊಳ್ಳಬೇಡಿ.',
      hi: 'सुझाव: ड्राफ़्ट केवल आपके ब्राउज़र में रहते हैं। पासवर्ड या OTP किसी से साझा न करें।',
    },
    validationMismatch: {
      en: 'Use the exact spelling from Aadhaar to avoid rejection at verification.',
      kn: 'ತಿರಸ್ಕಾರ ತಪ್ಪಿಸಲು ಆಧಾರ್‌ನಲ್ಲಿರುವ ನಿಖರ ಅಕ್ಷರಗಳನ್ನೇ ಬಳಸಿ.',
      hi: 'अस्वीकृति से बचने के लिए आधार वाली सही वर्तनी ही लिखें।',
    },
  },

  copilot: {
    title: {
      en: 'Trusted Co-Pilot Access',
      kn: 'ವಿಶ್ವಾಸಾರ್ಹ ಸಹ-ಸಹಾಯಕ ಪ್ರವೇಶ',
      hi: 'विश्वसनीय को-पायलट पहुँच',
    },
    subtitle: {
      en: 'Let a family member, CSC agent, or community helper assist you safely — with expiring tokens and zero password sharing.',
      kn: 'ಕುಟುಂಬ ಸದಸ್ಯರು ಅಥವಾ CSC ಸಹಾಯಕರು ಸುರಕ್ಷಿತವಾಗಿ ಸಹಾಯ ಮಾಡಲು ಅವಕಾಶ ನೀಡಿ — ಸಮಯ-ಮಿತಿಯ ಟೋಕನ್‌ನೊಂದಿಗೆ, ಪಾಸ್‌ವರ್ಡ್ ಹಂಚಿಕೊಳ್ಳದೆ.',
      hi: 'परिवारजन या CSC सहायक को सुरक्षित मदद करने दें — सीमित समय वाले टोकन से, बिना पासवर्ड साझा किए।',
    },
    createTitle: { en: 'Create helper token', kn: 'ಸಹಾಯಕ ಟೋಕನ್ ರಚಿಸಿ', hi: 'सहायक टोकन बनाएँ' },
    helperName: { en: 'Helper name', kn: 'ಸಹಾಯಕರ ಹೆಸರು', hi: 'सहायक का नाम' },
    relationship: { en: 'Relationship', kn: 'ಸಂಬಂಧ', hi: 'संबंध' },
    relRelative: { en: 'Family / Relative', kn: 'ಕುಟುಂಬ / ಸಂಬಂಧಿಕರು', hi: 'परिवार / रिश्तेदार' },
    relCsc: { en: 'CSC / Bengaluru One Agent', kn: 'CSC / ಬೆಂಗಳೂರು ಒನ್ ಸಹಾಯಕ', hi: 'CSC / बेंगलुरु वन सहायक' },
    relField: { en: 'Community Field Worker', kn: 'ಸಮುದಾಯ ಕಾರ್ಯಕರ್ತ', hi: 'सामुदायिक कार्यकर्ता' },
    duration: { en: 'Auto-expires after', kn: 'ಸ್ವಯಂ ಮುಕ್ತಾಯ ಸಮಯ', hi: 'अपने-आप समाप्त होगा' },
    dur1h: { en: '1 hour', kn: '1 ಗಂಟೆ', hi: '1 घंटा' },
    dur24h: { en: '24 hours', kn: '24 ಗಂಟೆ', hi: '24 घंटे' },
    dur7d: { en: '7 days', kn: '7 ದಿನ', hi: '7 दिन' },
    permissions: { en: 'Allowed permissions', kn: 'ಅನುಮತಿಸಿದ ಪ್ರವೇಶ', hi: 'दी गई अनुमतियाँ' },
    permChecklist: { en: 'View document checklist status', kn: 'ದಾಖಲೆ ಪಟ್ಟಿ ಸ್ಥಿತಿ ನೋಡಿ', hi: 'दस्तावेज़ सूची स्थिति देखें' },
    permForms: { en: 'Help prepare form drafts', kn: 'ಫಾರ್ಮ್ ಕರಡು ಸಿದ್ಧಪಡಿಸಲು ಸಹಾಯ', hi: 'फ़ॉर्म ड्राफ़्ट भरने में मदद' },
    permMeta: { en: 'View file readiness metadata only (no images)', kn: 'ಫೈಲ್ ಸ್ಥಿತಿ ಮಾತ್ರ (ಚಿತ್ರಗಳಿಲ್ಲ)', hi: 'केवल फ़ाइल स्थिति (फ़ोटो नहीं)' },
    generateToken: { en: 'Generate Access Token', kn: 'ಪ್ರವೇಶ ಟೋಕನ್ ರಚಿಸಿ', hi: 'एक्सेस टोकन बनाएँ' },
    revokeToken: { en: 'Revoke immediately', kn: 'ತಕ್ಷಣ ರದ್ದುಗೊಳಿಸಿ', hi: 'तुरंत रद्द करें' },
    activeTokens: { en: 'Active & past tokens', kn: 'ಸಕ್ರಿಯ ಮತ್ತು ಹಳೆಯ ಟೋಕನ್‌ಗಳು', hi: 'सक्रिय व पुराने टोकन' },
    revokedBadge: { en: 'Revoked', kn: 'ರದ್ದುಗೊಂಡಿದೆ', hi: 'रद्द' },
    expiredBadge: { en: 'Expired', kn: 'ಮುಕ್ತಾಯವಾಗಿದೆ', hi: 'समाप्त' },
    activeBadge: { en: 'Active', kn: 'ಸಕ್ರಿಯ', hi: 'सक्रिय' },
    accessLogTitle: { en: 'Activity log', kn: 'ಚಟುವಟಿಕೆ ದಾಖಲೆ', hi: 'गतिविधि लॉग' },
    neverShareOtp: {
      en: 'Safety rule: CivicStep Co-Pilot NEVER asks for your Aadhaar OTP, bank PIN, or portal password.',
      kn: 'ಸುರಕ್ಷತಾ ನಿಯಮ: ಸಿವಿಕ್‌ಸ್ಟೆಪ್ ಸಹ-ಸಹಾಯಕ ಎಂದಿಗೂ ನಿಮ್ಮ ಆಧಾರ್ OTP, ಬ್ಯಾಂಕ್ PIN ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್ ಕೇಳುವುದಿಲ್ಲ.',
      hi: 'सुरक्षा नियम: सिविकस्टेप को-पायलट कभी भी आपका आधार OTP, बैंक PIN या पोर्टल पासवर्ड नहीं माँगता।',
    },
    demoHelperNote: {
      en: 'Tokens are stored locally for this interactive demo and clearly simulate revocable delegated access.',
      kn: 'ಈ ಮಾದರಿ ಪ್ರದರ್ಶನದಲ್ಲಿ ಟೋಕನ್‌ಗಳು ನಿಮ್ಮ ಸಾಧನದಲ್ಲೇ ಉಳಿಯುತ್ತವೆ.',
      hi: 'इस डेमो में टोकन आपके डिवाइस पर ही सुरक्षित रहते हैं।',
    },
  },

  privacy: {
    title: { en: 'Privacy & Local Data Center', kn: 'ಗೌಪ್ಯತೆ ಮತ್ತು ಸ್ಥಳೀಯ ಡೇಟಾ', hi: 'गोपनीयता व स्थानीय डेटा' },
    subtitle: {
      en: 'Everything in CivicStep stays on your device. No backend server, no hidden trackers, no forced account.',
      kn: 'ಸಿವಿಕ್‌ಸ್ಟೆಪ್‌ನ ಎಲ್ಲಾ ಮಾಹಿತಿ ನಿಮ್ಮ ಸಾಧನದಲ್ಲೇ ಇರುತ್ತದೆ. ಯಾವುದೇ ಗುಪ್ತ ಟ್ರ್ಯಾಕಿಂಗ್ ಇಲ್ಲ.',
      hi: 'सिविकस्टेप की सारी जानकारी इसी डिवाइस पर रहती है। कोई छिपा ट्रैकर नहीं।',
    },
    localOnlyGuarantee: {
      en: 'Zero cloud storage — checklists, form drafts, and Co-Pilot tokens live only in browser localStorage.',
      kn: 'ಕ್ಲೌಡ್ ಸಂಗ್ರಹವಿಲ್ಲ — ಪಟ್ಟಿಗಳು, ಫಾರ್ಮ್ ಕರಡು ಮತ್ತು ಟೋಕನ್‌ಗಳು ಬ್ರೌಸರ್‌ನಲ್ಲೇ ಇರುತ್ತವೆ.',
      hi: 'क्लाउड स्टोरेज नहीं — सूचियाँ, ड्राफ़्ट और टोकन केवल ब्राउज़र में रहते हैं।',
    },
    clearAllData: { en: 'Clear all local data', kn: 'ಎಲ್ಲಾ ಸ್ಥಳೀಯ ಡೇಟಾ ಅಳಿಸಿ', hi: 'सारा स्थानीय डेटा मिटाएँ' },
    clearedConfirm: { en: 'All CivicStep local data cleared.', kn: 'ಎಲ್ಲಾ ಸ್ಥಳೀಯ ಡೇಟಾ ಅಳಿಸಲಾಗಿದೆ.', hi: 'सारा स्थानीय डेटा मिटा दिया गया।' },
    dataItemsLabel: { en: 'Stored on this device', kn: 'ಈ ಸಾಧನದಲ್ಲಿ ಉಳಿಸಿರುವುದು', hi: 'इस डिवाइस पर सहेजा गया' },
  },

  offline: {
    bannerTitle: { en: 'You are offline', kn: 'ನೀವು ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿದ್ದೀರಿ', hi: 'आप ऑफ़लाइन हैं' },
    bannerBody: {
      en: 'Saved checklists, service guides, glossary, and your Office-Ready folder continue working normally.',
      kn: 'ಉಳಿಸಿದ ಪಟ್ಟಿಗಳು, ಸೇವಾ ಮಾರ್ಗದರ್ಶಿ ಮತ್ತು ಕಚೇರಿ-ಸಿದ್ಧ ಫೋಲ್ಡರ್ ಎಂದಿನಂತೆ ಕೆಲಸ ಮಾಡುತ್ತವೆ.',
      hi: 'सहेजी गई सूचियाँ, सेवा गाइड और ऑफिस-रेडी फ़ोल्डर सामान्य रूप से काम करते रहेंगे।',
    },
    cachedReady: { en: 'Offline copy ready', kn: 'ಆಫ್‌ಲೈನ್ ಪ್ರತಿ ಸಿದ್ಧ', hi: 'ऑफ़लाइन कॉपी तैयार' },
  },

  insights: {
    title: {
      en: 'Design Thinking Research & Impact',
      kn: 'ಡಿಸೈನ್ ಥಿಂಕಿಂಗ್ ಸಂಶೋಧನೆ ಮತ್ತು ಪ್ರಭಾವ',
      hi: 'डिज़ाइन थिंकिंग शोध व प्रभाव',
    },
    subtitle: {
      en: 'BMSCE Bengaluru field research (132 survey responses, 30 problem narratives, 3 personas, and Phase 5 usability redesigns).',
      kn: 'BMSCE ಬೆಂಗಳೂರು ಕ್ಷೇತ್ರ ಸಂಶೋಧನೆ (132 ಸಮೀಕ್ಷಾ ಪ್ರತಿಕ್ರಿಯೆಗಳು, 30 ಸಮಸ್ಯೆ ವಿವರಗಳು, 3 ಮಾದರಿ ವ್ಯಕ್ತಿಗಳು ಮತ್ತು ಹಂತ 5 ಸುಧಾರಣೆಗಳು).',
      hi: 'BMSCE बेंगलुरु फ़ील्ड शोध (132 सर्वे प्रतिक्रियाएँ, 30 समस्या विवरण, 3 प्रोफ़ाइल और चरण 5 सुधार)।',
    },
    tabOverview: { en: 'Survey Data', kn: 'ಸಮೀಕ್ಷಾ ಡೇಟಾ', hi: 'सर्वे डेटा' },
    tabEmpathy: { en: 'Empathy & POV', kn: 'ಸಹಾನುಭೂತಿ & POV', hi: 'एम्पैथी व POV' },
    tabRootCause: { en: 'Fishbone & Affinity', kn: 'ಮೂಲ ಕಾರಣ ವಿಶ್ಲೇಷಣೆ', hi: 'फ़िशबोन व एफ़िनिटी' },
    tabUsability: { en: 'Phase 5 Redesigns', kn: 'ಹಂತ 5 ಸುಧಾರಣೆಗಳು', hi: 'चरण 5 सुधार' },
    tabTeam: { en: 'Team & Credits', kn: 'ತಂಡ ಮತ್ತು ಮಾಹಿತಿ', hi: 'टीम व परिचय' },
    keptLabel: { en: '5 Strengths Kept', kn: 'ಉಳಿಸಿಕೊಂಡ 5 ಅಂಶಗಳು', hi: 'बरकरार 5 ख़ूबियाँ' },
    fixedLabel: { en: '5 Limitations Fixed', kn: 'ಸರಿಪಡಿಸಿದ 5 ಮಿತಿಗಳು', hi: 'सुधारी गईं 5 कमियाँ' },
  },

  common: {
    back: { en: 'Back', kn: 'ಹಿಂದೆ', hi: 'वापस' },
    close: { en: 'Close', kn: 'ಮುಚ್ಚಿ', hi: 'बंद करें' },
    open: { en: 'Open', kn: 'ತೆರೆಯಿರಿ', hi: 'खोलें' },
    save: { en: 'Save', kn: 'ಉಳಿಸಿ', hi: 'सहेजें' },
    cancel: { en: 'Cancel', kn: 'ರದ್ದು', hi: 'रद्द करें' },
    reset: { en: 'Reset', kn: 'ಮರುಹೊಂದಿಸಿ', hi: 'रीसेट' },
    viewGuide: { en: 'View guide', kn: 'ಮಾರ್ಗದರ್ಶಿ ನೋಡಿ', hi: 'गाइड देखें' },
    lastVerified: { en: 'Last verified', kn: 'ಕೊನೆಯ ಪರಿಶೀಲನೆ', hi: 'अंतिम सत्यापन' },
    officialFee: { en: 'Official fee', kn: 'ಅಧಿಕೃತ ಶುಲ್ಕ', hi: 'सरकारी शुल्क' },
    processingTime: { en: 'Processing time', kn: 'ಪ್ರಕ್ರಿಯೆ ಸಮಯ', hi: 'समय अवधि' },
    helpline: { en: 'Grievance helpline', kn: 'ದೂರು ಸಹಾಯವಾಣಿ', hi: 'शिकायत हेल्पलाइन' },
    fresh: { en: 'Verified', kn: 'ದೃಢೀಕೃತ', hi: 'सत्यापित' },
    reviewSoon: { en: 'Review soon', kn: 'ಶೀಘ್ರ ಪರಿಶೀಲನೆ', hi: 'जल्द समीक्षा' },
    free: { en: 'Free', kn: 'ಉಚಿತ', hi: 'निःशुल्क' },
    stageSubmitted: { en: 'Submitted', kn: 'ಸಲ್ಲಿಸಲಾಗಿದೆ', hi: 'जमा' },
    stageVerification: { en: 'Verification', kn: 'ಪರಿಶೀಲನೆ', hi: 'सत्यापन' },
    stageApproval: { en: 'Approval', kn: 'ಮಂಜೂರಾತಿ', hi: 'मंज़ूरी' },
    stageReady: { en: 'Ready', kn: 'ಸಿದ್ಧವಾಗಿದೆ', hi: 'तैयार' },
    expectedBy: { en: 'Expected by', kn: 'ನಿರೀಕ್ಷಿತ ದಿನಾಂಕ', hi: 'अपेक्षित तिथि' },
    referenceNo: { en: 'Ref / Ack No.', kn: 'ಉಲ್ಲೇಖ ಸಂಖ್ಯೆ', hi: 'संदर्भ संख्या' },
  },
} as const;

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    key: 'self-attested',
    term: {
      en: 'Self-Attested',
      kn: 'ಸ್ವಯಂ-ದೃಢೀಕೃತ',
      hi: 'स्व-सत्यापित (सेल्फ़ अटेस्टेड)',
    },
    plain: {
      en: 'Write "Self-attested", sign your name, and add the date on a photocopy. You do NOT need a lawyer or officer stamp.',
      kn: 'ಜೆರಾಕ್ಸ್ ಪ್ರತಿಯ ಮೇಲೆ "ಸ್ವಯಂ-ದೃಢೀಕೃತ" ಎಂದು ಬರೆದು ನಿಮ್ಮ ಸಹಿ ಮತ್ತು ದಿನಾಂಕ ಹಾಕಿದರೆ ಸಾಕು. ಅಧಿಕಾರಿ ಸ್ಟ್ಯಾಂಪ್ ಅಗತ್ಯವಿಲ್ಲ.',
      hi: 'फ़ोटोकॉपी पर "स्व-सत्यापित" लिखकर अपने हस्ताक्षर और तारीख़ डाल दें। किसी वकील या अधिकारी की मुहर ज़रूरी नहीं है।',
    },
    example: {
      en: 'Sign across the blank corner of your Aadhaar copy with today’s date.',
      kn: 'ಆಧಾರ್ ಜೆರಾಕ್ಸ್‌ನ ಖಾಲಿ ಮೂಲೆಯಲ್ಲಿ ಇಂದಿನ ದಿನಾಂಕದೊಂದಿಗೆ ಸಹಿ ಮಾಡಿ.',
      hi: 'आधार की फ़ोटोकॉपी के खाली कोने पर आज की तारीख़ के साथ साइन करें।',
    },
  },
  {
    key: 'domicile',
    term: {
      en: 'Domicile',
      kn: 'ಸ್ಥಳೀಯ ನಿವಾಸಿ (ಡೊಮಿಸೈಲ್)',
      hi: 'मूल निवासी (डोमिसाइल)',
    },
    plain: {
      en: 'Official proof that you permanently live in a state (like Karnataka) for a set number of years.',
      kn: 'ನೀವು ಹಲವು ವರ್ಷಗಳಿಂದ ಕರ್ನಾಟಕದಲ್ಲಿ ಶಾಶ್ವತವಾಗಿ ವಾಸಿಸುತ್ತಿದ್ದೀರಿ ಎಂದು ದೃಢೀಕರಿಸುವ ಸರ್ಕಾರಿ ದಾಖಲೆ.',
      hi: 'यह सरकारी सबूत कि आप कई वर्षों से किसी राज्य (जैसे कर्नाटक) के स्थायी निवासी हैं।',
    },
    example: {
      en: 'Often needed for state scholarships and government job quotas.',
      kn: 'ರಾಜ್ಯ ವಿದ್ಯಾರ್ಥಿವೇತನ ಮತ್ತು ಸರ್ಕಾರಿ ಉದ್ಯೋಗಗಳಿಗೆ ಇದು ಬೇಕಾಗುತ್ತದೆ.',
      hi: 'राज्य छात्रवृत्ति और सरकारी नौकरियों में इसकी ज़रूरत पड़ती है।',
    },
  },
  {
    key: 'affidavit',
    term: {
      en: 'Affidavit',
      kn: 'ಪ್ರಮಾಣ ಪತ್ರ (ಅಫಿಡವಿಟ್)',
      hi: 'शपथ पत्र (एफ़िडेविट)',
    },
    plain: {
      en: 'A written promise printed on stamp paper where you swear a fact is true, signed in front of a notary.',
      kn: 'ಒಂದು ಮಾಹಿತಿ ಸತ್ಯವೆಂದು ಸ್ಟ್ಯಾಂಪ್ ಪೇಪರ್ ಮೇಲೆ ನೋಟರಿ ಮುಂದೆ ಸಹಿ ಮಾಡಿ ನೀಡುವ ಲಿಖಿತ ಘೋಷಣೆ.',
      hi: 'स्टाम्प पेपर पर लिखा बयान जिसे नोटरी के सामने साइन कर आप सच मानते हैं।',
    },
    example: {
      en: 'Used if you have no salary slip or need to fix a name spelling mismatch.',
      kn: 'ಸಂಬಳ ರಸೀದಿ ಇಲ್ಲದಿದ್ದರೆ ಅಥವಾ ಹೆಸರಿನ ಅಕ್ಷರ ವ್ಯತ್ಯಾಸವಿದ್ದರೆ ಬಳಸುತ್ತಾರೆ.',
      hi: 'सैलरी स्लिप न होने या नाम की वर्तनी अलग होने पर काम आता है।',
    },
  },
  {
    key: 'gazetted-officer',
    term: {
      en: 'Gazetted Officer',
      kn: 'ಗೆಜೆಟೆಡ್ ಅಧಿಕಾರಿ',
      hi: 'राजपत्रित अधिकारी (गज़ेटेड ऑफ़िसर)',
    },
    plain: {
      en: 'A senior government officer (like a Govt Doctor, Principal, or IAS/KAS officer) authorized to sign and stamp identity copies.',
      kn: 'ಸರ್ಕಾರಿ ವೈದ್ಯರು, ಪ್ರಾಂಶುಪಾಲರು ಅಥವಾ ಹಿರಿಯ ಸರ್ಕಾರಿ ಅಧಿಕಾರಿ — ಇವರು ನಿಮ್ಮ ಪ್ರತಿಗಳನ್ನು ಸಹಿ ಮಾಡಿ ದೃಢೀಕರಿಸಬಹುದು.',
      hi: 'वरिष्ठ सरकारी अधिकारी (जैसे सरकारी डॉक्टर, प्रिंसिपल या IAS/KAS अधिकारी) जो दस्तावेज़ प्रमाणित कर सकते हैं।',
    },
    example: {
      en: 'Only asked in special cases — most portals now accept self-attestation.',
      kn: 'ಕೆಲವೇ ವಿಶೇಷ ಸಂದರ್ಭಗಳಲ್ಲಿ ಮಾತ್ರ ಬೇಕು; ಈಗ ಬಹುತೇಕ ಸ್ವಯಂ-ದೃಢೀಕರಣ ಸಾಕು.',
      hi: 'अब बहुत कम मामलों में ज़रूरी होता है — ज़्यादातर स्व-सत्यापन चलता है।',
    },
  },
  {
    key: 'tehsildar',
    term: {
      en: 'Tehsildar / Nadakacheri',
      kn: 'ತಹಶೀಲ್ದಾರ್ / ನಾಡಕಚೇರಿ',
      hi: 'तहसीलदार / नाडकाचेरी',
    },
    plain: {
      en: 'The local taluk revenue officer and service centre that approves Income, Caste, and Residence certificates in Karnataka.',
      kn: 'ಕರ್ನಾಟಕದಲ್ಲಿ ಆದಾಯ, ಜಾತಿ ಮತ್ತು ವಾಸಸ್ಥಳ ಪ್ರಮಾಣಪತ್ರಗಳನ್ನು ಮಂಜೂರು ಮಾಡುವ ಸ್ಥಳೀಯ ತಾಲೂಕು ಕಂದಾಯ ಕಚೇರಿ.',
      hi: 'कर्नाटक का स्थानीय तहसील राजस्व कार्यालय और सेवा केंद्र जो आय, जाति व निवास प्रमाण पत्र देता है।',
    },
    example: {
      en: 'Apply online on Nadakacheri or visit your nearest Atalji Janasnehi Kendra.',
      kn: 'ನಾಡಕಚೇರಿ ಆನ್‌ಲೈನ್‌ನಲ್ಲಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ ಅಥವಾ ಸಮೀಪದ ಅಟಲ್‌ಜೀ ಜನಸ್ನೇಹಿ ಕೇಂದ್ರಕ್ಕೆ ಭೇಟಿ ನೀಡಿ.',
      hi: 'नाडकाचेरी पोर्टल पर ऑनलाइन या नज़दीकी अटलजी जनस्नेही केंद्र से आवेदन करें।',
    },
  },
  {
    key: 'acknowledgement',
    term: {
      en: 'Acknowledgement Slip',
      kn: 'ಸ್ವೀಕೃತಿ ರಸೀದಿ (ಅಕ್ನಾಲೆಡ್ಜ್‌ಮೆಂಟ್)',
      hi: 'पावती पर्ची (एक्नॉलेजमेंट स्लिप)',
    },
    plain: {
      en: 'The receipt proving you submitted your application and paid the fee. Keep it safe to check status.',
      kn: 'ನೀವು ಅರ್ಜಿ ಸಲ್ಲಿಸಿ ಶುಲ್ಕ ಕಟ್ಟಿದ್ದೀರಿ ಎಂದು ಸಾಬೀತುಪಡಿಸುವ ರಸೀದಿ. ಸ್ಥಿತಿ ನೋಡಲು ಇದನ್ನು ಜೋಪಾನವಾಗಿಡಿ.',
      hi: 'आवेदन जमा होने और शुल्क भुगतान का पक्का सबूत। स्थिति देखने के लिए इसे संभाल कर रखें।',
    },
    example: {
      en: 'Always ask for this slip with the 14–16 digit tracking number before leaving the counter.',
      kn: 'ಕೌಂಟರ್ ಬಿಡುವ ಮುನ್ನ 14–16 ಅಂಕಿಯ ಅರ್ಜಿ ಸಂಖ್ಯೆಯಿರುವ ಈ ರಸೀದಿ ತಪ್ಪದೆ ಪಡೆಯಿರಿ.',
      hi: 'काउंटर छोड़ने से पहले ट्रैकिंग नंबर वाली यह पर्ची ज़रूर माँगें।',
    },
  },
  {
    key: 'rd-number',
    term: {
      en: 'RD Number',
      kn: 'ಆರ್.ಡಿ ಸಂಖ್ಯೆ (RD Number)',
      hi: 'RD नंबर',
    },
    plain: {
      en: 'The unique certificate number printed on Karnataka Income and Caste certificates (usually starts with RD).',
      kn: 'ಕರ್ನಾಟಕದ ಆದಾಯ ಮತ್ತು ಜಾತಿ ಪ್ರಮಾಣಪತ್ರದ ಮೇಲೆ ಇರುವ ವಿಶಿಷ್ಟ ಸಂಖ್ಯೆ (RD ಇಂದ ಆರಂಭವಾಗುತ್ತದೆ).',
      hi: 'कर्नाटक के आय और जाति प्रमाण पत्र पर छपा विशेष नंबर (आमतौर पर RD से शुरू होता है)।',
    },
    example: {
      en: 'SSP Scholarship automatically verifies your certificate using your RD number.',
      kn: 'SSP ವಿದ್ಯಾರ್ಥಿವೇತನ ಪೋರ್ಟಲ್ ನಿಮ್ಮ RD ಸಂಖ್ಯೆಯಿಂದಲೇ ಪ್ರಮಾಣಪತ್ರ ಪರಿಶೀಲಿಸುತ್ತದೆ.',
      hi: 'SSP छात्रवृत्ति पोर्टल आपके RD नंबर से प्रमाण पत्र अपने-आप जाँचता है।',
    },
  },
  {
    key: 'e-kyc',
    term: {
      en: 'e-KYC',
      kn: 'ಇ-ಕೆವೈಸಿ (e-KYC)',
      hi: 'ई-केवाईसी (e-KYC)',
    },
    plain: {
      en: 'Digital identity check using your Aadhaar OTP or fingerprint — replaces filling paper KYC forms.',
      kn: 'ನಿಮ್ಮ ಆಧಾರ್ OTP ಅಥವಾ ಹೆಬ್ಬೆಟ್ಟು ಗುರುತಿನಿಂದ ಮಾಡುವ ಡಿಜಿಟಲ್ ಗುರುತಿನ ಪರಿಶೀಲನೆ.',
      hi: 'आधार OTP या अंगूठे के निशान से डिजिटल पहचान जाँच — काग़ज़ी फ़ॉर्म की ज़रूरत नहीं।',
    },
    example: {
      en: 'Required for Ration Card updates, SSP scholarship, and Gruha Lakshmi DBT.',
      kn: 'ರೇಷನ್ ಕಾರ್ಡ್, SSP ವಿದ್ಯಾರ್ಥಿವೇತನ ಮತ್ತು ಗೃಹ ಲಕ್ಷ್ಮಿ ಯೋಜನೆಗಳಿಗೆ ಅಗತ್ಯ.',
      hi: 'राशन कार्ड, SSP छात्रवृत्ति और गृह लक्ष्मी डीबीटी के लिए ज़रूरी।',
    },
  },
  {
    key: 'bpl-apl',
    term: {
      en: 'BPL / APL Card',
      kn: 'ಬಿಪಿಎಲ್ / ಎಪಿಎಲ್ ಕಾರ್ಡ್',
      hi: 'बीपीएल / एपीएल कार्ड',
    },
    plain: {
      en: 'Ration card types: BPL (Below Poverty Line) gets priority food & health subsidies; APL is for families above that threshold.',
      kn: 'ರೇಷನ್ ಕಾರ್ಡ್ ವಿಧಗಳು: ಬಿಪಿಎಲ್ ಕಡಿಮೆ ಆದಾಯದ ಕುಟುಂಬಗಳಿಗೆ ಹೆಚ್ಚಿನ ಆಹಾರ ಮತ್ತು ಆರೋಗ್ಯ ಸೌಲಭ್ಯ ನೀಡುತ್ತದೆ.',
      hi: 'राशन कार्ड प्रकार: बीपीएल कम आय वाले परिवारों को अधिक खाद्य व स्वास्थ्य लाभ देता है; एपीएल सामान्य परिवारों के लिए है।',
    },
    example: {
      en: 'In Karnataka, PHH (Priority Household) serves the BPL category.',
      kn: 'ಕರ್ನಾಟಕದಲ್ಲಿ PHH (ಆದ್ಯತಾ ಕುಟುಂಬ) ಕಾರ್ಡ್ ಬಿಪಿಎಲ್ ವರ್ಗಕ್ಕೆ ಬರುತ್ತದೆ.',
      hi: 'कर्नाटक में PHH कार्ड को बीपीएल श्रेणी में गिना जाता है।',
    },
  },
  {
    key: 'epic',
    term: {
      en: 'EPIC Number',
      kn: 'ಇಪಿಐಸಿ ಸಂಖ್ಯೆ (EPIC)',
      hi: 'EPIC नंबर',
    },
    plain: {
      en: 'The 10-character ID printed on your Voter ID card (Electors Photo Identity Card).',
      kn: 'ನಿಮ್ಮ ಮತದಾರರ ಗುರುತಿನ ಚೀಟಿಯ ಮೇಲಿರುವ 10 ಅಕ್ಷರ/ಅಂಕಿಗಳ ಸಂಖ್ಯೆ.',
      hi: 'आपके वोटर आईडी कार्ड पर छपा 10 अक्षरों-अंकों का पहचान नंबर।',
    },
    example: {
      en: 'Used in Form 8 to update your Voter ID address or request a replacement card.',
      kn: 'ಮತದಾರರ ಚೀಟಿ ವಿಳಾಸ ಬದಲಾಯಿಸಲು ಫಾರ್ಮ್ 8 ರಲ್ಲಿ ಇದನ್ನು ಬಳಸುತ್ತಾರೆ.',
      hi: 'वोटर आईडी का पता बदलने के लिए फ़ॉर्म 8 में इसका उपयोग होता है।',
    },
  },
];

export const GLOSSARY_BY_KEY: Record<string, GlossaryTerm> = Object.fromEntries(
  GLOSSARY_TERMS.map((item) => [item.key, item])
);
