import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, ExternalLink, ListChecks, MapPin, Navigation, Search } from 'lucide-react';
import { buildGoogleMapsUrl, OFFICE_TYPES } from '@/data/citizenHubData';
import { Badge, Button, Card, Input } from '@/components/ui';

const LOCATION_KEY = 'civicstep_user_location_v1';
const CATEGORIES = ['All', 'Identity', 'Certificates', 'Travel & Driving', 'Welfare', 'Property & Legal'] as const;

export function OfficeLocatorPage() {
  const [location, setLocation] = useState(() => {
    try {
      return window.localStorage.getItem(LOCATION_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('All');

  useEffect(() => {
    try {
      window.localStorage.setItem(LOCATION_KEY, location);
    } catch {
      // ignore storage errors
    }
  }, [location]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return OFFICE_TYPES.filter((office) => {
      if (category !== 'All' && office.category !== category) return false;
      if (!q) return true;
      return (
        office.name.toLowerCase().includes(q) ||
        office.services.some((s) => s.toLowerCase().includes(q)) ||
        office.category.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Find a Center</h1>
          <p className="text-sm text-[var(--muted)]">
            Find the nearest official government center with Google Maps directions, timings, and checklists.
          </p>
        </div>
        <Badge tone="teal">{filtered.length} center types</Badge>
      </div>

      <Card className="space-y-3.5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label="Your city, area, or PIN code"
            placeholder="e.g., Hyderabad, Madhapur, or 500081"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            leftIcon={<MapPin className="h-4 w-4 text-[var(--brand-teal)]" />}
          />
          <Input
            label="Search office or service"
            placeholder="e.g., Passport, RTO, Aadhaar, MeeSeva..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>
        <div className="flex flex-wrap gap-1.5 border-t border-[var(--border)] pt-3">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer ${
                category === cat
                  ? 'border-[var(--brand-teal)] bg-[var(--brand-teal-soft)] text-[var(--brand-teal)]'
                  : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((office) => (
          <Card key={office.id} interactive className="flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge tone="navy">{office.category}</Badge>
                <Badge
                  tone={
                    office.appointmentType === 'Online slot required'
                      ? 'warning'
                      : 'teal'
                  }
                >
                  {office.appointmentType}
                </Badge>
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-[var(--text)]">
                  {office.name}
                </h2>
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-[var(--muted)]">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-[var(--brand-teal)]" />
                  {office.timings}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {office.services.map((svc) => (
                  <span
                    key={svc}
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text)]"
                  >
                    {svc}
                  </span>
                ))}
              </div>
              <p className="text-xs text-[var(--muted)]">
                <strong className="text-[var(--text)]">Tip:</strong> {office.carryTip}
              </p>
              <p className="text-[11px] text-[var(--muted)]">
                Best time: {office.bestTime}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-3">
              <a
                href={buildGoogleMapsUrl(office.mapsQuery, location)}
                target="_blank"
                rel="noreferrer"
                className="flex-1 min-w-[160px]"
              >
                <Button
                  variant="teal"
                  size="sm"
                  className="w-full"
                  leftIcon={<Navigation className="h-3.5 w-3.5" />}
                >
                  {location.trim() ? `Near ${location.trim()}` : 'Open Google Maps'}
                </Button>
              </a>
              <Link to={`/checklist?q=${encodeURIComponent(office.checklistQuery)}`}>
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<ListChecks className="h-3.5 w-3.5" />}
                >
                  Checklist
                </Button>
              </Link>
              <a
                href={office.officialUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text)] hover:border-[var(--border-strong)]"
              >
                Portal
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
