export type FamilyRelation = 'Self' | 'Parent' | 'Spouse' | 'Child' | 'Sibling' | 'Other';

export interface FamilyMember {
  id: string;
  name: string;
  relation: FamilyRelation;
  ageGroup: 'Child (0–17)' | 'Young Adult (18–25)' | 'Adult (26–59)' | 'Senior (60+)';
  state?: string;
  tags: string[];
  createdAt: string;
}

export const FAMILY_TAGS = [
  'Student',
  'Working',
  'Farmer',
  'Senior Citizen',
  'Woman',
  'Newborn',
] as const;

export const FAMILY_STORAGE_KEY = 'civicstep_family_profiles_v1';

export function loadFamilyProfiles(): FamilyMember[] {
  try {
    const raw = window.localStorage.getItem(FAMILY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as FamilyMember[]) : [];
  } catch {
    return [];
  }
}

export function saveFamilyProfiles(profiles: FamilyMember[]): void {
  try {
    window.localStorage.setItem(FAMILY_STORAGE_KEY, JSON.stringify(profiles));
  } catch {
    // Ignore storage quota errors
  }
}

export interface RenewalRecord {
  id: string;
  docName: string;
  category: 'Identity' | 'Certificate' | 'Vehicle' | 'Health' | 'Education' | 'Other';
  ownerName: string;
  ownerId?: string;
  expiryDate: string; // YYYY-MM-DD
  note?: string;
  createdAt: string;
}

export const RENEWAL_PRESETS: Array<{
  docName: string;
  category: RenewalRecord['category'];
  defaultMonths: number;
  note: string;
}> = [
  {
    docName: 'Income Certificate',
    category: 'Certificate',
    defaultMonths: 12,
    note: 'Usually valid for 1 financial year for scholarships and fee waivers.',
  },
  {
    docName: 'EWS Certificate',
    category: 'Certificate',
    defaultMonths: 12,
    note: 'Must be renewed every financial year.',
  },
  {
    docName: 'Passport',
    category: 'Identity',
    defaultMonths: 120,
    note: 'Apply for renewal up to 9–12 months before expiry.',
  },
  {
    docName: 'Driving Licence (DL)',
    category: 'Vehicle',
    defaultMonths: 240,
    note: 'Check validity for non-transport vs commercial class.',
  },
  {
    docName: 'Vehicle Insurance / PUC',
    category: 'Vehicle',
    defaultMonths: 12,
    note: 'Carry digital copy in DigiLocker or mParivahan.',
  },
  {
    docName: 'Ayushman / Health Insurance',
    category: 'Health',
    defaultMonths: 12,
    note: 'Verify active coverage before hospital visits.',
  },
];

export interface OfficeLocationType {
  id: string;
  name: string;
  category: 'Identity' | 'Certificates' | 'Travel & Driving' | 'Welfare' | 'Property & Legal';
  mapsQuery: string;
  timings: string;
  appointmentType: 'Online slot required' | 'Walk-in or token' | 'Walk-in available';
  bestTime: string;
  services: string[];
  carryTip: string;
  officialUrl: string;
  checklistQuery: string;
}

