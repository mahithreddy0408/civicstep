import type { LocalizedText, SurveyStat } from '../types/civic';

export interface TeamMember {
  name: string;
  usn: string;
  role: string;
}

export interface FishboneBranch {
  category: string;
  localized: LocalizedText;
  causes: LocalizedText[];
}

export interface AffinityPillar {
  id: string;
  pillar: LocalizedText;
  theme: LocalizedText;
  solutions: LocalizedText[];
}

export interface UsabilityItem {
  id: string;
  title: LocalizedText;
  finding: LocalizedText;
  civicStepAction: LocalizedText;
  routeHint?: string;
}

export interface PrototypeScreen {
  number: number;
  name: string;
  summary: LocalizedText;
  webMapping: LocalizedText;
}

export const RESEARCH_CREDITS = {
  institution: 'BMS College of Engineering (BMSCE), Bengaluru',
  affiliation: 'Autonomous Institute, Affiliated to VTU',
  course: 'Design Thinking Lab Project',
  guide: 'Prof. Santosh Kumar S',
  projectTitle: 'CivicStep — Multilingual Citizen Guidance Platform',
  members: [
    { name: 'Sarvareddy Mahith Reddy', usn: '1BM26CS311-T', role: 'User Research & UX Flows' },
    { name: 'Sayed Rashad Rahaman', usn: '1WA26CS023-T', role: 'Information Architecture & Prototyping' },
    { name: 'Satteli Ruchitha', usn: '1BM26CS397-T', role: 'Empathy Mapping & Service Rules' },
    { name: 'Sanjana', usn: '1BF26CS303-T', role: 'Accessibility & Usability Testing' },
    { name: 'Sanika S', usn: '1BM26CS020-T', role: 'Visual Design & Content Structuring' },
  ] as TeamMember[],
};

export const SURVEY_STATS = {
  totalResponses: 132,
  roundingNote: {
    en: 'Original BMSCE slide pie charts report 114 + 19 (133 rounded slice totals from 132 valid responses; percentages reflect the original published chart).',
    kn: 'ಮೂಲ BMSCE ಪ್ರಸ್ತುತಿಯ ಪೈ ಚಾರ್ಟ್‌ಗಳು 114 + 19 ಎಂದು ತೋರಿಸುತ್ತವೆ (132 ಮಾನ್ಯ ಪ್ರತಿಕ್ರಿಯೆಗಳಲ್ಲಿ ಪೂರ್ಣಾಂಕಿತ ಶೇಕಡಾವಾರು).',
    hi: 'मूल BMSCE स्लाइड चार्ट में 114 + 19 दर्शाया गया है (132 मान्य प्रतिक्रियाओं पर आधारित प्रकाशित प्रतिशत)।',
  },
  appliedBefore: [
    { label: 'Yes', count: 114, percent: 85.7 },
    { label: 'No', count: 19, percent: 14.3 },
  ],
  facedDifficulty: [
    { label: 'Yes', count: 89, percent: 66.9 },
    { label: 'Sometimes', count: 32, percent: 24.1 },
    { label: 'No', count: 12, percent: 9.0 },
  ],
  hardestServices: [
    { service: 'Aadhaar Card', count: 46 },
    { service: 'PAN Card', count: 14 },
    { service: 'Income Certificate', count: 12 },
    { service: 'Ration Card', count: 10 },
    { service: 'Passport', count: 9 },
    { service: 'Caste Certificate', count: 8 },
    { service: 'Driving License', count: 7 },
    { service: 'Voter ID', count: 6 },
    { service: 'Scholarship', count: 1 },
    { service: 'Other', count: 1 },
  ] as SurveyStat[],
  problemSampleSize: 30,
  top7Problems: [
    {
      rank: 1,
      label: {
        en: 'Multiple office visits because of missing or rejected documents',
        kn: 'ದಾಖಲೆ ಕೊರತೆ ಅಥವಾ ತಿರಸ್ಕಾರದಿಂದ ಪದೇ ಪದೇ ಕಚೇರಿ ಭೇಟಿಗಳು',
        hi: 'दस्तावेज़ की कमी या अस्वीकृति से बार-बार दफ़्तर के चक्कर',
      },
      count: 10,
    },
    {
      rank: 2,
      label: {
        en: 'Confusing document lists that change across portals and agents',
        kn: 'ಪೋರ್ಟಲ್ ಮತ್ತು ಏಜೆಂಟರ ನಡುವೆ ಬದಲಾಗುವ ಗೊಂದಲಮಯ ದಾಖಲೆ ಪಟ್ಟಿಗಳು',
        hi: 'पोर्टल और एजेंटों के बीच बदलती उलझन भरी दस्तावेज़ सूचियाँ',
      },
      count: 6,
    },
    {
      rank: 3,
      label: {
        en: 'Website crashes, slow OTPs, and strict PDF/photo size rejections',
        kn: 'ವೆಬ್‌ಸೈಟ್ ತೊಂದರೆ, ನಿಧಾನ OTP ಮತ್ತು PDF/ಫೋಟೋ ಗಾತ್ರ ತಿರಸ್ಕಾರ',
        hi: 'वेबसाइट क्रैश, धीमे OTP और सख़्त PDF/फ़ोटो साइज़ अस्वीकृति',
      },
      count: 5,
    },
    {
      rank: 4,
      label: {
        en: 'English-only legal jargon hard for regional-language citizens',
        kn: 'ಪ್ರಾದೇಶಿಕ ಭಾಷಿಕರಿಗೆ ಕಷ್ಟವಾಗುವ ಇಂಗ್ಲಿಷ್ ಕಾನೂನು ಪದಗಳು',
        hi: 'क्षेत्रीय भाषा बोलने वालों के लिए कठिन अंग्रेज़ी शब्दावली',
      },
      count: 4,
    },
    {
      rank: 5,
      label: {
        en: 'Lack of clarity on official fees vs middleman charges',
        kn: 'ಅಧಿಕೃತ ಶುಲ್ಕ ಮತ್ತು ಮಧ್ಯವರ್ತಿ ಶುಲ್ಕದ ಬಗ್ಗೆ ಸ್ಪಷ್ಟತೆ ಇಲ್ಲದಿರುವುದು',
        hi: 'सरकारी शुल्क बनाम बिचौलिया शुल्क की अस्पष्टता',
      },
      count: 2,
    },
    {
      rank: 6,
      label: {
        en: 'Unclear eligibility rules for schemes and certificates',
        kn: 'ಯೋಜನೆಗಳು ಮತ್ತು ಪ್ರಮಾಣಪತ್ರಗಳಿಗೆ ಸ್ಪಷ್ಟವಲ್ಲದ ಅರ್ಹತಾ ನಿಯಮಗಳು',
        hi: 'योजनाओं व प्रमाण पत्रों की अस्पष्ट पात्रता शर्तें',
      },
      count: 2,
    },
    {
      rank: 7,
      label: {
        en: 'Fear of sharing OTPs/passwords when asking others for help',
        kn: 'ಇತರರ ಸಹಾಯ ಪಡೆಯುವಾಗ OTP/ಪಾಸ್‌ವರ್ಡ್ ಹಂಚಿಕೊಳ್ಳುವ ಭಯ',
        hi: 'मदद माँगते समय OTP/पासवर्ड साझा करने का डर',
      },
      count: 1,
    },
  ],
};

