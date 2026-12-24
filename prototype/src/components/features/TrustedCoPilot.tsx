import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ClipboardCopy,
  Eye,
  KeyRound,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SERVICES_BY_ID } from '../../data';
import type { CoPilotToken, Language } from '../../types/civic';
import { formatTimeRemaining } from '../../utils/storage';
import { Badge, Button, Card, Modal } from '../ui';

const COPY: Record<
  Language,
  {
    title: string;
    subtitle: string;
    securityNote: string;
    createHeading: string;
    helperNameLabel: string;
    helperNamePlaceholder: string;
    relationshipLabel: string;
    relOptions: Record<CoPilotToken['relationship'], string>;
    durationLabel: string;
    durOptions: Record<CoPilotToken['durationHours'], string>;
    permsLabel: string;
    permChecklist: string;
    permForms: string;
    permDocsMeta: string;
    createBtn: string;
    activeHeading: string;
    emptyActive: string;
    copyToken: string;
    previewBtn: string;
    revokeBtn: string;
    revokedBadge: string;
    expiredBadge: string;
    auditHeading: string;
    noLogs: string;
    previewTitle: string;
    previewDesc: string;
    previewReadOnly: string;
    previewChecklistTitle: string;
    previewDraftTitle: string;
    previewDocsMetaTitle: string;
    previewNoDownloads: string;
    tokenCreatedToast: string;
    tokenCopiedToast: string;
    tokenRevokedToast: string;
    nameRequiredToast: string;
    permRequiredToast: string;
  }