export const OFFICE_TYPES: OfficeLocationType[] = [
  {
    id: 'off-ask',
    name: 'Aadhaar Seva Kendra (ASK)',
    category: 'Identity',
    mapsQuery: 'Aadhaar Seva Kendra',
    timings: '9:30 AM – 5:30 PM (Tue closed at select centers)',
    appointmentType: 'Online slot required',
    bestTime: 'Weekday mornings (9:30 – 11:00 AM)',
    services: ['New Aadhaar', 'Mobile Number Link', 'Biometric & Photo Update', 'Address Change'],
    carryTip: 'Bring original address proof + Aadhaar-linked phone.',
    officialUrl: 'https://appointments.uidai.gov.in',
    checklistQuery: 'Aadhaar',
  },
  {
    id: 'off-psk',
    name: 'Passport Seva Kendra (PSK / POPSK)',
    category: 'Travel & Driving',
    mapsQuery: 'Passport Seva Kendra',
    timings: '9:30 AM – 4:30 PM (Mon – Fri)',
    appointmentType: 'Online slot required',
    bestTime: 'Arrive 20 minutes before your ARN slot',
    services: ['Fresh Passport', 'Passport Renewal', 'Tatkaal', 'PCC (Police Clearance)'],
    carryTip: 'Carry ARN printout, original Aadhaar, DOB proof & 10th marksheet.',
    officialUrl: 'https://www.passportindia.gov.in',
    checklistQuery: 'Passport',
  },
  {
    id: 'off-rto',
    name: 'RTO / Parivahan Office',
    category: 'Travel & Driving',
    mapsQuery: 'RTO Office',
    timings: '10:00 AM – 5:00 PM (Mon – Sat, 2nd Sat closed)',
    appointmentType: 'Online slot required',
    bestTime: 'Morning slots for driving track tests',
    services: ['Learner Licence', 'Permanent Driving Licence', 'DL Renewal', 'Vehicle RC Transfer'],
    carryTip: 'Bring Parivahan slot receipt, fee slip & Form 1A if 40+.',
    officialUrl: 'https://parivahan.gov.in',
    checklistQuery: 'Driving Licence',
  },
  {
    id: 'off-meeseva',
    name: 'MeeSeva / CSC / e-District Center',
    category: 'Certificates',
    mapsQuery: 'CSC MeeSeva center',
    timings: '9:00 AM – 6:30 PM (Mon – Sat)',
    appointmentType: 'Walk-in or token',
    bestTime: 'Before 12:00 PM to avoid afternoon rush',
    services: ['Income Certificate', 'Caste Certificate', 'Domicile/Residence', 'PAN & Bill Payments'],
    carryTip: 'Carry Aadhaar, Ration card, utility bill & 2 passport photos.',
    officialUrl: 'https://services.india.gov.in',
    checklistQuery: 'Income Certificate',
  },
  {
    id: 'off-tehsildar',
    name: 'Tehsildar / Revenue (MRO) Office',
    category: 'Certificates',
    mapsQuery: 'Tehsildar MRO revenue office',
    timings: '10:30 AM – 5:00 PM (Mon – Fri)',
    appointmentType: 'Walk-in available',
    bestTime: 'Tuesday – Thursday mornings',
    services: ['Land Records', 'Income/Caste Verification', 'EWS Certificate', 'Legal Heir Certificate'],
    carryTip: 'Take acknowledgement slip from CSC/MeeSeva when following up.',
    officialUrl: 'https://services.india.gov.in',
    checklistQuery: 'Caste Certificate',
  },
  {
    id: 'off-municipal',
    name: 'Municipal Corporation / Ward Office',
    category: 'Certificates',
    mapsQuery: 'Municipal Corporation office',
    timings: '10:00 AM – 5:00 PM (Mon – Fri)',
    appointmentType: 'Walk-in or token',
    bestTime: 'Early morning (10:00 – 11:30 AM)',
    services: ['Birth Certificate', 'Death Certificate', 'Property Tax', 'Trade Licence'],
    carryTip: 'Carry hospital discharge slip & parents’ Aadhaar copies.',
    officialUrl: 'https://dc.crsorgi.gov.in',
    checklistQuery: 'Birth Certificate',
  },
  {
    id: 'off-ration',
    name: 'Food & Civil Supplies (Ration Office)',
    category: 'Welfare',
    mapsQuery: 'Food and Civil Supplies Ration office',
    timings: '10:30 AM – 5:00 PM (Mon – Fri)',
    appointmentType: 'Walk-in available',
    bestTime: 'Mid-month (fewer crowds than 1st week)',
    services: ['New Ration Card', 'Add Family Member', 'e-KYC Update', 'Card Transfer'],
    carryTip: 'Bring Aadhaar copies of all family members + family photo.',
    officialUrl: 'https://nfsa.gov.in',
    checklistQuery: 'Ration Card',
  },
  {
    id: 'off-subreg',
    name: 'Sub-Registrar Office',
    category: 'Property & Legal',
    mapsQuery: 'Sub Registrar office',
    timings: '10:30 AM – 5:00 PM (Mon – Fri)',
    appointmentType: 'Online slot required',
    bestTime: 'Booked morning slot',
    services: ['Marriage Registration', 'Property Registration', 'Encumbrance Certificate (EC)'],
    carryTip: 'Witnesses must carry original ID cards + copies.',
    officialUrl: 'https://services.india.gov.in',
    checklistQuery: 'Marriage Certificate',
  },
];

