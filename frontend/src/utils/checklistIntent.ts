import { DOCUMENT_CHECKLISTS } from '@/data/checklistData';

const SAVED_CHECKLISTS_KEY = 'civicstep_saved_checklists_v1';
const SHORT_DOCUMENT_ALIASES = new Set(['pan', 'dl', 'rc', 'eci', 'bpl', 'apl', 'ews', 'obc']);

export interface ChecklistIntentSuggestion {
  documentName: string;
  action: 'open' | 'add-template' | 'create';
  href: string;
  buttonLabel: string;
  description: string;
}

interface SavedChecklistSummary {
  id?: string;
  templateId?: string;
  title?: string;
  plainTitle?: string;
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
}

function readSavedChecklists(): SavedChecklistSummary[] {
  try {
    const raw = window.localStorage.getItem(SAVED_CHECKLISTS_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as SavedChecklistSummary[]) : [];
  } catch {
    return [];
  }
}

function candidatePhrases(candidate: string): string[] {
  const normalized = normalize(candidate);
  const simplified = normalized
    .replace(/\b(application|document|service|process|form|checklist)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return [...new Set([normalized, simplified].filter((value) => value.length >= 3 || SHORT_DOCUMENT_ALIASES.has(value)))];
}

function matchesDocument(text: string, candidate: string): boolean {
  return candidatePhrases(candidate).some((phrase) => ` ${text} `.includes(` ${phrase} `));
}

function isNewAadhaarEnrolment(text: string): boolean {
  return /\b(?:new|fresh|first[ -]?time)\s+(?:aadhaar|aadhar)(?:\s+(?:card|enrolment|enrollment))?\b/i.test(text);
}

function isVoterUpdateIntent(text: string): boolean {
  return /\b(voter|epic|electoral roll)\b/i.test(text) &&
    /\b(correct|correction|update|updated|change|changing|shift|shifting|replacement|replace)\b/i.test(text);
}

function findKnownDocument(text: string): ChecklistIntentSuggestion | null {
  const saved = readSavedChecklists();
  const newAadhaarIntent = isNewAadhaarEnrolment(text);
  const voterUpdateIntent = isVoterUpdateIntent(text);
  const savedMatch = saved.find((item) => {
    if (newAadhaarIntent && (item.templateId === 'tpl-aadhaar-update' || item.id === 'tpl-aadhaar-update')) return false;
    const candidates = [item.title, item.plainTitle].filter((value): value is string => typeof value === 'string' && value.trim().length > 0);
    if (voterUpdateIntent) {
      if (item.templateId === 'tpl-voter-id-update' || item.id === 'tpl-voter-id-update') return true;
      if (item.templateId === 'tpl-voter-id' || item.id === 'tpl-voter-id') return false;
      return candidates.some((candidate) => isVoterUpdateIntent(candidate) && matchesDocument(text, candidate));
    }
    if (item.templateId === 'tpl-voter-id-update' || item.id === 'tpl-voter-id-update') return false;
    return candidates.some((candidate) => matchesDocument(text, candidate));
  });

  if (savedMatch?.id) {
    return {
      documentName: savedMatch.title || savedMatch.plainTitle || 'your document',
      action: 'open',
      href: `/checklist?open=${encodeURIComponent(savedMatch.id)}`,
      buttonLabel: 'Open this checklist',
      description: 'A checklist for this document is already in My Documents.',
    };
  }

  const templateMatch = voterUpdateIntent
    ? DOCUMENT_CHECKLISTS.find((template) => template.id === 'tpl-voter-id-update')
    : DOCUMENT_CHECKLISTS.find((template) => {
        if (newAadhaarIntent && template.id === 'tpl-aadhaar-update') return false;
        if (template.id === 'tpl-voter-id-update') return false;
        const candidates = [template.title, template.plainTitle, ...template.aliases.filter((alias) => normalize(alias).length >= 4 || SHORT_DOCUMENT_ALIASES.has(normalize(alias)))];
        return candidates.some((candidate) => matchesDocument(text, candidate));
      });

  if (!templateMatch) return null;

  const savedTemplate = saved.find((item) => item.templateId === templateMatch.id || item.id === templateMatch.id);
  if (savedTemplate?.id) {
    return {
      documentName: templateMatch.title,
      action: 'open',
      href: `/checklist?open=${encodeURIComponent(savedTemplate.id)}`,
      buttonLabel: 'Open this checklist',
      description: 'Your saved checklist for this document is ready to open.',
    };
  }

  return {
    documentName: templateMatch.title,
    action: 'add-template',
    href: `/checklist?template=${encodeURIComponent(templateMatch.id)}`,
    buttonLabel: 'Add to My Documents & open',
    description: 'CivicStep already has a default checklist for this document.',
  };
}

function extractNewDocumentName(text: string): string | null {
  if (isNewAadhaarEnrolment(text)) return 'New Aadhaar Enrolment';

  // Capture the thing the user wants to apply for, not a supporting document mentioned earlier.
  const applicationTarget = text.match(
    /\b(?:apply(?:ing)?\s+for|register(?:ing)?\s+for)\s+(?:an|a|the|my|new|duplicate)?\s*([a-z][a-z0-9 &'\-/]{1,54}?)(?=\s+(?:using|with|by|from|through|and|if|when|which|that|because|as|to)\b|[?.!,;:]|$)/i
  )?.[1];
  if (applicationTarget) {
    const target = applicationTarget.trim().replace(/\s+/g, ' ');
    if (normalize(target).length >= 3) return target.charAt(0).toUpperCase() + target.slice(1);
  }

  const patterns = [
    /\b(?:for|about|regarding|apply(?:ing)?\s+for|get|obtain|renew|update|make|create|need)\s+(?:an|a|the|my|new|duplicate)?\s*([a-z][a-z0-9 &'\-/]{1,54}?\b(?:certificate|card|licen[cs]e|registration|permit|pass|passport|visa|identity\s+proof|record|deed|receipt|statement)\b)/i,
    /\b([a-z][a-z0-9 &'\-/]{1,54}?\b(?:certificate|card|licen[cs]e|registration|permit|pass|passport|visa|identity\s+proof|record|deed|receipt|statement)\b)/i,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    const candidate = match?.[1]?.replace(/^(?:an|a|the|my|new|duplicate)\s+/i, '').trim();
    if (!candidate) continue;
    const name = candidate.replace(/\s+/g, ' ').replace(/[?.!,;:]+$/, '').trim();
    const normalized = normalize(name);
    if (normalized.length < 5 || /^(documents?|identity documents?|government documents?)$/.test(normalized)) continue;
    return name.charAt(0).toUpperCase() + name.slice(1);
  }
  return null;
}

function createDocumentSuggestion(documentName: string): ChecklistIntentSuggestion {
  return {
    documentName,
    action: 'create',
    href: `/checklist?create=${encodeURIComponent(documentName)}`,
    buttonLabel: `Create checklist for ${documentName}`,
    description: 'No matching checklist was found. Sarvam AI can generate a starter checklist for this document.',
  };
}

export function findChecklistIntentSuggestion(
  question: string,
  recentConversation: string[] = []
): ChecklistIntentSuggestion | null {
  // Prefer the document named in the current question over documents from older turns.
  const explicitName = extractNewDocumentName(question);
  if (explicitName) {
    return findKnownDocument(normalize(explicitName)) || createDocumentSuggestion(explicitName);
  }

  const currentQuestionMatch = findKnownDocument(normalize(question));
  if (currentQuestionMatch) return currentQuestionMatch;

  // Short follow-up questions can refer to the document discussed immediately before.
  const context = normalize([...recentConversation.slice(-6), question].join(' '));
  const contextualMatch = findKnownDocument(context);
  if (contextualMatch) return contextualMatch;

  const contextualNewName = extractNewDocumentName([...recentConversation.slice(-4), question].join(' '));
  return contextualNewName ? createDocumentSuggestion(contextualNewName) : null;
}
