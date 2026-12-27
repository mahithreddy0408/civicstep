import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarClock, ListChecks, Plus, Trash2, Users } from 'lucide-react';
import {
  daysUntilDate,
  FAMILY_TAGS,
  loadFamilyProfiles,
  loadRenewalRecords,
  loadSavedChecklistSummaries,
  saveFamilyProfiles,
  type FamilyMember,
  type FamilyRelation,
} from '@/data/citizenHubData';
import { Badge, Button, Card, EmptyState, Input, Modal } from '@/components/ui';

function getRecommendedItems(member: FamilyMember): string[] {
  const recs = new Set<string>();
  if (member.ageGroup === 'Child (0–17)' || member.tags.includes('Newborn')) {
    recs.add('Birth Certificate');
    recs.add('Ration Card');
  }
  if (member.tags.includes('Student')) {
    recs.add('Income Certificate');
    recs.add('National Scholarship Portal');
    recs.add('Caste Certificate');
  }
  if (member.ageGroup === 'Senior (60+)' || member.tags.includes('Senior Citizen')) {
    recs.add('Ayushman Bharat PM-JAY');
    recs.add('Senior Citizen Pension');
  }
  if (member.tags.includes('Farmer')) {
    recs.add('PM-KISAN');
    recs.add('Income Certificate');
  }
  if (member.tags.includes('Woman')) {
    recs.add('PM Ujjwala Yojana');
    recs.add('Ayushman Bharat PM-JAY');
  }
  if (member.tags.includes('Working') || member.ageGroup === 'Adult (26–59)') {
    recs.add('PAN Card');
    recs.add('Passport');
    recs.add('Driving Licence');
  }
  if (recs.size === 0) {
    recs.add('Aadhaar Update');
    recs.add('PAN Card');
  }
  return Array.from(recs).slice(0, 4);
}

