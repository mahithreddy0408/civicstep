import React, { useState } from 'react';
import {
  CheckCircle2,
  Database,
  EyeOff,
  Lock,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Badge, Button, Modal } from '../ui';

const COPY = {
  title: {
    en: 'On-Device Privacy Vault',
    kn: 'ಸಾಧನದಲ್ಲೇ ಗೌಪ್ಯತೆ ರಕ್ಷಣೆ',
    hi: 'डिवाइस पर गोपनीयता वॉल्ट',
  },
  desc: {
    en: 'Zero-upload architecture. Your checklists, document checks, and drafts stay exclusively in this browser.',
    kn: 'ಶೂನ್ಯ-ಅಪ್‌ಲೋಡ್ ವ್ಯವಸ್ಥೆ. ನಿಮ್ಮ ಪಟ್ಟಿ, ದಾಖಲೆ ಪರಿಶೀಲನೆ ಮತ್ತು ಡ್ರಾಫ್ಟ್ ಈ ಬ್ರೌಸರ್‌ನಲ್ಲೇ ಉಳಿಯುತ್ತವೆ.',
    hi: 'ज़ीरो-अपलोड तकनीक। आपकी सूचियाँ, दस्तावेज़ जाँच और ड्राफ़्ट केवल इसी ब्राउज़र में रहते हैं।',
  },
  zeroUploadTitle: {
    en: 'No server uploads or OTP harvesting',
    kn: 'ಸರ್ವರ್ ಅಪ್‌ಲೋಡ್ ಅಥವಾ OTP ಸಂಗ್ರಹ ಇಲ್ಲ',
    hi: 'कोई सर्वर अपलोड या OTP संग्रह नहीं',
  },
  zeroUploadBody: {
    en: 'CivicStep runs 100% client-side. We never upload your Aadhaar, photos, or phone number to any remote server or third-party AI.',
    kn: 'ಸಿವಿಕ್‌ಸ್ಟೆಪ್ ಸಂಪೂರ್ಣವಾಗಿ ನಿಮ್ಮ ಸಾಧನದಲ್ಲೇ ಕೆಲಸ ಮಾಡುತ್ತದೆ. ಆಧಾರ್, ಫೋಟೋ ಅಥವಾ ಫೋನ್ ಸಂಖ್ಯೆಯನ್ನು ಎಲ್ಲಿಯೂ ಕಳುಹಿಸುವುದಿಲ್ಲ.',
    hi: 'सिविकस्टेप 100% आपके डिवाइस पर चलता है। आधार, फ़ोटो या फ़ोन नंबर किसी भी सर्वर पर नहीं भेजा जाता।',
  },
  consentLabel: {
    en: 'DocScan On-Device Consent',
    kn: 'ಡಾಕ್‌ಸ್ಕ್ಯಾನ್ ಸಾಧನದಲ್ಲೇ ಪರಿಶೀಲನೆ ಒಪ್ಪಿಗೆ',
    hi: 'डॉकस्कैन लोकल जाँच सहमति',
  },
  consentHint: {
    en: 'Allow local browser inspection of file size, type, and dimensions when using DocScan.',
    kn: 'ಡಾಕ್‌ಸ್ಕ್ಯಾನ್ ಬಳಸುವಾಗ ಫೈಲ್ ಗಾತ್ರ ಮತ್ತು ಪ್ರಕಾರವನ್ನು ಬ್ರೌಸರ್‌ನಲ್ಲೇ ಪರಿಶೀಲಿಸಲು ಅನುಮತಿಸಿ.',
    hi: 'डॉकस्कैन इस्तेमाल करते समय फ़ाइल साइज व प्रकार की जाँच केवल ब्राउज़र में करने की अनुमति दें।',
  },
  summaryTitle: {
    en: 'Stored locally on this device',
    kn: 'ಈ ಸಾಧನದಲ್ಲಿ ಉಳಿಸಿದ ಮಾಹಿತಿ',
    hi: 'इस डिवाइस पर सहेजा गया डेटा',
  },
  clearBtn: {
    en: 'Clear all local data',
    kn: 'ಎಲ್ಲಾ ಸ್ಥಳೀಯ ಡೇಟಾ ಅಳಿಸಿ',
    hi: 'सारा लोकल डेटा हटाएँ',
  },
  confirmClear: {
    en: 'Yes, erase everything',
    kn: 'ಹೌದು, ಎಲ್ಲಾ ಅಳಿಸಿ',
    hi: 'हाँ, सब मिटा दें',
  },
  cancel: { en: 'Cancel', kn: 'ರದ್ದು', hi: 'रद्द करें' },
  close: { en: 'Done', kn: 'ಸರಿ', hi: 'ठीक है' },
} as const;