export const EMPATHY_MAP = {
  says: [
    {
      en: '"Every counter tells me a different list of papers to bring."',
      kn: '"ಪ್ರತಿ ಕೌಂಟರ್‌ನಲ್ಲೂ ಬೇರೆ ಬೇರೆ ದಾಖಲೆಗಳನ್ನು ತರಲು ಹೇಳುತ್ತಾರೆ."',
      hi: '"हर काउंटर पर अलग-अलग काग़ज़ लाने को कहा जाता है।"',
    },
    {
      en: '"I came back twice just because one photocopy was missing."',
      kn: '"ಒಂದು ಜೆರಾಕ್ಸ್ ಇಲ್ಲವೆಂದು ಎರಡು ಬಾರಿ ವಾಪಸ್ ಬಂದೆ."',
      hi: '"सिर्फ़ एक फ़ोटोकॉपी न होने से मुझे दो बार लौटना पड़ा।"',
    },
    {
      en: '"Can someone explain these English words in simple Kannada or Hindi?"',
      kn: '"ಈ ಇಂಗ್ಲಿಷ್ ಪದಗಳನ್ನು ಸರಳ ಕನ್ನಡ ಅಥವಾ ಹಿಂದಿಯಲ್ಲಿ ಯಾರಾದರೂ ವಿವರಿಸುವಿರಾ?"',
      hi: '"क्या कोई इन अंग्रेज़ी शब्दों को आसान हिन्दी या कन्नड़ में समझा सकता है?"',
    },
  ],
  thinks: [
    {
      en: 'Am I even eligible for this scheme before I spend travel money?',
      kn: 'ಪ್ರಯಾಣ ಖರ್ಚು ಮಾಡುವ ಮುನ್ನ ನಾನು ಈ ಯೋಜನೆಗೆ ಅರ್ಹನೇ?',
      hi: 'किराया खर्च करने से पहले क्या मैं इस योजना का पात्र हूँ भी या नहीं?',
    },
    {
      en: 'How much is the real government fee vs what the agent is asking?',
      kn: 'ನಿಜವಾದ ಸರ್ಕಾರಿ ಶುಲ್ಕ ಎಷ್ಟು, ಏಜೆಂಟ್ ಕೇಳುತ್ತಿರುವುದು ಎಷ್ಟು?',
      hi: 'असली सरकारी शुल्क कितना है और एजेंट कितना माँग रहा है?',
    },
    {
      en: 'Is it safe to hand my phone and Aadhaar OTP to a cyber cafe helper?',
      kn: 'ಸೈಬರ್ ಕೆಫೆ ಸಹಾಯಕರಿಗೆ ನನ್ನ ಫೋನ್ ಮತ್ತು ಆಧಾರ್ OTP ಕೊಡುವುದು ಸುರಕ್ಷಿತವೇ?',
      hi: 'साइबर कैफ़े वाले को अपना फ़ोन व आधार OTP देना क्या सुरक्षित है?',
    },
  ],
  does: [
    {
      en: 'Carries thick plastic folders full of extra documents "just in case."',
      kn: 'ಏನಾದರೂ ಬೇಕಾಗಬಹುದು ಎಂದು ಹೆಚ್ಚುವರಿ ದಾಖಲೆಗಳ ದೊಡ್ಡ ಫೈಲ್ ಒಯ್ಯುತ್ತಾರೆ.',
      hi: 'शायद काम आ जाए सोचकर बहुत सारे अतिरिक्त काग़ज़ साथ लेकर जाते हैं।',
    },
    {
      en: 'Takes unpaid leave from daily work or college classes to queue early.',
      kn: 'ಬೆಳಿಗ್ಗೆ ಸರತಿ ಸಾಲಿನಲ್ಲಿ ನಿಲ್ಲಲು ಕೆಲಸ ಅಥವಾ ಕಾಲೇಜು ರಜೆ ಹಾಕುತ್ತಾರೆ.',
      hi: 'सुबह लाइन में लगने के लिए काम या कॉलेज से छुट्टी ले लेते हैं।',
    },
    {
      en: 'Asks friends, relatives, or paid brokers to interpret portal errors.',
      kn: 'ಪೋರ್ಟಲ್ ದೋಷಗಳನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳಲು ಸ್ನೇಹಿತರು ಅಥವಾ ಏಜೆಂಟರ ಸಹಾಯ ಪಡೆಯುತ್ತಾರೆ.',
      hi: 'पोर्टल की गलतियाँ समझने के लिए दोस्तों या बिचौलियों की मदद लेते हैं।',
    },
  ],
  feels: [
    {
      en: 'Frustrated & exhausted after repeated unsuccessful visits.',
      kn: 'ಮತ್ತೆ ಮತ್ತೆ ವಿಫಲವಾದ ಭೇಟಿಗಳಿಂದ ಬೇಸರ ಮತ್ತು ಆಯಾಸ.',
      hi: 'बार-बार असफल चक्कर लगाने से निराशा और थकान।',
    },
    {
      en: 'Anxious about getting rejected due to tiny file or spelling mistakes.',
      kn: 'ಸಣ್ಣ ಫೈಲ್ ಅಥವಾ ಹೆಸರಿನ ತಪ್ಪಿನಿಂದ ಅರ್ಜಿ ತಿರಸ್ಕೃತವಾಗುವ ಆತಂಕ.',
      hi: 'छोटी फ़ाइल या वर्तनी गलती से आवेदन रद्द होने की चिंता।',
    },
    {
      en: 'Vulnerable when forced to share personal documents with strangers.',
      kn: 'ಅಪರಿಚಿತರೊಂದಿಗೆ ವೈಯಕ್ತಿಕ ದಾಖಲೆ ಹಂಚಿಕೊಳ್ಳುವಾಗ ಅಸುರಕ್ಷತಾ ಭಾವನೆ.',
      hi: 'अजनबियों से निजी दस्तावेज़ साझा करने पर असुरक्षित महसूस करना।',
    },
  ],
};

