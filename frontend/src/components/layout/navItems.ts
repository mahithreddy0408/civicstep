import {
  BarChart3,
  CalendarClock,
  CheckSquare,
  FileSearch,
  FileText,
  Home,
  LayoutGrid,
  ListChecks,
  MapPin,
  ShieldCheck,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { TranslationDictionary } from '@/types/civic';

export type NavGroupKey = keyof TranslationDictionary['groups'];
export type NavLabelKey = keyof TranslationDictionary['nav'];

export interface NavItemConfig {
  path: string;
  labelKey: NavLabelKey;
  icon: LucideIcon;
}

export interface NavGroupConfig {
  key: NavGroupKey;
  items: NavItemConfig[];
}

export const NAV_GROUPS: NavGroupConfig[] = [
  {
    key: 'explore',
    items: [
      { path: '/', labelKey: 'home', icon: Home },
      { path: '/services', labelKey: 'services', icon: LayoutGrid },
      { path: '/form-helper', labelKey: 'formHelper', icon: FileText },
    ],
  },
  {
    key: 'documents',
    items: [
      { path: '/checklist', labelKey: 'checklist', icon: CheckSquare },
      { path: '/docscan', labelKey: 'docscan', icon: FileSearch },
      { path: '/digilocker', labelKey: 'digilocker', icon: ShieldCheck },
      { path: '/renewals', labelKey: 'renewals', icon: CalendarClock },
    ],
  },
  {
    key: 'household',
    items: [
      { path: '/family', labelKey: 'family', icon: Users },
      { path: '/offices', labelKey: 'offices', icon: MapPin },
      { path: '/tracker', labelKey: 'tracker', icon: ListChecks },
    ],
  },
  {
    key: 'overview',
    items: [{ path: '/insights', labelKey: 'insights', icon: BarChart3 }],
  },
];