export const PrivacyVaultModal: React.FC = () => {
  const {
    lang,
    privacyModalOpen,
    setPrivacyModalOpen,
    docConsentGiven,
    setDocConsentGiven,
    docStatuses,
    scanResults,
    formDraft,
    copilotTokens,
    completedSteps,
    resetAllData,
  } = useApp();

  const [confirmingReset, setConfirmingReset] = useState(false);

  const savedDocCount = Object.keys(docStatuses).length;
  const savedScanCount = Object.keys(scanResults).length;
  const savedStepCount = Object.values(completedSteps).filter(Boolean).length;
  const savedFieldCount = Object.entries(formDraft).filter(
    ([key, val]) => key !== 'serviceId' && key !== 'district' && String(val).trim().length > 0
  ).length;
  const activeTokenCount = copilotTokens.filter((tok) => !tok.revoked).length;

  const handleClose = () => {
    setConfirmingReset(false);
    setPrivacyModalOpen(false);
  };

  return (
    <Modal
      open={privacyModalOpen}
      onClose={handleClose}
      title={COPY.title[lang]}
      description={COPY.desc[lang]}
      size="md"
      footer={
        <>
          {!confirmingReset ? (
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<Trash2 className="h-4 w-4 text-[#B91C1C]" />}
              className="text-[#B91C1C] hover:bg-[#FDECEC] mr-auto"
              onClick={() => setConfirmingReset(true)}
            >
              {COPY.clearBtn[lang]}
            </Button>
          ) : (
            <div className="flex items-center gap-2 mr-auto">
              <Button
                variant="danger"
                size="sm"
                leftIcon={<Trash2 className="h-4 w-4" />}
                onClick={() => {
                  setConfirmingReset(false);
                  resetAllData();
                }}
              >
                {COPY.confirmClear[lang]}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirmingReset(false)}
              >
                {COPY.cancel[lang]}
              </Button>
            </div>
          )}
          <Button variant="primary" size="sm" onClick={handleClose}>
            {COPY.close[lang]}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {/* Trust guarantee banner */}
        <div className="rounded-[14px] border border-[#BCE3D2] bg-[#E5F5EE]/80 p-4 flex items-start gap-3">
          <div className="h-9 w-9 rounded-xl bg-white border border-[#BCE3D2] flex items-center justify-center shrink-0">
            <ShieldCheck className="h-5 w-5 text-[#0F7A52]" aria-hidden="true" />
          </div>
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-bold text-[#0E2A47]">
                {COPY.zeroUploadTitle[lang]}
              </p>
              <Badge variant="emerald" size="sm" dot>
                100% Local
              </Badge>
            </div>
            <p className="text-xs sm:text-sm text-[#43566A] leading-relaxed">
              {COPY.zeroUploadBody[lang]}
            </p>
          </div>
        </div>

        {/* Consent toggle */}
        <label className="flex items-start justify-between gap-4 rounded-[14px] border border-[#E2E8E5] bg-white p-4 cursor-pointer hover:border-[#BDD1C9] transition-colors">
          <div className="flex items-start gap-3 min-w-0">
            <EyeOff className="h-5 w-5 text-[#1E6B5C] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[#0E2A47]">
                {COPY.consentLabel[lang]}
              </p>
              <p className="text-xs text-[#43566A] mt-0.5 leading-relaxed">
                {COPY.consentHint[lang]}
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={docConsentGiven}
            onChange={(e) => setDocConsentGiven(e.target.checked)}
            className="mt-1 h-5 w-5 shrink-0 rounded accent-[#1E6B5C] cursor-pointer"
          />
        </label>

        {/* Storage summary */}
        <div className="rounded-[14px] border border-[#E2E8E5] bg-[#F6F8F7] p-4">
          <div className="flex items-center gap-2 mb-3">
            <Database className="h-4 w-4 text-[#0E2A47]" aria-hidden="true" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#43566A]">
              {COPY.summaryTitle[lang]}
            </h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-xl bg-white border border-[#E2E8E5] px-3 py-2.5">
              <p className="text-lg font-extrabold text-[#0E2A47] tabular-nums-civic">
                {savedFieldCount}
              </p>
              <p className="text-[11px] font-medium text-[#64748B]">Draft fields</p>
            </div>
            <div className="rounded-xl bg-white border border-[#E2E8E5] px-3 py-2.5">
              <p className="text-lg font-extrabold text-[#0E2A47] tabular-nums-civic">
                {savedDocCount}
              </p>
              <p className="text-[11px] font-medium text-[#64748B]">Doc checks</p>
            </div>
            <div className="rounded-xl bg-white border border-[#E2E8E5] px-3 py-2.5">
              <p className="text-lg font-extrabold text-[#0E2A47] tabular-nums-civic">
                {savedStepCount + savedScanCount}
              </p>
              <p className="text-[11px] font-medium text-[#64748B]">Steps & scans</p>
            </div>
            <div className="rounded-xl bg-white border border-[#E2E8E5] px-3 py-2.5">
              <p className="text-lg font-extrabold text-[#0E2A47] tabular-nums-civic">
                {activeTokenCount}
              </p>
              <p className="text-[11px] font-medium text-[#64748B]">Active tokens</p>
            </div>
          </div>
        </div>

        {/* Security footer hints */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#64748B]">
          <span className="inline-flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 text-[#1E6B5C]" aria-hidden="true" />
            Stored under localStorage (`civicstep_*`)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#0F7A52]" aria-hidden="true" />
            Works completely offline
          </span>
        </div>

        {confirmingReset && (
          <div className="rounded-xl border border-[#F3BFBF] bg-[#FDECEC] px-3.5 py-2.5 text-xs font-medium text-[#B91C1C]">
            This will remove all saved checklists, form drafts, scan logs, and Co-Pilot tokens on this device and return you to onboarding.
          </div>
        )}
      </div>
    </Modal>
  );
};

export default PrivacyVaultModal;