export const POV_STATEMENTS: { id: string; user: string; statement: LocalizedText }[] = [
  {
    id: 'pov-1',
    user: 'Ramesh (Auto Driver)',
    statement: {
      en: 'A daily-wage citizen needs a single verified document checklist in plain Kannada before visiting Nadakacheri, because every wasted visit costs a full day’s income.',
      kn: 'ದಿನಗೂಲಿ ನಾಗರಿಕರಿಗೆ ನಾಡಕಚೇರಿಗೆ ಹೋಗುವ ಮುನ್ನ ಸರಳ ಕನ್ನಡದಲ್ಲಿ ಒಂದೇ ದೃಢೀಕೃತ ದಾಖಲೆ ಪಟ್ಟಿ ಬೇಕು, ಏಕೆಂದರೆ ಪ್ರತಿ ವ್ಯರ್ಥ ಭೇಟಿ ಒಂದು ದಿನದ ದುಡಿಮೆಯನ್ನು ಕಳೆಯುತ್ತದೆ.',
      hi: 'दैनिक मज़दूरी करने वाले नागरिक को नाडकाचेरी जाने से पहले आसान भाषा में एक पक्की सूची चाहिए, क्योंकि हर बेकार चक्कर एक दिन की कमाई छीनता है।',
    },
  },
  {
    id: 'pov-2',
    user: 'Priya (College Student)',
    statement: {
      en: 'A student applying online needs instant client-side PDF/photo specification checks and linked RD-number steps, because portal rejections happen silently close to deadlines.',
      kn: 'ಆನ್‌ಲೈನ್ ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ವಿದ್ಯಾರ್ಥಿಗೆ ತಕ್ಷಣದ ಫೈಲ್ ಅಳತೆ ಪರಿಶೀಲನೆ ಮತ್ತು RD ಸಂಖ್ಯೆ ಹಂತಗಳು ಬೇಕು, ಏಕೆಂದರೆ ಕೊನೆಯ ದಿನಾಂಕದ ಹತ್ತಿರ ಪೋರ್ಟಲ್ ತಿರಸ್ಕಾರಗಳು ಸಂಭವಿಸುತ್ತವೆ.',
      hi: 'ऑनलाइन आवेदन करने वाले छात्र को तुरंत फ़ाइल साइज़ जाँच और RD नंबर चरण चाहिए, क्योंकि अंतिम तिथि के पास पोर्टल चुपचाप फ़ॉर्म रद्द कर देता है।',
    },
  },
  {
    id: 'pov-3',
    user: 'Lakshmi Devi (Senior)',
    statement: {
      en: 'A senior citizen needs high-readability audio guidance and revocable family co-pilot access, because sharing OTPs and passwords with strangers creates fraud risk.',
      kn: 'ಹಿರಿಯ ನಾಗರಿಕರಿಗೆ ಸ್ಪಷ್ಟ ಧ್ವನಿ ಮಾರ್ಗದರ್ಶಿ ಮತ್ತು ಕುಟುಂಬದವರಿಗೆ ರದ್ದುಗೊಳಿಸಬಹುದಾದ ಸಹ-ಸಹಾಯಕ ಪ್ರವೇಶ ಬೇಕು, ಏಕೆಂದರೆ ಅಪರಿಚಿತರಿಗೆ OTP ಕೊಡುವುದು ಅಪಾಯಕಾರಿ.',
      hi: 'वरिष्ठ नागरिक को बड़े अक्षर, ऑडियो गाइड और परिवार के लिए सुरक्षित को-पायलट पहुँच चाहिए, क्योंकि अजनबियों को OTP देना ख़तरनाक है।',
    },
  },
  {
    id: 'pov-4',
    user: 'First-Time Applicant',
    statement: {
      en: 'Every citizen needs transparent official fees, source dates, and zero-login access, because hidden middleman charges and forced registrations erode trust.',
      kn: 'ಪ್ರತಿ ನಾಗರಿಕರಿಗೆ ಪಾರದರ್ಶಕ ಅಧಿಕೃತ ಶುಲ್ಕ, ಪರಿಶೀಲನಾ ದಿನಾಂಕ ಮತ್ತು ಲಾಗಿನ್-ರಹಿತ ಪ್ರವೇಶ ಬೇಕು, ಏಕೆಂದರೆ ಮಧ್ಯವರ್ತಿ ಶುಲ್ಕಗಳು ನಂಬಿಕೆ ಕುಂದಿಸುತ್ತವೆ.',
      hi: 'हर नागरिक को पारदर्शी सरकारी शुल्क, सत्यापन तारीख़ और बिना लॉगिन पहुँच चाहिए, क्योंकि छिपे शुल्क और जबरन साइन-अप भरोसा तोड़ते हैं।',
    },
  },
];

export const HMW_QUESTIONS: LocalizedText[] = [
  {
    en: 'How might we help citizens confirm every required document in one pass before leaving home?',
    kn: 'ಮನೆಯಿಂದ ಹೊರಡುವ ಮುನ್ನವೇ ಎಲ್ಲಾ ಅಗತ್ಯ ದಾಖಲೆಗಳನ್ನು ಒಂದೇ ಬಾರಿ ದೃಢೀಕರಿಸಲು ನಾಗರಿಕರಿಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಬಹುದು?',
    hi: 'घर से निकलने से पहले ही नागरिकों को सभी ज़रूरी दस्तावेज़ एक बार में पक्के करने में कैसे मदद करें?',
  },
  {
    en: 'How might we turn dense legal terms into calm, plain-language steps in EN, KN, and HI?',
    kn: 'ಕಷ್ಟಕರ ಕಾನೂನು ಪದಗಳನ್ನು ಇಂಗ್ಲಿಷ್, ಕನ್ನಡ ಮತ್ತು ಹಿಂದಿಯಲ್ಲಿ ಸರಳ ಹಂತಗಳಾಗಿ ಹೇಗೆ ಬದಲಾಯಿಸಬಹುದು?',
    hi: 'कठिन कानूनी शब्दों को अंग्रेज़ी, कन्नड़ और हिन्दी में आसान चरणों में कैसे बदलें?',
  },
  {
    en: 'How might we validate upload files privately on the device with zero risk to sensitive IDs?',
    kn: 'ವೈಯಕ್ತಿಕ ಗುರುತಿನ ಚೀಟಿಗಳಿಗೆ ಅಪಾಯವಿಲ್ಲದೆ ಸಾಧನದಲ್ಲೇ ಅಪ್‌ಲೋಡ್ ಫೈಲ್‌ಗಳನ್ನು ಹೇಗೆ ಪರಿಶೀಲಿಸಬಹುದು?',
    hi: 'निजी पहचान पत्रों को बिना किसी ख़तरे के डिवाइस पर ही अपलोड फ़ाइलें कैसे जाँचें?',
  },
  {
    en: 'How might we let trusted relatives assist seniors without ever sharing OTPs or passwords?',
    kn: 'OTP ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್ ಹಂಚಿಕೊಳ್ಳದೆ ಹಿರಿಯರಿಗೆ ವಿಶ್ವಾಸಾರ್ಹ ಕುಟುಂಬಸ್ಥರು ಹೇಗೆ ಸಹಾಯ ಮಾಡಬಹುದು?',
    hi: 'बिना OTP या पासवर्ड साझा किए परिवारजन वरिष्ठों की मदद कैसे कर सकते हैं?',
  },
  {
    en: 'How might we keep guidance honest about official fees, portal sources, and rule freshness?',
    kn: 'ಅಧಿಕೃತ ಶುಲ್ಕ, ಪೋರ್ಟಲ್ ಮೂಲ ಮತ್ತು ನಿಯಮಗಳ ತಾಜಾತನದ ಬಗ್ಗೆ ಮಾರ್ಗದರ್ಶಿಯನ್ನು ಹೇಗೆ ಪ್ರಾಮಾಣಿಕವಾಗಿಡಬಹುದು?',
    hi: 'सरकारी शुल्क, पोर्टल स्रोत और नियमों की ताज़गी को लेकर गाइड को ईमानदार कैसे बनाए रखें?',
  },
];