export type PortalAvailability = 'digital' | 'hybrid' | 'office';

export interface DigiLockerDocGuide {
  id: string;
  docName: string;
  issuer: string;
  availability: PortalAvailability;
  platform: 'DigiLocker' | 'myAadhaar' | 'Parivahan / mParivahan' | 'e-District / MeeSeva' | 'Official Portal';
  steps: string;
  officialUrl: string;
  keywords: string[];
}

export const DIGILOCKER_GUIDES: DigiLockerDocGuide[] = [
  {
    id: 'dl-aadhaar',
    docName: 'Aadhaar Card (e-Aadhaar)',
    issuer: 'UIDAI',
    availability: 'digital',
    platform: 'DigiLocker',
    steps: 'Sign in with Aadhaar OTP → Search "UIDAI" → Pull legally valid e-Aadhaar instantly.',
    officialUrl: 'https://www.digilocker.gov.in',
    keywords: ['aadhaar', 'uidai', 'id'],
  },
  {
    id: 'dl-pan',
    docName: 'PAN Verification Record',
    issuer: 'Income Tax Department',
    availability: 'digital',
    platform: 'DigiLocker',
    steps: 'Search "Income Tax Department" → Enter PAN number & name exactly as on card → Fetch.',
    officialUrl: 'https://www.digilocker.gov.in',
    keywords: ['pan', 'tax'],
  },
  {
    id: 'dl-driving',
    docName: 'Driving Licence & Vehicle RC',
    issuer: 'Ministry of Road Transport (Parivahan)',
    availability: 'digital',
    platform: 'Parivahan / mParivahan',
    steps: 'Search "Ministry of Road Transport" in DigiLocker → Enter DL/RC number → Fetch valid copy.',
    officialUrl: 'https://parivahan.gov.in',
    keywords: ['driving', 'licence', 'dl', 'rc', 'vehicle'],
  },
  {
    id: 'dl-marksheets',
    docName: '10th / 12th Marksheets & Passing Certificates',
    issuer: 'CBSE / State Boards / ABC',
    availability: 'digital',
    platform: 'DigiLocker',
    steps: 'Search your Board (CBSE, Telangana SSC, etc.) → Enter Roll Number & Passing Year → Fetch.',
    officialUrl: 'https://www.digilocker.gov.in',
    keywords: ['marksheet', 'school', 'cbse', 'ssc', 'degree', 'college'],
  },
  {
    id: 'dl-ration',
    docName: 'Ration Card',
    issuer: 'State Food & Civil Supplies',
    availability: 'digital',
    platform: 'DigiLocker',
    steps: 'Select your state under "Food & Civil Supplies" → Enter Ration Card ID → Pull record.',
    officialUrl: 'https://nfsa.gov.in',
    keywords: ['ration', 'bpl', 'nfsa'],
  },
  {
    id: 'dl-ayushman',
    docName: 'Ayushman Bharat / ABHA Health ID',
    issuer: 'National Health Authority',
    availability: 'digital',
    platform: 'Official Portal',
    steps: 'Download e-card online via beneficiary.nha.gov.in or link ABHA inside DigiLocker.',
    officialUrl: 'https://beneficiary.nha.gov.in',
    keywords: ['ayushman', 'pmjay', 'health', 'abha'],
  },
  {
    id: 'dl-income-caste',
    docName: 'Income / Caste / Domicile Certificate',
    issuer: 'State Revenue / e-District',
    availability: 'hybrid',
    platform: 'e-District / MeeSeva',
    steps: 'Apply at MeeSeva/CSC or state portal → Once approved, pull signed copy into DigiLocker by certificate number.',
    officialUrl: 'https://services.india.gov.in',
    keywords: ['income', 'caste', 'domicile', 'residence', 'ews', 'certificate'],
  },
  {
    id: 'dl-voter',
    docName: 'e-EPIC (Digital Voter ID)',
    issuer: 'Election Commission of India',
    availability: 'hybrid',
    platform: 'Official Portal',
    steps: 'Register online via voters.eci.gov.in → Download e-EPIC PDF after BLO verification.',
    officialUrl: 'https://voters.eci.gov.in',
    keywords: ['voter', 'epic', 'election'],
  },
  {
    id: 'dl-passport',
    docName: 'Passport (Fresh / Renewal)',
    issuer: 'Ministry of External Affairs',
    availability: 'office',
    platform: 'Official Portal',
    steps: 'Fill form & book slot online at passportindia.gov.in → Physical biometric visit at PSK is mandatory.',
    officialUrl: 'https://www.passportindia.gov.in',
    keywords: ['passport', 'psk', 'travel'],
  },
  {
    id: 'dl-aadhaar-bio',
    docName: 'Aadhaar Mobile Link / Biometric Update',
    issuer: 'UIDAI',
    availability: 'office',
    platform: 'myAadhaar',
    steps: 'Address can be updated online, but mobile number, photo, and fingerprints require visiting an Aadhaar Seva Kendra.',
    officialUrl: 'https://appointments.uidai.gov.in',
    keywords: ['aadhaar', 'mobile', 'biometric', 'photo'],
  },
  {
    id: 'dl-marriage',
    docName: 'Marriage Registration Certificate',
    issuer: 'Sub-Registrar / Municipal Office',
    availability: 'office',
    platform: 'Official Portal',
    steps: 'Requires in-person visit with both partners and 2–3 witnesses with original IDs.',
    officialUrl: 'https://services.india.gov.in',
    keywords: ['marriage', 'wedding', 'sub registrar'],
  },
];

