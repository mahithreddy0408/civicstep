import type { ChecklistItemGroup, DocumentChecklistTemplate } from '@/data/checklistData';
import { apiRequest } from './api';

export interface GeneratedChecklistItem {
  id: string;
  label: string;
  plainLabel: string;
  required: boolean;
  group: ChecklistItemGroup;
  note?: string;
}

export interface GeneratedDocumentChecklist {
  title: string;
  category: DocumentChecklistTemplate['category'];
  department: string;
  estimatedTime: string;
  fee: string;
  officialUrl: string;
  summary: string;
  plainSummary: string;
  sourceNote: string;
  items: GeneratedChecklistItem[];
}

export async function generateDocumentChecklist(documentName: string): Promise<GeneratedDocumentChecklist> {
  const response = await apiRequest<{ status: string; data?: GeneratedDocumentChecklist; message?: string }>(
    '/api/checklists/generate',
    {
      method: 'POST',
      body: { documentName: documentName.trim() },
      timeoutMs: 50_000,
    }
  );

  if (!response.data || !Array.isArray(response.data.items) || response.data.items.length < 3) {
    throw new Error(response.message || 'The AI returned an incomplete checklist. Please try again.');
  }

  return response.data;
}