export const FISHBONE_BRANCHES: FishboneBranch[] = [
  {
    category: 'Information',
    localized: { en: 'Information', kn: 'ಮಾಹಿತಿ', hi: 'जानकारी' },
    causes: [
      { en: 'Scattered updates across multiple portals', kn: 'ಹಲವು ಪೋರ್ಟಲ್‌ಗಳಲ್ಲಿ ಹರಡಿದ ಮಾಹಿತಿ', hi: 'कई पोर्टलों पर बिखरी जानकारी' },
      { en: 'Outdated third-party blogs & videos', kn: 'ಹಳೆಯ ಮೂರನೇ ವ್ಯಕ್ತಿಯ ಬ್ಲಾಗ್/ವಿಡಿಯೋಗಳು', hi: 'पुराने ब्लॉग व वीडियो नियम' },
      { en: 'Hidden official fee & processing timelines', kn: 'ಮರೆಯಾಗಿರುವ ಅಧಿಕೃತ ಶುಲ್ಕ ಮತ್ತು ಸಮಯ', hi: 'अस्पष्ट सरकारी शुल्क व समय' },
    ],
  },
  {
    category: 'Documents',
    localized: { en: 'Documents', kn: 'ದಾಖಲೆಗಳು', hi: 'दस्तावेज़' },
    causes: [
      { en: 'Strict KB / JPEG / PDF upload rejections', kn: 'ಕಟ್ಟುನಿಟ್ಟಾದ KB / PDF ಅಪ್‌ಲೋಡ್ ತಿರಸ್ಕಾರ', hi: 'सख़्त KB / PDF अपलोड अस्वीकृति' },
      { en: 'Name or address mismatches across IDs', kn: 'ಗುರುತಿನ ಚೀಟಿಗಳಲ್ಲಿ ಹೆಸರು/ವಿಳಾಸ ವ್ಯತ್ಯಾಸ', hi: 'आईडी में नाम या पते का अंतर' },
      { en: 'Confusion over original vs self-attested copy', kn: 'ಮೂಲ ಪ್ರತಿ ಮತ್ತು ಸ್ವಯಂ-ದೃಢೀಕರಣ ಗೊಂದಲ', hi: 'मूल प्रति बनाम स्व-सत्यापित कॉपी भ्रम' },
    ],
  },
  {
    category: 'Eligibility',
    localized: { en: 'Eligibility', kn: 'ಅರ್ಹತೆ', hi: 'पात्रता' },
    causes: [
      { en: 'Complex income & category thresholds', kn: 'ಸಂಕೀರ್ಣ ಆದಾಯ ಮತ್ತು ವರ್ಗ ಮಿತಿಗಳು', hi: 'जटिल आय व श्रेणी सीमाएँ' },
      { en: 'No simple self-check before applying', kn: 'ಅರ್ಜಿ ಮುನ್ನ ಸರಳ ಸ್ವಯಂ-ಪರಿಶೀಲನೆ ಇಲ್ಲ', hi: 'आवेदन से पहले आसान स्व-जाँच नहीं' },
      { en: 'Unaware of overlapping state/central schemes', kn: 'ರಾಜ್ಯ/ಕೇಂದ್ರ ಯೋಜನೆಗಳ ಮಾಹಿತಿ ಕೊರತೆ', hi: 'राज्य/केंद्र योजनाओं की कम जानकारी' },
    ],
  },
  {
    category: 'Process',
    localized: { en: 'Process', kn: 'ಪ್ರಕ್ರಿಯೆ', hi: 'प्रक्रिया' },
    causes: [
      { en: 'Repeat trips due to unclear counter order', kn: 'ಕೌಂಟರ್ ಕ್ರಮ ತಿಳಿಯದೆ ಮರು ಭೇಟಿಗಳು', hi: 'काउंटर क्रम न जानने से बार-बार चक्कर' },
      { en: 'Long queues without token awareness', kn: 'ಟೋಕನ್ ಮಾಹಿತಿ ಇಲ್ಲದೆ ಉದ್ದನೆಯ ಸರತಿ ಸಾಲು', hi: 'टोकन जानकारी बिना लंबी कतारें' },
      { en: 'Opaque status tracking & renewal expiry', kn: 'ಅಸ್ಪಷ್ಟ ಅರ್ಜಿ ಸ್ಥಿತಿ ಮತ್ತು ಅವಧಿ ಮುಕ್ತಾಯ', hi: 'अस्पष्ट स्थिति ट्रैकिंग व वैधता समाप्ति' },
    ],
  },
  {
    category: 'Language',
    localized: { en: 'Language', kn: 'ಭಾಷೆ', hi: 'भाषा' },
    causes: [
      { en: 'English-heavy bureaucratic terminology', kn: 'ಇಂಗ್ಲಿಷ್ ಪ್ರಧಾನ ಸರ್ಕಾರಿ ಪದಗಳು', hi: 'अंग्रेज़ी प्रधान सरकारी शब्दावली' },
      { en: 'Weak Kannada / Hindi portal translations', kn: 'ಕಳಪೆ ಕನ್ನಡ / ಹಿಂದಿ ಅನುವಾದಗಳು', hi: 'असमान कन्नड़ / हिन्दी अनुवाद' },
      { en: 'No read-aloud option for low-literacy users', kn: 'ಕಡಿಮೆ ಓದು-ಬರಹ ಇರುವವರಿಗೆ ಧ್ವನಿ ಸಹಾಯವಿಲ್ಲ', hi: 'कम पढ़े-लिखे लोगों के लिए ऑडियो नहीं' },
    ],
  },
  {
    category: 'Access',
    localized: { en: 'Access', kn: 'ಪ್ರವೇಶ', hi: 'पहुँच' },
    causes: [
      { en: 'Forced sign-up barriers on first visit', kn: 'ಮೊದಲ ಭೇಟಿಯಲ್ಲೇ ಕಡ್ಡಾಯ ಲಾಗಿನ್ ಅಡ್ಡಿ', hi: 'पहली बार में जबरन लॉगिन की बाधा' },
      { en: 'Small touch targets & poor low-data support', kn: 'ಸಣ್ಣ ಬಟನ್‌ಗಳು ಮತ್ತು ಆಫ್‌ಲೈನ್ ಬೆಂಬಲವಿಲ್ಲ', hi: 'छोटे बटन व कम इंटरनेट में परेशानी' },
      { en: 'No safe delegated access for helpers', kn: 'ಸಹಾಯಕರಿಗೆ ಸುರಕ್ಷಿತ ಪ್ರವೇಶ ವಿಧಾನವಿಲ್ಲ', hi: 'सहायकों के लिए सुरक्षित पहुँच नहीं' },
    ],
  },
];