> = {
  en: {
    title: 'Trusted Co-Pilot Access',
    subtitle:
      'Let a family member, CSC operator, or field worker help you prepare — with a temporary, revocable token and zero password sharing.',
    securityNote:
      'Helper cannot see your password, OTP, or submit applications without your approval.',
    createHeading: 'Create Temporary Access Token',
    helperNameLabel: 'Helper Name',
    helperNamePlaceholder: 'e.g., Priya (Daughter) or Kiran CSC',
    relationshipLabel: 'Relationship',
    relOptions: {
      relative: 'Relative',
      csc_agent: 'CSC Agent',
      field_worker: 'Field Worker',
    },
    durationLabel: 'Duration',
    durOptions: {
      1: '1 hour',
      24: '24 hours',
      168: '7 days',
    },
    permsLabel: 'Permissions (Choose what helper can see)',
    permChecklist: 'View document checklist',
    permForms: 'Help fill form drafts',
    permDocsMeta: 'View document names only — never downloads',
    createBtn: 'Generate Access Token',
    activeHeading: 'Delegated Sessions',
    emptyActive:
      'No active helper tokens yet. Create one above to share scoped, temporary access.',
    copyToken: 'Copy',
    previewBtn: 'Preview Helper View',
    revokeBtn: 'Revoke Access',
    revokedBadge: 'Revoked',
    expiredBadge: 'Expired',
    auditHeading: 'Access Audit Log',
    noLogs: 'No helper actions logged yet.',
    previewTitle: 'Helper View Preview (Read-Only Scope)',
    previewDesc:
      'This simulates exactly what your trusted helper sees when they open your token.',
    previewReadOnly: 'Passwords, OTPs, and final submission are strictly blocked.',
    previewChecklistTitle: 'Document Checklist',
    previewDraftTitle: 'Shared Form Draft Fields',
    previewDocsMetaTitle: 'Document Names Only',
    previewNoDownloads: 'Downloads disabled — names only',
    tokenCreatedToast: 'Temporary Co-Pilot token created',
    tokenCopiedToast: 'Access token copied to clipboard',
    tokenRevokedToast: 'Access revoked immediately',
    nameRequiredToast: 'Please enter the helper’s name',
    permRequiredToast: 'Select at least one permission',
  },
  kn: {
    title: 'ವಿಶ್ವಾಸಾರ್ಹ ಕೋ-ಪೈಲಟ್ ಪ್ರವೇಶ',
    subtitle:
      'ಪಾಸ್‌ವರ್ಡ್ ಹಂಚಿಕೊಳ್ಳದೆ ಕುಟುಂಬ ಸದಸ್ಯರು, CSC ಆಪರೇಟರ್ ಅಥವಾ ಕ್ಷೇತ್ರ ಕಾರ್ಯಕರ್ತರಿಗೆ ತಾತ್ಕಾಲಿಕ ಟೋಕನ್ ಮೂಲಕ ಸಹಾಯ ಮಾಡಲು ಅನುಮತಿ ನೀಡಿ.',
    securityNote:
      'ಸಹಾಯಕರಿಗೆ ನಿಮ್ಮ ಪಾಸ್‌ವರ್ಡ್, OTP ಕಾಣುವುದಿಲ್ಲ ಮತ್ತು ನಿಮ್ಮ ಅನುಮತಿಯಿಲ್ಲದೆ ಅರ್ಜಿ ಸಲ್ಲಿಸಲು ಸಾಧ್ಯವಿಲ್ಲ.',
    createHeading: 'ತಾತ್ಕಾಲಿಕ ಪ್ರವೇಶ ಟೋಕನ್ ರಚಿಸಿ',
    helperNameLabel: 'ಸಹಾಯಕರ ಹೆಸರು',
    helperNamePlaceholder: 'ಉದಾ: ಪ್ರಿಯಾ (ಮಗಳು) ಅಥವಾ ಕಿರಣ್ CSC',
    relationshipLabel: 'ಸಂಬಂಧ',
    relOptions: {
      relative: 'ಸಂಬಂಧಿಕರು',
      csc_agent: 'CSC ಏಜೆಂಟ್',
      field_worker: 'ಕ್ಷೇತ್ರ ಕಾರ್ಯಕರ್ತ',
    },
    durationLabel: 'ಅವಧಿ',
    durOptions: {
      1: '1 ಗಂಟೆ',
      24: '24 ಗಂಟೆ',
      168: '7 ದಿನಗಳು',
    },
    permsLabel: 'ಅನುಮತಿಗಳು',
    permChecklist: 'ದಾಖಲೆ ಚೆಕ್‌ಲಿಸ್ಟ್ ನೋಡಿ',
    permForms: 'ಫಾರ್ಮ್ ಡ್ರಾಫ್ಟ್ ತುಂಬಲು ಸಹಾಯ ಮಾಡಿ',
    permDocsMeta: 'ದಾಖಲೆ ಹೆಸರುಗಳು ಮಾತ್ರ — ಡೌನ್‌ಲೋಡ್ ಇಲ್ಲ',
    createBtn: 'ಟೋಕನ್ ರಚಿಸಿ',
    activeHeading: 'ಸಕ್ರಿಯ ಸೆಷನ್‌ಗಳು',
    emptyActive: 'ಇನ್ನೂ ಯಾವುದೇ ಸಕ್ರಿಯ ಟೋಕನ್ ಇಲ್ಲ. ಮೇಲೆ ಹೊಸ ಟೋಕನ್ ರಚಿಸಿ.',
    copyToken: 'ಕಾಪಿ',
    previewBtn: 'ಸಹಾಯಕರ ನೋಟ ಪೂರ್ವವೀಕ್ಷಣೆ',
    revokeBtn: 'ಪ್ರವೇಶ ರದ್ದುಗೊಳಿಸಿ',
    revokedBadge: 'ರದ್ದಾಗಿದೆ',
    expiredBadge: 'ಅವಧಿ ಮುಗಿದಿದೆ',
    auditHeading: 'ಪ್ರವೇಶ ಆಡಿಟ್ ಲಾಗ್',
    noLogs: 'ಇನ್ನೂ ಯಾವುದೇ ಚಟುವಟಿಕೆ ದಾಖಲಾಗಿಲ್ಲ.',
    previewTitle: 'ಸಹಾಯಕರ ನೋಟ ಪೂರ್ವವೀಕ್ಷಣೆ',
    previewDesc: 'ನಿಮ್ಮ ಟೋಕನ್ ಬಳಸಿದಾಗ ಸಹಾಯಕರಿಗೆ ಕಾಣುವ ನಿಖರವಾದ ಮಾಹಿತಿ ಇಲ್ಲಿದೆ.',
    previewReadOnly: 'ಪಾಸ್‌ವರ್ಡ್, OTP ಮತ್ತು ಅಂತಿಮ ಸಲ್ಲಿಕೆ ನಿರ್ಬಂಧಿಸಲಾಗಿದೆ.',
    previewChecklistTitle: 'ದಾಖಲೆ ಚೆಕ್‌ಲಿಸ್ಟ್',
    previewDraftTitle: 'ಹಂಚಿದ ಫಾರ್ಮ್ ಡ್ರಾಫ್ಟ್',
    previewDocsMetaTitle: 'ದಾಖಲೆ ಹೆಸರುಗಳು ಮಾತ್ರ',
    previewNoDownloads: 'ಡೌನ್‌ಲೋಡ್ ನಿಷ್ಕ್ರಿಯ — ಹೆಸರುಗಳು ಮಾತ್ರ',
    tokenCreatedToast: 'ತಾತ್ಕಾಲಿಕ ಕೋ-ಪೈಲಟ್ ಟೋಕನ್ ರಚಿಸಲಾಗಿದೆ',
    tokenCopiedToast: 'ಟೋಕನ್ ಕಾಪಿ ಮಾಡಲಾಗಿದೆ',
    tokenRevokedToast: 'ಪ್ರವೇಶವನ್ನು ತಕ್ಷಣ ರದ್ದುಗೊಳಿಸಲಾಗಿದೆ',
    nameRequiredToast: 'ದಯವಿಟ್ಟು ಸಹಾಯಕರ ಹೆಸರನ್ನು ನಮೂದಿಸಿ',
    permRequiredToast: 'ಕನಿಷ್ಠ ಒಂದು ಅನುಮತಿಯನ್ನು ಆಯ್ಕೆಮಾಡಿ',
  },
  hi: {
    title: 'ट्रस्टेड को-पायलट एक्सेस',
    subtitle:
      'बिना पासवर्ड या OTP बताए परिवार के सदस्य, CSC ऑपरेटर या फ़ील्ड वर्कर को अस्थायी व सीमित मदद की अनुमति दें।',
    securityNote:
      'सहायक आपका पासवर्ड, OTP नहीं देख सकता और आपकी अनुमति के बिना आवेदन जमा नहीं कर सकता।',
    createHeading: 'अस्थायी एक्सेस टोकन बनाएँ',
    helperNameLabel: 'सहायक का नाम',
    helperNamePlaceholder: 'जैसे: प्रिया (बेटी) या किरण CSC',
    relationshipLabel: 'रिश्ता',
    relOptions: {
      relative: 'रिश्तेदार',
      csc_agent: 'CSC एजेंट',
      field_worker: 'फ़ील्ड वर्कर',
    },
    durationLabel: 'अवधि',
    durOptions: {
      1: '1 घंटा',
      24: '24 घंटे',
      168: '7 दिन',
    },
    permsLabel: 'अनुमतियाँ (चुनें कि सहायक क्या देख सके)',
    permChecklist: 'दस्तावेज़ चेकलिस्ट देखें',
    permForms: 'फ़ॉर्म ड्राफ़्ट भरने में मदद करें',
    permDocsMeta: 'केवल दस्तावेज़ नाम देखें — डाउनलोड कभी नहीं',
    createBtn: 'एक्सेस टोकन बनाएँ',
    activeHeading: 'सक्रिय सत्र',
    emptyActive: 'अभी कोई सक्रिय टोकन नहीं है। ऊपर नया टोकन बनाएँ।',
    copyToken: 'कॉपी',
    previewBtn: 'हेल्पर व्यू प्रीव्यू',
    revokeBtn: 'एक्सेस रद्द करें',
    revokedBadge: 'रद्द',
    expiredBadge: 'समाप्त',
    auditHeading: 'एक्सेस ऑडिट लॉग',
    noLogs: 'अभी तक कोई गतिविधि दर्ज नहीं है।',
    previewTitle: 'हेल्पर व्यू प्रीव्यू (सीमित दायरा)',
    previewDesc: 'टोकन खोलने पर आपके सहायक को बिल्कुल यही सीमित दृश्य दिखाई देता है।',
    previewReadOnly: 'पासवर्ड, OTP और अंतिम सबमिशन पूरी तरह बंद हैं।',
    previewChecklistTitle: 'दस्तावेज़ चेकलिस्ट',
    previewDraftTitle: 'साझा फ़ॉर्म ड्राफ़्ट',
    previewDocsMetaTitle: 'केवल दस्तावेज़ नाम',
    previewNoDownloads: 'डाउनलोड बंद — केवल नाम',
    tokenCreatedToast: 'अस्थायी को-पायलट टोकन बन गया',
    tokenCopiedToast: 'टोकन कॉपी हो गया',
    tokenRevokedToast: 'एक्सेस तुरंत रद्द कर दिया गया',
    nameRequiredToast: 'कृपया सहायक का नाम लिखें',
    permRequiredToast: 'कम से कम एक अनुमति चुनें',
  },
};