export function FamilyProfilesPage() {
  const [members, setMembers] = useState<FamilyMember[]>(loadFamilyProfiles);
  const [renewals] = useState(() => loadRenewalRecords());
  const [checklists] = useState(() => loadSavedChecklistSummaries());
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState('');
  const [relation, setRelation] = useState<FamilyRelation>('Self');
  const [ageGroup, setAgeGroup] = useState<FamilyMember['ageGroup']>('Adult (26–59)');
  const [stateName, setStateName] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  useEffect(() => {
    saveFamilyProfiles(members);
  }, [members]);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const next: FamilyMember = {
      id: `fam-${Date.now()}`,
      name: name.trim(),
      relation,
      ageGroup,
      state: stateName.trim() || undefined,
      tags: selectedTags,
      createdAt: new Date().toISOString(),
    };
    setMembers((prev) => [...prev, next]);
    setName('');
    setStateName('');
    setSelectedTags([]);
    setModalOpen(false);
  };

  const removeMember = (id: string) => {
    setMembers((prev) => prev.filter((m) => m.id !== id));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Family Profiles</h1>
          <p className="text-sm text-[var(--muted)]">
            Manage household members to tailor checklists, renewal reminders, and scheme discovery.
          </p>
        </div>
        <Button
          variant="teal"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => setModalOpen(true)}
        >
          Add member
        </Button>
      </div>

      {members.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="No family profiles yet"
          description="Add yourself, parents, spouse, or children. Profiles stay 100% private on this device and link directly with Checklists and Expiry Alerts."
          action={
            <Button
              variant="teal"
              size="sm"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => setModalOpen(true)}
            >
              Add first member
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {members.map((member) => {
            const recs = getRecommendedItems(member);
            const memberRenewals = renewals.filter(
              (r) => r.ownerName.trim().toLowerCase() === member.name.trim().toLowerCase()
            );
            const dueSoonCount = memberRenewals.filter((r) => daysUntilDate(r.expiryDate) <= 30).length;
            const memberChecklists = checklists.filter(
              (c) => (c.ownerName ?? '').trim().toLowerCase() === member.name.trim().toLowerCase()
            );
            const initials = member.name
              .split(/\s+/)
              .slice(0, 2)
              .map((p) => p[0]?.toUpperCase() ?? '')
              .join('');

            return (
              <Card key={member.id} className="flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--brand-navy)] text-xs font-bold text-white">
                        {initials || 'FM'}
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-display text-base font-bold text-[var(--text)] truncate">
                          {member.name}
                        </h2>
                        <p className="text-xs text-[var(--muted)]">
                          {member.relation} · {member.ageGroup}
                          {member.state ? ` · ${member.state}` : ''}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeMember(member.id)}
                      aria-label={`Remove ${member.name}`}
                      className="rounded-lg p-1 text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--danger)] transition cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {member.tags.map((tag) => (
                      <Badge key={tag} tone="teal">
                        {tag}
                      </Badge>
                    ))}
                    {memberChecklists.length > 0 && (
                      <Badge tone="navy">
                        {memberChecklists.length} checklist{memberChecklists.length === 1 ? '' : 's'}
                      </Badge>
                    )}
                    {dueSoonCount > 0 && (
                      <Badge tone="warning">
                        {dueSoonCount} renewal{dueSoonCount === 1 ? '' : 's'} due
                      </Badge>
                    )}
                  </div>

                  <div className="space-y-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-subtle)]">
                      Recommended documents & schemes
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {recs.map((rec) => (
                        <Link
                          key={rec}
                          to={`/checklist?q=${encodeURIComponent(rec)}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--text)] hover:border-[var(--brand-teal)] hover:text-[var(--brand-teal)] transition"
                        >
                          <ListChecks className="h-3 w-3 text-[var(--brand-teal)]" />
                          {rec}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-3">
                  <Link to="/renewals" className="flex-1 min-w-[140px]">
                    <Button
                      variant="secondary"
                      size="sm"
                      className="w-full"
                      leftIcon={<CalendarClock className="h-3.5 w-3.5" />}
                    >
                      Expiry alerts
                    </Button>
                  </Link>
                  <Link to="/checklist">
                    <Button
                      variant="primary"
                      size="sm"
                      rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                    >
                      Checklist
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add family member"
        description="Private on-device profile used to personalize checklists and reminders."
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="teal" size="sm" onClick={handleAdd} disabled={!name.trim()}>
              Save profile
            </Button>
          </>
        }
      >
        <form onSubmit={handleAdd} className="space-y-3.5">
          <Input
            label="Name"
            placeholder="e.g., Ramesh, Amma, Priya"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[var(--text)]">Relation</span>
              <select
                value={relation}
                onChange={(e) => setRelation(e.target.value as FamilyRelation)}
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text)]"
              >
                <option value="Self">Self</option>
                <option value="Parent">Parent</option>
                <option value="Spouse">Spouse</option>
                <option value="Child">Child</option>
                <option value="Sibling">Sibling</option>
                <option value="Other">Other</option>
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[var(--text)]">Age group</span>
              <select
                value={ageGroup}
                onChange={(e) => setAgeGroup(e.target.value as FamilyMember['ageGroup'])}
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text)]"
              >
                <option value="Child (0–17)">Child (0–17)</option>
                <option value="Young Adult (18–25)">Young Adult (18–25)</option>
                <option value="Adult (26–59)">Adult (26–59)</option>
                <option value="Senior (60+)">Senior (60+)</option>
              </select>
            </label>
          </div>
          <Input
            label="State (optional)"
            placeholder="e.g., Telangana, Andhra Pradesh, Maharashtra"
            value={stateName}
            onChange={(e) => setStateName(e.target.value)}
          />
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[var(--text)]">Profile tags</span>
            <div className="flex flex-wrap gap-1.5">
              {FAMILY_TAGS.map((tag) => {
                const active = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer ${
                      active
                        ? 'border-[var(--brand-teal)] bg-[var(--brand-teal-soft)] text-[var(--brand-teal)]'
                        : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--muted)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