export const AFFINITY_PILLARS: AffinityPillar[] = [
  {
    id: 'clarity',
    pillar: { en: 'Clarity First', kn: 'ಸ್ಪಷ್ಟತೆ ಮೊದಲು', hi: 'स्पष्टता पहले' },
    theme: {
      en: 'Remove jargon and expose the real rules upfront',
      kn: 'ಗೊಂದಲಮಯ ಪದಗಳನ್ನು ತೆಗೆದು ನಿಜವಾದ ನಿಯಮಗಳನ್ನು ತೋರಿಸಿ',
      hi: 'कठिन शब्द हटाकर असली नियम सीधे सामने रखें',
    },
    solutions: [
      { en: 'Plain-Words toggle + interactive dotted Glossary terms', kn: 'ಸರಳ ಪದಗಳ ಟಾಗಲ್ + ಚುಕ್ಕೆ ಗೆರೆಯ ಪದಕೋಶ', hi: 'आसान शब्द टॉगल + बिंदीदार शब्दकोश' },
      { en: 'Signature Trust Card with source, date & official fee', kn: 'ಮೂಲ, ದಿನಾಂಕ ಮತ್ತು ಶುಲ್ಕದ ವಿಶ್ವಾಸ ಕಾರ್ಡ್', hi: 'स्रोत, तारीख़ व सरकारी शुल्क वाला ट्रस्ट कार्ड' },
      { en: 'Freshness badge warning when seasonal rules need review', kn: 'ಕಾಲೋಚಿತ ನಿಯಮ ಬದಲಾವಣೆ ಎಚ್ಚರಿಕೆ ಬ್ಯಾಡ್ಜ್', hi: 'बदलने वाले नियमों के लिए समीक्षा चेतावनी' },
    ],
  },
  {
    id: 'one-visit',
    pillar: { en: 'One-Visit Readiness', kn: 'ಒಂದೇ ಭೇಟಿ ಸಿದ್ಧತೆ', hi: 'एक-भेंट तैयारी' },
    theme: {
      en: 'Catch missing papers and bad uploads at home',
      kn: 'ಬಾಕಿ ದಾಖಲೆ ಮತ್ತು ತಪ್ಪು ಫೈಲ್‌ಗಳನ್ನು ಮನೆಯಲ್ಲೇ ಪತ್ತೆ ಮಾಡಿ',
      hi: 'छूटे काग़ज़ व ग़लत फ़ाइलें घर पर ही पकड़ें',
    },
    solutions: [
      { en: 'Browser-only DocScan validating MIME, KB & pixel size', kn: 'ಬ್ರೌಸರ್‌ನಲ್ಲೇ ಫೈಲ್ ಗಾತ್ರ ಪರಿಶೀಲಿಸುವ ಡಾಕ್‌ಸ್ಕ್ಯಾನ್', hi: 'ब्राउज़र में फ़ाइल व साइज़ जाँचने वाला डॉकस्कैन' },
      { en: 'Printable Office-Ready packet with folder order & centres', kn: 'ಫೋಲ್ಡರ್ ಕ್ರಮದ ಮುದ್ರಣಯೋಗ್ಯ ಕಚೇರಿ ಪ್ಯಾಕೆಟ್', hi: 'फ़ोल्डर क्रम सहित प्रिंट करने योग्य ऑफिस पैकेट' },
      { en: 'Copy-ready Form Helper drafts stored locally', kn: 'ಸ್ಥಳೀಯವಾಗಿ ಉಳಿಯುವ ಕಾಪಿ-ಸಿದ್ಧ ಫಾರ್ಮ್ ಸಹಾಯಕ', hi: 'स्थानीय रूप से सहेजा जाने वाला फ़ॉर्म सहायक' },
    ],
  },
  {
    id: 'inclusive',
    pillar: { en: 'Inclusive Language & Access', kn: 'ಸಮಗ್ರ ಭಾಷೆ ಮತ್ತು ಪ್ರವೇಶ', hi: 'समावेशी भाषा व पहुँच' },
    theme: {
      en: 'Work for Ramesh, Priya, and Lakshmi equally well',
      kn: 'ರಮೇಶ್, ಪ್ರಿಯಾ ಮತ್ತು ಲಕ್ಷ್ಮಿ — ಎಲ್ಲರಿಗೂ ಸಮಾನವಾಗಿ ಕೆಲಸ ಮಾಡಿ',
      hi: 'रमेश, प्रिया और लक्ष्मी — सभी के लिए बराबर आसान',
    },
    solutions: [
      { en: 'Instant EN / ಕನ್ನಡ / हिन्दी switcher everywhere', kn: 'ಎಲ್ಲೆಡೆ ತಕ್ಷಣದ EN / ಕನ್ನಡ / हिन्दी ಬದಲಾವಣೆ', hi: 'हर पेज पर तुरंत EN / ಕನ್ನಡ / हिन्दी बदलाव' },
      { en: 'Simple Mode scaling fonts, contrast & 52px tap targets', kn: 'ದೊಡ್ಡ ಅಕ್ಷರ ಮತ್ತು ಸ್ಪಷ್ಟ ಬಟನ್‌ಗಳ ಸರಳ ಮೋಡ್', hi: 'बड़े फ़ॉन्ट व 52px बटन वाला सरल मोड' },
      { en: 'Sahaya Voice Assist + audio read-aloud + offline PWA', kn: 'ಸಹಾಯ ಧ್ವನಿ + ಓದಿ ಕೇಳಿಸುವ ಬಟನ್ + ಆಫ್‌ಲೈನ್ PWA', hi: 'सहाय वॉइस + ऑडियो रीडर + ऑफ़लाइन PWA' },
    ],
  },
  {
    id: 'trust-safety',
    pillar: { en: 'Trust & Safety', kn: 'ನಂಬಿಕೆ ಮತ್ತು ಸುರಕ್ಷತೆ', hi: 'भरोसा व सुरक्षा' },
    theme: {
      en: 'Zero forced login, zero OTP sharing, zero silent uploads',
      kn: 'ಕಡ್ಡಾಯ ಲಾಗಿನ್ ಇಲ್ಲ, OTP ಹಂಚಿಕೆ ಇಲ್ಲ, ಗುಪ್ತ ಅಪ್‌ಲೋಡ್ ಇಲ್ಲ',
      hi: 'न जबरन लॉगिन, न OTP साझाकरण, न छिपा अपलोड',
    },
    solutions: [
      { en: 'Guest-first entry with optional demo OTP', kn: 'ಐಚ್ಛಿಕ OTP ಯೊಂದಿಗೆ ಅತಿಥಿ-ಮೊದಲು ಪ್ರವೇಶ', hi: 'वैकल्पिक OTP सहित गेस्ट-फ़र्स्ट शुरुआत' },
      { en: 'Expiring, revocable Co-Pilot helper tokens + access log', kn: 'ರದ್ದುಗೊಳಿಸಬಹುದಾದ ಸಹ-ಸಹಾಯಕ ಟೋಕನ್ + ದಾಖಲೆ', hi: 'समय-सीमित व रद्द करने योग्य को-पायलट टोकन' },
      { en: 'Privacy center with one-tap localStorage wipe', kn: 'ಒಂದೇ ಟ್ಯಾಪ್ ಡೇಟಾ ಅಳಿಸುವ ಗೌಪ್ಯತೆ ಕೇಂದ್ರ', hi: 'एक टैप में डेटा मिटाने वाला गोपनीयता केंद्र' },
    ],
  },
];

