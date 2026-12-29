/**
 * CivicStep Application Tracker Service
 * Authenticated CRUD wrapper over /api/applications (Supabase PostgREST + RLS via backend).
 * All requests automatically attach `Authorization: Bearer <access_token>` via `apiRequest`.
 */

import type { ApplicationRecord, ApplicationStatus } from '@/types/civic';
import type { BadgeTone } from '@/components/ui';
import { apiRequest, getApiBaseUrl } from './api';

/**
 * Canonical service IDs confirmed present in hosted Supabase `public.services`.
 * Do NOT add `svc-` prefixes or unseeded IDs here unless they exist in Supabase.
 */
export interface TrackableServiceOption {
  id: string;
  label: string;
  department: string;
}

export const TRACKABLE_SERVICES: readonly TrackableServiceOption[] = [
  {
    id: 'income-cert',
    label: 'Income Certificate',
    department: 'Revenue & Tehsildar Department',
  },
  {
    id: 'aadhaar',
    label: 'Aadhaar',
    department: 'UIDAI',
  },
] as const;

export const APPLICATION_STAGES: readonly ApplicationStatus[] = [
  'submitted',
  'verification',
  'approval',
  'ready',
] as const;

export const APPLICATION_STATUS_META: Record<
  ApplicationStatus,
  { label: string; tone: BadgeTone }
> = {
  submitted: { label: 'Submitted', tone: 'info' },
  verification: { label: 'Verification', tone: 'navy' },
  approval: { label: 'Approval', tone: 'warning' },
  ready: { label: 'Ready', tone: 'success' },
};

interface ApiEnvelope<T> {
  status: 'success';
  data: T;
}

export interface BackendApplicationRow {
  id: string;
  user_id?: string;
  service_id: string;
  scheme_id: string | null;
  reference_no: string;
  stage: ApplicationStatus;
  submitted_at: string;
  expected_date: string | null;
  last_update: string;
  next_action_i18n: Record<string, string> | null;
  notes: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface CreateApplicationInput {
  serviceId: string;
  schemeId?: string | null;
  referenceNo: string;
  stage?: ApplicationStatus;
  submittedAt: string;
  expectedDate?: string | null;
  notes?: string | null;
}

export interface UpdateApplicationInput {
  stage?: ApplicationStatus;
  expectedDate?: string | null;
  nextActionI18n?: Record<string, string> | null;
  notes?: string | null;
}

function formatServiceIdFallback(serviceId: string): string {
  return serviceId
    .replace(/^svc-/, '')
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function mapBackendApplication(row: BackendApplicationRow): ApplicationRecord {
  const matchedService = TRACKABLE_SERVICES.find((s) => s.id === row.service_id);
  return {
    id: row.id,
    serviceId: row.service_id,
    schemeId: row.scheme_id ?? null,
    referenceId: row.reference_no,
    serviceTitle: matchedService?.label ?? formatServiceIdFallback(row.service_id),
    department: matchedService?.department ?? 'Government Portal',
    status: row.stage,
    submittedAt: row.submitted_at,
    nextDeadline: row.expected_date ?? undefined,
    lastUpdate: row.last_update,
    nextActionI18n: row.next_action_i18n ?? null,
    notes: row.notes ?? undefined,
  };
}

export function isRemoteApplicationsConfigured(): boolean {
  return Boolean(getApiBaseUrl());
}

export const applicationService = {
  async list(stage?: ApplicationStatus): Promise<ApplicationRecord[]> {
    const query = stage ? `?stage=${encodeURIComponent(stage)}` : '';
    const res = await apiRequest<ApiEnvelope<BackendApplicationRow[]>>(
      `/api/applications${query}`,
      { method: 'GET' }
    );
    return (res.data ?? []).map(mapBackendApplication);
  },

  async create(input: CreateApplicationInput): Promise<ApplicationRecord> {
    const body: Record<string, unknown> = {
      service_id: input.serviceId.trim(),
      reference_no: input.referenceNo.trim(),
      stage: input.stage ?? 'submitted',
      submitted_at: input.submittedAt,
      expected_date: input.expectedDate || null,
      notes: input.notes?.trim() ? input.notes.trim() : null,
    };
    if (input.schemeId !== undefined) {
      body.scheme_id = input.schemeId || null;
    }

    const res = await apiRequest<ApiEnvelope<BackendApplicationRow>>('/api/applications', {
      method: 'POST',
      body,
    });
    return mapBackendApplication(res.data);
  },

  async update(id: string, input: UpdateApplicationInput): Promise<ApplicationRecord> {
    const body: Record<string, unknown> = {};
    if (input.stage !== undefined) body.stage = input.stage;
    if (input.expectedDate !== undefined) body.expected_date = input.expectedDate || null;
    if (input.nextActionI18n !== undefined) body.next_action_i18n = input.nextActionI18n;
    if (input.notes !== undefined) body.notes = input.notes?.trim() ? input.notes.trim() : null;

    const res = await apiRequest<ApiEnvelope<BackendApplicationRow>>(
      `/api/applications/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body,
      }
    );
    return mapBackendApplication(res.data);
  },

  async remove(id: string): Promise<{ id: string; deleted: boolean }> {
    const res = await apiRequest<ApiEnvelope<{ id: string; deleted: boolean }>>(
      `/api/applications/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
    return res.data;
  },
};