export const CHECKLIST_STORAGE_KEY = 'civicstep_saved_checklists_v1';
export const RENEWAL_STORAGE_KEY = 'civicstep_renewal_alerts_v1';
export const DIGILOCKER_FETCHED_KEY = 'civicstep_digilocker_fetched_v1';

export interface SavedChecklistSummary {
  id: string;
  templateId: string;
  title: string;
  plainTitle: string;
  ownerName?: string;
  updatedAt: string;
  items: Array<{ id: string; checked: boolean }>;
}

export function loadSavedChecklistSummaries(): SavedChecklistSummary[] {
  try {
    const raw = window.localStorage.getItem(CHECKLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedChecklistSummary[]) : [];
  } catch {
    return [];
  }
}

export function loadRenewalRecords(): RenewalRecord[] {
  try {
    const raw = window.localStorage.getItem(RENEWAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RenewalRecord[]) : [];
  } catch {
    return [];
  }
}

export function loadFetchedDigiLockerIds(): string[] {
  try {
    const raw = window.localStorage.getItem(DIGILOCKER_FETCHED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}

export function daysUntilDate(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${dateStr}T00:00:00`);
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function isChecklistLabelInDigiLocker(label: string, fetchedIds: string[]): boolean {
  if (fetchedIds.length === 0) return false;
  const lower = label.toLowerCase();
  return DIGILOCKER_GUIDES.some(
    (doc) =>
      fetchedIds.includes(doc.id) &&
      doc.keywords.some((kw) => kw.length >= 3 && lower.includes(kw))
  );
}

export function buildGoogleMapsUrl(officeQuery: string, location: string): string {
  const full = location.trim() ? `${officeQuery} near ${location.trim()}` : `${officeQuery} near me`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(full)}`;
}

export function buildWhatsAppShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function buildSmsShareUrl(text: string): string {
  return `sms:?body=${encodeURIComponent(text)}`;
}