export const PHASE5_USABILITY = {
  positiveKept: [
    {
      id: 'pos-1',
      title: { en: 'Calm, structured home dashboard', kn: 'ಶಾಂತ ಮತ್ತು ವ್ಯವಸ್ಥಿತ ಮುಖಪುಟ', hi: 'शांत और व्यवस्थित होम डैशबोर्ड' },
      finding: {
        en: 'Users immediately understood service cards and life-situation shortcuts without feeling overwhelmed.',
        kn: 'ಬಳಕೆದಾರರಿಗೆ ಗೊಂದಲವಿಲ್ಲದೆ ಸೇವಾ ಕಾರ್ಡ್‌ಗಳು ಮತ್ತು ಅಗತ್ಯದ ಶಾರ್ಟ್‌ಕಟ್‌ಗಳು ತಕ್ಷಣ ಅರ್ಥವಾದವು.',
        hi: 'उपयोगकर्ताओं को बिना उलझे सेवा कार्ड और ज़रूरत के शॉर्टकट तुरंत समझ आ गए।',
      },
      civicStepAction: {
        en: 'Kept and refined with "Calm Civic Precision" spacing, life-situation cards, and a 5-step journey tracker.',
        kn: 'ವಿಶಾಲ ಅಂತರ, ಜೀವನ-ಸನ್ನಿವೇಶ ಕಾರ್ಡ್‌ಗಳು ಮತ್ತು 5-ಹಂತದ ಪಯಣ ಟ್ರ್ಯಾಕರ್‌ನೊಂದಿಗೆ ಇನ್ನಷ್ಟು ಉತ್ತಮಗೊಳಿಸಲಾಗಿದೆ.',
        hi: 'साफ़ स्पेसिंग, जीवन-स्थिति कार्ड और 5-चरणीय यात्रा ट्रैकर के साथ और बेहतर बनाया गया।',
      },
    },
    {
      id: 'pos-2',
      title: { en: 'Voice-first Sahaya concept', kn: 'ಧ್ವನಿ-ಮೊದಲು ಸಹಾಯ ಪರಿಕಲ್ಪನೆ', hi: 'वॉइस-फ़र्स्ट सहाय अवधारणा' },
      finding: {
        en: 'Regional-language speakers strongly preferred tapping a mic and listening to short answers.',
        kn: 'ಪ್ರಾದೇಶಿಕ ಭಾಷಾ ಬಳಕೆದಾರರು ಮೈಕ್ ಒತ್ತಿ ಸಣ್ಣ ಉತ್ತರಗಳನ್ನು ಕೇಳುವುದನ್ನು ಹೆಚ್ಚು ಮೆಚ್ಚಿದರು.',
        hi: 'क्षेत्रीय भाषा उपयोगकर्ताओं ने माइक दबाकर छोटे जवाब सुनना काफ़ी पसंद किया।',
      },
      civicStepAction: {
        en: 'Upgraded with real Web Speech recognition (where supported), quick prompt chips, and TTS audio read-aloud buttons across guides.',
        kn: 'ನಿಜವಾದ ವೆಬ್ ಸ್ಪೀಚ್, ತ್ವರಿತ ಪ್ರಶ್ನೆ ಬಟನ್‌ಗಳು ಮತ್ತು ಎಲ್ಲಾ ಮಾರ್ಗದರ್ಶಿಗಳಲ್ಲಿ ಧ್ವನಿ ಓದು ಸೌಲಭ್ಯ ಸೇರಿಸಲಾಗಿದೆ.',
        hi: 'असली वेब स्पीच, त्वरित सवाल चिप्स और सभी गाइड में ऑडियो पाठ बटन जोड़े गए।',
      },
    },
    {
      id: 'pos-3',
      title: { en: 'Pre-visit document check before queuing', kn: 'ಸರತಿ ಸಾಲಿನ ಮುನ್ನ ದಾಖಲೆ ಪರಿಶೀಲನೆ', hi: 'कतार से पहले दस्तावेज़ जाँच' },
      finding: {
        en: 'Reviewers called checking requirements and folder order at home the #1 time-saver.',
        kn: 'ಮನೆಯಲ್ಲೇ ದಾಖಲೆ ಮತ್ತು ಫೋಲ್ಡರ್ ಕ್ರಮ ಪರಿಶೀಲಿಸುವುದು ಅತ್ಯುತ್ತಮ ಸಮಯ-ಉಳಿಸುವ ಅಂಶವೆಂದು ತಿಳಿಸಿದರು.',
        hi: 'घर पर ही दस्तावेज़ और फ़ोल्डर क्रम जाँचना सबसे बड़ा समय बचाने वाला फ़ीचर माना गया।',
      },
      civicStepAction: {
        en: 'Expanded into interactive DocScan (real client-side file checks) + printable Office-Ready Packet.',
        kn: 'ನಿಜವಾದ ಬ್ರೌಸರ್ ಪರಿಶೀಲನೆಯ ಡಾಕ್‌ಸ್ಕ್ಯಾನ್ ಮತ್ತು ಮುದ್ರಣಯೋಗ್ಯ ಕಚೇರಿ-ಸಿದ್ಧ ಪ್ಯಾಕೆಟ್ ಆಗಿ ವಿಸ್ತರಿಸಲಾಗಿದೆ.',
        hi: 'असली क्लाइंट-साइड डॉकस्कैन और प्रिंट करने योग्य ऑफिस-रेडी पैकेट में बदला गया।',
      },
    },
    {
      id: 'pos-4',
      title: { en: 'Dedicated EN / KN / HI switcher', kn: 'ಪ್ರತ್ಯೇಕ EN / KN / HI ಭಾಷಾ ಬಟನ್', hi: 'अलग EN / KN / HI भाषा बटन' },
      finding: {
        en: 'Switching languages without losing the current page built instant comfort for multilingual families.',
        kn: 'ಪ್ರಸ್ತುತ ಪುಟವನ್ನು ಕಳೆದುಕೊಳ್ಳದೆ ಭಾಷೆ ಬದಲಿಸುವುದು ಬಹುಭಾಷಾ ಕುಟುಂಬಗಳಿಗೆ ಬಹಳ ಅನುಕೂಲವಾಯಿತು.',
        hi: 'पेज छोड़े बिना भाषा बदलना बहुभाषी परिवारों को तुरंत पसंद आया।',
      },
      civicStepAction: {
        en: 'Kept pinned persistently in the global header with full Noto Sans Kannada & Devanagari typography.',
        kn: 'ನೋಟೊ ಸಾನ್ಸ್ ಕನ್ನಡ ಮತ್ತು ದೇವನಾಗರಿ ಫಾಂಟ್‌ಗಳೊಂದಿಗೆ ಮೇಲ್ಭಾಗದ ಹೆಡರ್‌ನಲ್ಲಿ ಸ್ಥಿರವಾಗಿ ಇರಿಸಲಾಗಿದೆ.',
        hi: 'नोटो सैंस कन्नड़ व देवनागरी फ़ॉन्ट के साथ हेडर में हमेशा उपलब्ध रखा गया।',
      },
    },
    {
      id: 'pos-5',
      title: { en: 'Trusted Co-Pilot helper concept', kn: 'ವಿಶ್ವಾಸಾರ್ಹ ಸಹ-ಸಹಾಯಕ ಪರಿಕಲ್ಪನೆ', hi: 'विश्वसनीय को-पायलट अवधारणा' },
      finding: {
        en: 'Seniors and hesitant users loved getting family or CSC help without handing over passwords.',
        kn: 'ಪಾಸ್‌ವರ್ಡ್ ನೀಡದೆ ಕುಟುಂಬ ಅಥವಾ CSC ಸಹಾಯ ಪಡೆಯುವುದನ್ನು ಹಿರಿಯರು ಬಹಳ ಮೆಚ್ಚಿದರು.',
        hi: 'बिना पासवर्ड दिए परिवार या CSC मदद पाना वरिष्ठों को बहुत सुरक्षित लगा।',
      },
      civicStepAction: {
        en: 'Built as real revocable, expiring tokens with granular permissions and transparent access logs.',
        kn: 'ನಿಖರ ಅನುಮತಿಗಳು ಮತ್ತು ಚಟುವಟಿಕೆ ದಾಖಲೆಯೊಂದಿಗೆ ರದ್ದುಗೊಳಿಸಬಹುದಾದ ಟೋಕನ್‌ಗಳಾಗಿ ನಿರ್ಮಿಸಲಾಗಿದೆ.',
        hi: 'अलग-अलग अनुमतियों और गतिविधि लॉग के साथ रद्द करने योग्य टोकन बनाए गए।',
      },
    },
  ] as UsabilityItem[],
  negativeFixed: [
    {
      id: 'neg-1',
      title: { en: 'Forced login at entry blocked trust', kn: 'ಆರಂಭದಲ್ಲಿ ಕಡ್ಡಾಯ ಲಾಗಿನ್ ಅಡ್ಡಿಯಾಗಿತ್ತು', hi: 'शुरू में जबरन लॉगिन बाधा बना' },
      finding: {
        en: 'First-time testers stopped when asked for phone login before even viewing a checklist.',
        kn: 'ಪಟ್ಟಿಯನ್ನು ನೋಡುವ ಮುನ್ನವೇ ಫೋನ್ ಲಾಗಿನ್ ಕೇಳಿದ್ದರಿಂದ ಹೊಸ ಬಳಕೆದಾರರು ಹಿಂದೆ ಸರಿದರು.',
        hi: 'सूची देखने से पहले ही फ़ोन लॉगिन माँगे जाने पर नए उपयोगकर्ता रुक गए।',
      },
      civicStepAction: {
        en: 'Fixed with Guest-First zero-login access across all 9 services, DocScan, Scheme Matcher, and Office-Ready packet.',
        kn: 'ಎಲ್ಲಾ 9 ಸೇವೆಗಳು, ಡಾಕ್‌ಸ್ಕ್ಯಾನ್ ಮತ್ತು ಯೋಜನೆ ಹೊಂದಾಣಿಕೆಗೆ ಲಾಗಿನ್-ರಹಿತ ಅತಿಥಿ ಪ್ರವೇಶ ನೀಡಲಾಗಿದೆ.',
        hi: 'सभी 9 सेवाओं, डॉकस्कैन और योजना मैचर में बिना लॉगिन गेस्ट-फ़र्स्ट पहुँच दी गई।',
      },
      routeHint: 'home',
    },
    {
      id: 'neg-2',
      title: { en: 'No visible official source, fee, or freshness date', kn: 'ಅಧಿಕೃತ ಮೂಲ, ಶುಲ್ಕ ಮತ್ತು ದಿನಾಂಕ ಕಾಣುತ್ತಿರಲಿಲ್ಲ', hi: 'सरकारी स्रोत, शुल्क व तारीख़ नहीं दिखते थे' },
      finding: {
        en: 'Testers asked "How do I know this fee is real and not outdated?"',
        kn: '"ಈ ಶುಲ್ಕ ನಿಜವೇ ಮತ್ತು ಹಳೆಯದಾಗಿಲ್ಲ ಎಂದು ಹೇಗೆ ನಂಬುವುದು?" ಎಂದು ಪ್ರಶ್ನಿಸಿದರು.',
        hi: 'उपयोगकर्ताओं ने पूछा "मैं कैसे मानूँ कि यह शुल्क असली और ताज़ा है?"',
      },
      civicStepAction: {
        en: 'Fixed with the signature Trust Card on every service, helpline links, zero-bribe notice, and "Review soon" staleness alerts.',
        kn: 'ಪ್ರತಿ ಸೇವೆಯಲ್ಲಿ ವಿಶ್ವಾಸ ಕಾರ್ಡ್, ಸಹಾಯವಾಣಿ, ಲಂಚ-ರಹಿತ ಎಚ್ಚರಿಕೆ ಮತ್ತು ಹಳೆಯ-ನಿಯಮ ಸೂಚನೆ ಸೇರಿಸಲಾಗಿದೆ.',
        hi: 'हर सेवा पर ट्रस्ट कार्ड, हेल्पलाइन, अवैध-शुल्क चेतावनी और "जल्द समीक्षा" अलर्ट जोड़ा गया।',
      },
      routeHint: 'services',
    },
    {
      id: 'neg-3',
      title: { en: 'Tiny text & dense jargon for seniors', kn: 'ಹಿರಿಯರಿಗೆ ಸಣ್ಣ ಅಕ್ಷರಗಳು ಮತ್ತು ಕಷ್ಟಕರ ಪದಗಳು', hi: 'वरिष्ठों के लिए छोटे अक्षर व कठिन शब्द' },
      finding: {
        en: 'Users like Lakshmi struggled with 13px text and words like "Self-Attested" or "RD Number."',
        kn: 'ಲಕ್ಷ್ಮಿ ಅವರಂತಹ ಬಳಕೆದಾರರಿಗೆ ಸಣ್ಣ ಅಕ್ಷರಗಳು ಮತ್ತು "ಸ್ವಯಂ-ದೃಢೀಕೃತ" / "RD ಸಂಖ್ಯೆ" ಪದಗಳು ಕಷ್ಟವಾದವು.',
        hi: 'लक्ष्मी जैसे उपयोगकर्ताओं को छोटे अक्षरों और "सेल्फ़-अटेस्टेड" जैसे शब्दों में दिक्कत हुई।',
      },
      civicStepAction: {
        en: 'Fixed with Simple Mode (52px controls, high contrast, bigger fonts), Plain Words toggle, and 10-term dotted Glossary.',
        kn: 'ಸರಳ ಮೋಡ್ (52px ಬಟನ್, ದೊಡ್ಡ ಅಕ್ಷರ), ಸರಳ ಪದಗಳ ಟಾಗಲ್ ಮತ್ತು 10 ಪದಗಳ ಪದಕೋಶದೊಂದಿಗೆ ಸರಿಪಡಿಸಲಾಗಿದೆ.',
        hi: 'सरल मोड (52px बटन, बड़े अक्षर), आसान शब्द टॉगल और 10 शब्दों के शब्दकोश से सुधारा गया।',
      },
      routeHint: 'home',
    },
    {
      id: 'neg-4',
      title: { en: 'DocScan felt like a static mockup with privacy fears', kn: 'ಡಾಕ್‌ಸ್ಕ್ಯಾನ್ ಗೌಪ್ಯತೆ ಭಯ ಉಂಟುಮಾಡಿತ್ತು', hi: 'डॉकस्कैन से गोपनीयता का डर लगा' },
      finding: {
        en: 'Users hesitated to upload real Aadhaar scans without knowing where the files go.',
        kn: 'ಫೈಲ್‌ಗಳು ಎಲ್ಲಿಗೆ ಹೋಗುತ್ತವೆ ಎಂದು ತಿಳಿಯದೆ ನಿಜವಾದ ಆಧಾರ್ ಸ್ಕ್ಯಾನ್ ಅಪ್‌ಲೋಡ್ ಮಾಡಲು ಹಿಂಜರಿದರು.',
        hi: 'फ़ाइलें कहाँ जाएँगी यह जाने बिना लोगों ने असली आधार अपलोड करने से मना किया।',
      },
      civicStepAction: {
        en: 'Fixed with real client-side browser inspection (zero upload), clear badge, and safe simulated sample checks.',
        kn: 'ಶೂನ್ಯ-ಅಪ್‌ಲೋಡ್ ಬ್ರೌಸರ್ ಪರಿಶೀಲನೆ, ಸ್ಪಷ್ಟ ಗೌಪ್ಯತೆ ಬ್ಯಾಡ್ಜ್ ಮತ್ತು ಸುರಕ್ಷಿತ ಮಾದರಿ ಪರಿಶೀಲನೆ ನೀಡಲಾಗಿದೆ.',
        hi: 'ज़ीरो-अपलोड ब्राउज़र जाँच, साफ़ सुरक्षा बैज और डेमो जाँच विकल्प दिया गया।',
      },
      routeHint: 'scan',
    },
    {
      id: 'neg-5',
      title: { en: 'Missing offline resilience & post-visit tracking', kn: 'ಆಫ್‌ಲೈನ್ ಬೆಂಬಲ ಮತ್ತು ಅರ್ಜಿ ಟ್ರ್ಯಾಕಿಂಗ್ ಇರಲಿಲ್ಲ', hi: 'ऑफ़लाइन सुविधा व ट्रैकिंग नहीं थी' },
      finding: {
        en: 'Testers wanted checklists to open inside crowded offices with weak network and to track submitted applications.',
        kn: 'ನೆಟ್‌ವರ್ಕ್ ಕಡಿಮೆ ಇರುವ ಕಚೇರಿಗಳಲ್ಲೂ ಪಟ್ಟಿ ತೆರೆಯಬೇಕು ಮತ್ತು ಅರ್ಜಿ ಸ್ಥಿತಿ ನೋಡಬೇಕು ಎಂದು ಬಯಸಿದರು.',
        hi: 'लोग कमजोर नेटवर्क वाले दफ़्तर में भी सूची खोलना और आवेदन स्थिति देखना चाहते थे।',
      },
      civicStepAction: {
        en: 'Fixed with PWA Service Worker caching, offline indicator banner, printable packet, and Track Applications dashboard.',
        kn: 'PWA ಆಫ್‌ಲೈನ್ ಕ್ಯಾಶಿಂಗ್, ಆಫ್‌ಲೈನ್ ಬ್ಯಾನರ್, ಮುದ್ರಣ ಪ್ಯಾಕೆಟ್ ಮತ್ತು ಅರ್ಜಿ ಟ್ರ್ಯಾಕರ್ ಸೇರಿಸಲಾಗಿದೆ.',
        hi: 'PWA ऑफ़लाइन कैशिंग, ऑफ़लाइन बैनर, प्रिंट पैकेट और आवेदन ट्रैकर जोड़ा गया।',
      },
      routeHint: 'office-ready',
    },
  ] as UsabilityItem[],
};

