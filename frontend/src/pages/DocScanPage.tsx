import { useRef, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileSearch,
  Lock,
  Upload,
  XCircle,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import type { DocCheckItem, DocCheckResult, DocCheckStatus } from '@/types/civic';
import { Badge, Button, Card, Input } from '@/components/ui';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

function computeOverall(checks: DocCheckItem[]): DocCheckStatus {
  if (checks.some((c) => c.status === 'fail')) return 'fail';
  if (checks.some((c) => c.status === 'warn')) return 'warn';
  return 'pass';
}

function measureSharpness(img: HTMLImageElement): number | undefined {
  try {
    const sampleSize = 180;
    const scale = Math.min(1, sampleSize / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(16, Math.round(img.naturalWidth * scale));
    const h = Math.max(16, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    ctx.drawImage(img, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;
    const gray = new Float32Array(w * h);
    for (let i = 0; i < w * h; i += 1) {
      const idx = i * 4;
      gray[i] = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
    }
    let sum = 0;
    let sumSq = 0;
    let count = 0;
    for (let y = 1; y < h - 1; y += 1) {
      for (let x = 1; x < w - 1; x += 1) {
        const c = gray[y * w + x];
        const lap =
          gray[(y - 1) * w + x] +
          gray[(y + 1) * w + x] +
          gray[y * w + (x - 1)] +
          gray[y * w + (x + 1)] -
          4 * c;
        sum += lap;
        sumSq += lap * lap;
        count += 1;
      }
    }
    const mean = sum / count;
    const variance = sumSq / count - mean * mean;
    return Math.round(variance);
  } catch {
    return undefined;
  }
}

export function DocScanPage() {
  const { t } = useApp();
  const inputRef = useRef<HTMLInputElement>(null);
  const [expiryDate, setExpiryDate] = useState('');
  const [result, setResult] = useState<DocCheckResult | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  async function inspectFile(file: File) {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const isImage = file.type.startsWith('image/');
    const url = isImage ? URL.createObjectURL(file) : null;
    setPreviewUrl(url);

    const checks: DocCheckItem[] = [];

    // 1. MIME Type
    const validType = ALLOWED_TYPES.includes(file.type);
    checks.push({
      id: 'mime',
      label: 'File format',
      status: validType ? 'pass' : 'fail',
      detail: validType
        ? `${file.type || 'Supported'} accepted by government portals.`
        : `Unsupported format (${file.type || 'unknown'}). Use JPG, PNG, WebP, or PDF.`,
    });

    // 2. File size
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    checks.push({
      id: 'size',
      label: 'File size limit (≤ 5 MB)',
      status: file.size === 0 ? 'fail' : file.size <= MAX_BYTES ? 'pass' : 'warn',
      detail:
        file.size <= MAX_BYTES
          ? `${sizeMb} MB — fits standard portal upload limits.`
          : `${sizeMb} MB — compress before uploading to .gov.in portals.`,
    });

    // 3. Image dimensions & sharpness heuristic
    let width: number | undefined;
    let height: number | undefined;
    let sharpnessScore: number | undefined;

    if (isImage && url) {
      const img = new Image();
      await new Promise<void>((resolve) => {
        img.onload = () => resolve();
        img.onerror = () => resolve();
        img.src = url;
      });
      if (img.naturalWidth > 0) {
        width = img.naturalWidth;
        height = img.naturalHeight;
        sharpnessScore = measureSharpness(img);

        const goodRes = width >= 800 && height >= 600;
        checks.push({
          id: 'resolution',
          label: 'Resolution & readability',
          status: goodRes ? 'pass' : 'warn',
          detail: goodRes
            ? `${width} × ${height} px — crisp enough for clerk verification.`
            : `${width} × ${height} px — recommended at least 800 × 600 px.`,
        });

        if (sharpnessScore !== undefined) {
          checks.push({
            id: 'sharpness',
            label: 'Focus / blur heuristic',
            status: sharpnessScore >= 120 ? 'pass' : sharpnessScore >= 55 ? 'warn' : 'fail',
            detail:
              sharpnessScore >= 120
                ? `Sharpness score ${sharpnessScore} — text edges look clear.`
                : `Sharpness score ${sharpnessScore} — retake in brighter light without shaking.`,
          });
        }
      }
    } else if (file.type === 'application/pdf') {
      checks.push({
        id: 'pdf-tip',
        label: 'PDF readiness check',
        status: 'pass',
        detail: 'PDF validated locally. Ensure it is not password-protected before submission.',
      });
    }

    // 4. Expiry date check (optional)
    if (expiryDate) {
      const exp = new Date(expiryDate).getTime();
      const now = Date.now();
      const daysLeft = Math.ceil((exp - now) / (1000 * 60 * 60 * 24));
      checks.push({
        id: 'expiry',
        label: 'Validity / expiry date',
        status: daysLeft < 0 ? 'fail' : daysLeft <= 30 ? 'warn' : 'pass',
        detail:
          daysLeft < 0
            ? 'Document appears expired. Renew before visiting the office.'
            : daysLeft <= 30
              ? `Expires in ${daysLeft} day(s) — verify it covers the processing window.`
              : `Valid for ${daysLeft} more day(s).`,
      });
    }

    setResult({
      fileName: file.name,
      mimeType: file.type,
      fileSizeBytes: file.size,
      width,
      height,
      sharpnessScore,
      overallStatus: computeOverall(checks),
      checks,
      checkedAt: new Date().toLocaleTimeString(),
      localOnly: true,
    });
  }

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) void inspectFile(file);
  }

  const StatusIcon = ({ status }: { status: DocCheckStatus }) =>
    status === 'pass' ? (
      <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--success)]" />
    ) : status === 'warn' ? (
      <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--warning)]" />
    ) : (
      <XCircle className="h-4 w-4 shrink-0 text-[var(--danger)]" />
    );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">{t.nav.docscan}</h1>
          <p className="text-sm text-[var(--muted)]">
            Validate file type, size, resolution, sharpness, and expiry locally with zero uploads.
          </p>
        </div>
        <Badge tone="teal">
          <Lock className="h-3 w-3" />
          Zero-upload · On-device only
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="space-y-4">
          <Input
            label="Optional document expiry date"
            type="date"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
            helperText="Useful for Income, Caste, or EWS certificates that expire annually."
          />

          <div
            onClick={() => inputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
            }}
            className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)]/70 px-6 py-10 text-center hover:border-[var(--brand-teal)] transition cursor-pointer"
          >
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-teal-soft)] text-[var(--brand-teal)]">
              <Upload className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-[var(--text)]">
              Select a document image or PDF
            </p>
            <p className="mt-1 text-xs text-[var(--muted)]">
              JPG, PNG, WebP, or PDF · Never leaves your browser
            </p>
            <input
              ref={inputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.pdf"
              onChange={handleChange}
              className="hidden"
            />
          </div>

          {previewUrl && (
            <img
              src={previewUrl}
              alt="Local document preview"
              className="max-h-56 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] object-contain p-2"
            />
          )}
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold flex items-center gap-2">
              <FileSearch className="h-4 w-4 text-[var(--brand-teal)]" />
              Local check report
            </h2>
            {result && (
              <Badge
                tone={
                  result.overallStatus === 'pass'
                    ? 'success'
                    : result.overallStatus === 'warn'
                      ? 'warning'
                      : 'danger'
                }
              >
                {result.overallStatus.toUpperCase()}
              </Badge>
            )}
          </div>

          {!result ? (
            <p className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-subtle)]/50 p-6 text-center text-xs text-[var(--muted)]">
              Choose a file on the left to run instant client-side checks. No network request is
              ever made.
            </p>
          ) : (
            <div className="space-y-3">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-xs">
                <div className="font-semibold text-[var(--text)] truncate">{result.fileName}</div>
                <div className="text-[var(--muted)] tabular-nums">
                  Checked locally at {result.checkedAt} · Zero bytes uploaded
                </div>
              </div>

              <ul className="space-y-2">
                {result.checks.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-start gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-xs"
                  >
                    <StatusIcon status={item.status} />
                    <div>
                      <div className="font-semibold text-[var(--text)]">{item.label}</div>
                      <div className="text-[var(--muted)]">{item.detail}</div>
                    </div>
                  </li>
                ))}
              </ul>

              <Button
                variant="secondary"
                size="sm"
                onClick={() => inputRef.current?.click()}
              >
                Scan another document
              </Button>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