function formatLiveCountdown(expiresAt: number, now: number): string {
  const diff = expiresAt - now;
  if (diff <= 0) return '00:00:00';
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hrs = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (days >= 1) {
    return `${days}d ${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
}

export const TrustedCoPilot: React.FC = () => {
  const {
    lang,
    activeServiceId,
    getDocStatus,
    formDraft,
    copilotTokens,
    createCoPilotToken,
    revokeCoPilotToken,
    logCoPilotAction,
    showToast,
  } = useApp();

  const L = COPY[lang] ?? COPY.en;

  const [helperName, setHelperName] = useState('');
  const [relationship, setRelationship] = useState<CoPilotToken['relationship']>('relative');
  const [durationHours, setDurationHours] = useState<CoPilotToken['durationHours']>(24);
  const [viewChecklist, setViewChecklist] = useState(true);
  const [helpForms, setHelpForms] = useState(true);
  const [viewDocsMeta, setViewDocsMeta] = useState(true);

  const [now, setNow] = useState(() => Date.now());
  const [previewToken, setPreviewToken] = useState<CoPilotToken | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const activeService = SERVICES_BY_ID[activeServiceId] ?? SERVICES_BY_ID.aadhaar;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = helperName.trim();
    if (!cleaned) {
      showToast(L.nameRequiredToast, 'warning');
      return;
    }
    if (!viewChecklist && !helpForms && !viewDocsMeta) {
      showToast(L.permRequiredToast, 'warning');
      return;
    }

    createCoPilotToken({
      helperName: cleaned,
      relationship,
      durationHours,
      permissions: {
        viewChecklist,
        helpForms,
        viewDocsMeta,
      },
    });
    setHelperName('');
    showToast(L.tokenCreatedToast, 'success');
  };

  const handleCopy = async (token: string) => {
    try {
      await navigator.clipboard.writeText(token);
      showToast(L.tokenCopiedToast, 'success');
    } catch {
      showToast(L.tokenCopiedToast, 'info');
    }
  };

  const handleOpenPreview = (token: CoPilotToken) => {
    setPreviewToken(token);
    logCoPilotAction(
      token.id,
      `Previewed scoped helper view (${L.relOptions[token.relationship]})`
    );
  };

  const auditEntries = useMemo(() => {
    const rows: { token: string; helperName: string; at: number; action: string }[] = [];
    for (const tk of copilotTokens) {
      for (const entry of tk.accessLog) {
        rows.push({
          token: tk.token,
          helperName: tk.helperName,
          at: entry.at,
          action: entry.action,
        });
      }
    }
    return rows.sort((a, b) => b.at - a.at).slice(0, 20);
  }, [copilotTokens]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1.5">
        <Badge
          variant="teal"
          size="sm"
          icon={<Lock className="h-3 w-3" aria-hidden="true" />}
        >
          Zero password or OTP sharing
        </Badge>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0E2A47]">
          {L.title}
        </h1>
        <p className="text-sm sm:text-base text-[#43566A] max-w-2xl">
          {L.subtitle}
        </p>
      </div>

      {/* Explicit security note */}
      <div className="flex items-start gap-3 rounded-[14px] bg-[#E5F5EE] border border-[#BCE3D2] p-4 text-sm text-[#0D5B3E]">
        <ShieldCheck className="h-5 w-5 text-[#0F7A52] shrink-0 mt-0.5" aria-hidden="true" />
        <span className="font-semibold text-[#0E2033]">{L.securityNote}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Creation form */}
        <Card padding="md" className="lg:col-span-5">
          <form onSubmit={handleCreate} className="space-y-4">
            <h2 className="font-display font-bold text-base text-[#0E2A47] flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-[#1E6B5C]" aria-hidden="true" />
              {L.createHeading}
            </h2>

            <div>
              <label
                htmlFor="copilot-name"
                className="block text-sm font-semibold text-[#0E2A47] mb-1"
              >
                {L.helperNameLabel}
              </label>
              <input
                id="copilot-name"
                type="text"
                value={helperName}
                onChange={(e) => setHelperName(e.target.value)}
                placeholder={L.helperNamePlaceholder}
                className="civic-touch w-full rounded-[12px] border border-[#CBD5D1] bg-white px-3.5 py-2 text-sm text-[#0E2033] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/30 focus:border-[#0D9488]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="copilot-rel"
                  className="block text-sm font-semibold text-[#0E2A47] mb-1"
                >
                  {L.relationshipLabel}
                </label>
                <select
                  id="copilot-rel"
                  value={relationship}
                  onChange={(e) =>
                    setRelationship(e.target.value as CoPilotToken['relationship'])
                  }
                  className="civic-touch w-full rounded-[12px] border border-[#CBD5D1] bg-white px-3 py-2 text-sm text-[#0E2033]"
                >
                  <option value="relative">{L.relOptions.relative}</option>
                  <option value="csc_agent">{L.relOptions.csc_agent}</option>
                  <option value="field_worker">{L.relOptions.field_worker}</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="copilot-dur"
                  className="block text-sm font-semibold text-[#0E2A47] mb-1"
                >
                  {L.durationLabel}
                </label>
                <select
                  id="copilot-dur"
                  value={durationHours}
                  onChange={(e) =>
                    setDurationHours(Number(e.target.value) as CoPilotToken['durationHours'])
                  }
                  className="civic-touch w-full rounded-[12px] border border-[#CBD5D1] bg-white px-3 py-2 text-sm text-[#0E2033]"
                >
                  <option value={1}>{L.durOptions[1]}</option>
                  <option value={24}>{L.durOptions[24]}</option>
                  <option value={168}>{L.durOptions[168]}</option>
                </select>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                {L.permsLabel}
              </div>

              <label className="flex items-start gap-2.5 rounded-[10px] border border-[#E2E8E5] bg-[#F6F8F7] px-3 py-2.5 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={viewChecklist}
                  onChange={(e) => setViewChecklist(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-[#1E6B5C] text-[#1E6B5C]"
                />
                <span className="text-[#0E2033]">{L.permChecklist}</span>
              </label>

              <label className="flex items-start gap-2.5 rounded-[10px] border border-[#E2E8E5] bg-[#F6F8F7] px-3 py-2.5 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={helpForms}
                  onChange={(e) => setHelpForms(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-[#1E6B5C] text-[#1E6B5C]"
                />
                <span className="text-[#0E2033]">{L.permForms}</span>
              </label>

              <label className="flex items-start gap-2.5 rounded-[10px] border border-[#E2E8E5] bg-[#F6F8F7] px-3 py-2.5 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={viewDocsMeta}
                  onChange={(e) => setViewDocsMeta(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-[#1E6B5C] text-[#1E6B5C]"
                />
                <span className="text-[#0E2033]">{L.permDocsMeta}</span>
              </label>
            </div>

            <Button
              type="submit"
              variant="teal"
              fullWidth
              leftIcon={<KeyRound className="h-4 w-4" aria-hidden="true" />}
            >
              {L.createBtn}
            </Button>
          </form>
        </Card>

        {/* Active Sessions */}
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-display font-bold text-base sm:text-lg text-[#0E2A47] flex items-center gap-2">
            <Users className="h-5 w-5 text-[#1E6B5C]" aria-hidden="true" />
            {L.activeHeading}
          </h2>

          {copilotTokens.length === 0 ? (
            <Card padding="lg" className="text-center text-sm text-[#64748B]">
              {L.emptyActive}
            </Card>
          ) : (
            <div className="space-y-3">
              {copilotTokens.map((tk) => {
                const isExpired = tk.expiresAt <= now;
                const isActive = !tk.revoked && !isExpired;
                return (
                  <Card
                    key={tk.id}
                    padding="md"
                    tint={isActive ? 'none' : 'none'}
                    className={
                      isActive ? 'border-[#B7DDD3] space-y-3' : 'opacity-70 bg-[#F6F8F7] space-y-3'
                    }
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display font-bold text-base text-[#0E2A47]">
                            {tk.helperName}
                          </span>
                          <Badge variant="neutral" size="sm">
                            {L.relOptions[tk.relationship]}
                          </Badge>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#64748B] tabular-nums-civic">
                          <Clock className="h-3.5 w-3.5 text-[#1E6B5C]" aria-hidden="true" />
                          {isActive ? (
                            <span className="font-semibold text-[#0F7A52]">
                              {formatTimeRemaining(tk.expiresAt, now)} ·{' '}
                              {formatLiveCountdown(tk.expiresAt, now)}
                            </span>
                          ) : (
                            <span className="text-[#B91C1C] font-semibold">
                              {tk.revoked ? L.revokedBadge : L.expiredBadge}
                            </span>
                          )}
                        </div>
                      </div>

                      {tk.revoked ? (
                        <Badge variant="crimson" size="sm">
                          {L.revokedBadge}
                        </Badge>
                      ) : isExpired ? (
                        <Badge variant="amber" size="sm">
                          {L.expiredBadge}
                        </Badge>
                      ) : (
                        <Badge variant="emerald" size="sm" dot>
                          Active
                        </Badge>
                      )}
                    </div>

                    {/* XXXX-XXXX token box */}
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] bg-[#EEF4F2] border border-[#D7E2DE] px-3.5 py-2.5">
                      <code className="font-mono text-lg font-bold tracking-[0.14em] text-[#0E2A47]">
                        {tk.token}
                      </code>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={!isActive}
                        leftIcon={<ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />}
                        onClick={() => void handleCopy(tk.token)}
                      >
                        {L.copyToken}
                      </Button>
                    </div>

                    {/* Scope chips */}
                    <div className="flex flex-wrap gap-1.5">
                      {tk.permissions.viewChecklist && (
                        <Badge variant="teal" size="sm">
                          {L.permChecklist}
                        </Badge>
                      )}
                      {tk.permissions.helpForms && (
                        <Badge variant="teal" size="sm">
                          {L.permForms}
                        </Badge>
                      )}
                      {tk.permissions.viewDocsMeta && (
                        <Badge variant="neutral" size="sm">
                          {L.permDocsMeta}
                        </Badge>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={!isActive}
                        leftIcon={<Eye className="h-4 w-4" aria-hidden="true" />}
                        onClick={() => handleOpenPreview(tk)}
                      >
                        {L.previewBtn}
                      </Button>
                      {isActive && (
                        <Button
                          variant="danger"
                          size="sm"
                          leftIcon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
                          onClick={() => {
                            revokeCoPilotToken(tk.id);
                            showToast(L.tokenRevokedToast, 'info');
                          }}
                        >
                          {L.revokeBtn}
                        </Button>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Access Audit Log */}
          <Card padding="none" className="overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E2E8E5] bg-[#EEF4F2]/70 font-display font-bold text-sm text-[#0E2A47]">
              {L.auditHeading}
            </div>
            {auditEntries.length === 0 ? (
              <div className="p-4 text-xs sm:text-sm text-[#64748B]">{L.noLogs}</div>
            ) : (
              <ul className="divide-y divide-[#E2E8E5] max-h-60 overflow-y-auto">
                {auditEntries.map((row, idx) => (
                  <li
                    key={`${row.token}-${row.at}-${idx}`}
                    className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-[#0E2A47]">
                        {row.helperName}
                      </span>{' '}
                      <span className="text-[#43566A]">— {row.action}</span>
                    </div>
                    <span className="text-xs text-[#64748B] tabular-nums-civic">
                      {new Date(row.at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      {/* Preview Helper View Modal */}
      <Modal
        open={Boolean(previewToken)}
        onClose={() => setPreviewToken(null)}
        title={previewToken ? `${L.previewTitle} · ${previewToken.token}` : L.previewTitle}
        description={L.previewDesc}
        size="lg"
      >
        {previewToken && (
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-[12px] bg-[#FEF3E2] border border-[#F2D199] p-3 text-xs sm:text-sm text-[#92400E]">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span className="font-semibold">{L.previewReadOnly}</span>
            </div>

            {previewToken.permissions.viewChecklist && activeService && (
              <div className="rounded-[12px] border border-[#E2E8E5] p-3.5 space-y-2">
                <div className="font-display font-bold text-sm text-[#0E2A47]">
                  {L.previewChecklistTitle}: {activeService.shortName[lang]}
                </div>
                <div className="space-y-1.5">
                  {activeService.documents.map((doc) => {
                    const st = getDocStatus(activeService.id, doc.id);
                    return (
                      <div
                        key={doc.id}
                        className="flex items-center justify-between text-xs sm:text-sm"
                      >
                        <span className="text-[#0E2033]">{doc.name[lang]}</span>
                        <Badge
                          variant={
                            st === 'have'
                              ? 'emerald'
                              : st === 'needs_fix'
                                ? 'amber'
                                : 'crimson'
                          }
                          size="sm"
                        >
                          {st}
                        </Badge>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {previewToken.permissions.helpForms && (
              <div className="rounded-[12px] border border-[#E2E8E5] p-3.5 space-y-2">
                <div className="font-display font-bold text-sm text-[#0E2A47]">
                  {L.previewDraftTitle}
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-[#43566A]">
                  <div>
                    <strong>Name:</strong> {formDraft.fullName || '—'}
                  </div>
                  <div>
                    <strong>District:</strong> {formDraft.district || '—'}
                  </div>
                  <div>
                    <strong>Occupation:</strong> {formDraft.occupation || '—'}
                  </div>
                  <div>
                    <strong>Village/Area:</strong> {formDraft.villageOrArea || '—'}
                  </div>
                </div>
              </div>
            )}

            {previewToken.permissions.viewDocsMeta && activeService && (
              <div className="rounded-[12px] border border-[#E2E8E5] p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-display font-bold text-sm text-[#0E2A47]">
                    {L.previewDocsMetaTitle}
                  </div>
                  <Badge variant="neutral" size="sm">
                    {L.previewNoDownloads}
                  </Badge>
                </div>
                <ul className="space-y-1 text-xs text-[#43566A]">
                  {activeService.documents.map((doc) => (
                    <li key={doc.id} className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#1E6B5C]" aria-hidden="true" />
                      <span>{doc.name[lang]}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default TrustedCoPilot;