export const ORIGINAL_PROTOTYPE_SCREENS: PrototypeScreen[] = [
  {
    number: 1,
    name: 'Splash Screen',
    summary: { en: 'Logo intro and calm mission tagline', kn: 'ಲೋಗೋ ಪರಿಚಯ ಮತ್ತು ಶಾಂತ ಘೋಷವಾಕ್ಯ', hi: 'लोगो परिचय व शांत टैगलाइन' },
    webMapping: { en: 'Instant Home arrival with CivicStep header', kn: 'ಸಿವಿಕ್‌ಸ್ಟೆಪ್ ಹೆಡರ್‌ನೊಂದಿಗೆ ತಕ್ಷಣದ ಮುಖಪುಟ', hi: 'सिविकस्टेप हेडर सहित तुरंत होम पेज' },
  },
  {
    number: 2,
    name: 'Language + Login',
    summary: { en: 'Language picker coupled with mandatory login', kn: 'ಭಾಷಾ ಆಯ್ಕೆ ಮತ್ತು ಕಡ್ಡಾಯ ಲಾಗಿನ್', hi: 'भाषा चयन व जबरन लॉगिन' },
    webMapping: { en: 'Rebuilt as Guest-First modal + header switcher', kn: 'ಅತಿಥಿ-ಮೊದಲು ಮಾಡಲ್ ಮತ್ತು ಹೆಡರ್ ಸ್ವಿಚರ್ ಆಗಿ ಬದಲಾವಣೆ', hi: 'गेस्ट-फ़र्स्ट मॉडल व हेडर स्विचर में बदला गया' },
  },
  {
    number: 3,
    name: 'Home Dashboard',
    summary: { en: 'Quick grid of common citizen services', kn: 'ಸಾಮಾನ್ಯ ನಾಗರಿಕ ಸೇವೆಗಳ ತ್ವರಿತ ಗ್ರಿಡ್', hi: 'सामान्य नागरिक सेवाओं की ग्रिड' },
    webMapping: { en: 'Life situations, 9 services, 5-step tracker & personas', kn: 'ಜೀವನ-ಸನ್ನಿವೇಶ, 9 ಸೇವೆಗಳು, 5-ಹಂತದ ಟ್ರ್ಯಾಕರ್ ಮತ್ತು ಮಾದರಿಗಳು', hi: 'जीवन-स्थिति, 9 सेवाएँ, 5-चरण ट्रैकर व डेमो प्रोफ़ाइल' },
  },
  {
    number: 4,
    name: 'Sahaya Voice Assist',
    summary: { en: 'Multilingual conversational voice helper', kn: 'ಬಹುಭಾಷಾ ಧ್ವನಿ ಸಹಾಯಕ', hi: 'बहुभाषी वॉइस सहायक' },
    webMapping: { en: 'Voice Assist route with Web Speech + TTS + chips', kn: 'ವೆಬ್ ಸ್ಪೀಚ್ + TTS + ತ್ವರಿತ ಪ್ರಶ್ನೆಗಳ ಧ್ವನಿ ಪುಟ', hi: 'वेब स्पीच + TTS + त्वरित सवालों वाला वॉइस पेज' },
  },
  {
    number: 5,
    name: 'Scheme Matcher',
    summary: { en: 'Eligibility filter for welfare schemes', kn: 'ಕಲ್ಯಾಣ ಯೋಜನೆಗಳ ಅರ್ಹತಾ ಫಿಲ್ಟರ್', hi: 'कल्याणकारी योजनाओं का पात्रता फ़िल्टर' },
    webMapping: { en: '10 Karnataka & Central schemes matched live', kn: '10 ಕರ್ನಾಟಕ ಮತ್ತು ಕೇಂದ್ರ ಯೋಜನೆಗಳ ನೇರ ಹೊಂದಾಣಿಕೆ', hi: '10 कर्नाटक व केंद्र योजनाओं का लाइव मिलान' },
  },
  {
    number: 6,
    name: 'DocScan AI',
    summary: { en: 'Camera/file document verification concept', kn: 'ದಾಖಲೆ ಪರಿಶೀಲನಾ ಪರಿಕಲ್ಪನೆ', hi: 'दस्तावेज़ जाँच अवधारणा' },
    webMapping: { en: 'Zero-upload local browser inspector + sample mode', kn: 'ಶೂನ್ಯ-ಅಪ್‌ಲೋಡ್ ಸ್ಥಳೀಯ ಪರಿಶೀಲನೆ + ಮಾದರಿ ಮೋಡ್', hi: 'ज़ीरो-अपलोड स्थानीय जाँच + डेमो मोड' },
  },
  {
    number: 7,
    name: 'Office-Ready Verification',
    summary: { en: 'Checklist readiness before office travel', kn: 'ಕಚೇರಿ ಭೇಟಿ ಮುನ್ನ ಪಟ್ಟಿ ಸಿದ್ಧತೆ', hi: 'दफ़्तर जाने से पहले सूची तैयारी' },
    webMapping: { en: 'Printable packet, folder order, centres & bribe shield', kn: 'ಮುದ್ರಣ ಪ್ಯಾಕೆಟ್, ಫೋಲ್ಡರ್ ಕ್ರಮ, ಕೇಂದ್ರಗಳು ಮತ್ತು ಶುಲ್ಕ ರಕ್ಷಣೆ', hi: 'प्रिंट पैकेट, फ़ोल्डर क्रम, केंद्र व अवैध-शुल्क सुरक्षा' },
  },
  {
    number: 8,
    name: 'Flexi-Lang Toggle',
    summary: { en: 'On-the-fly EN / KN / HI toggle screen', kn: 'ತಕ್ಷಣದ EN / KN / HI ಬದಲಾವಣಾ ಪರದೆ', hi: 'तुरंत EN / KN / HI टॉगल स्क्रीन' },
    webMapping: { en: 'Global header toggle + Plain Words + Simple Mode', kn: 'ಜಾಗತಿಕ ಹೆಡರ್ ಟಾಗಲ್ + ಸರಳ ಪದಗಳು + ಸರಳ ಮೋಡ್', hi: 'ग्लोबल हेडर टॉगल + आसान शब्द + सरल मोड' },
  },
  {
    number: 9,
    name: 'Trusted Co-Pilot',
    summary: { en: 'Family/CSC helper sharing flow', kn: 'ಕುಟುಂಬ/CSC ಸಹಾಯಕ ಹಂಚಿಕೆ', hi: 'परिवार/CSC सहायक साझाकरण' },
    webMapping: { en: 'Revocable expiring tokens, permissions & audit log', kn: 'ರದ್ದುಗೊಳಿಸಬಹುದಾದ ಟೋಕನ್, ಅನುಮತಿ ಮತ್ತು ಚಟುವಟಿಕೆ ದಾಖಲೆ', hi: 'रद्द करने योग्य टोकन, अनुमतियाँ व गतिविधि लॉग' },
  },
];
