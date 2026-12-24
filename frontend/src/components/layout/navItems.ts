import {
  BarChart3,
  ClipboardCheck,
  FileSearch,
  FileText,
  Home,
  LayoutGrid,
  ListChecks,
  MessageSquareText,
  Mic,
  Sparkles,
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
    key: 'journey',
    items: [
      { path: '/', labelKey: 'home', icon: Home },
      { path: '/services', labelKey: 'services', icon: LayoutGrid },
      { path: '/schemes', labelKey: 'schemes', icon: Sparkles },
      { path: '/voice', labelKey: 'voice', icon: Mic },
      { path: '/docscan', labelKey: 'docscan', icon: FileSearch },
    ],
  },
  {
    key: 'prep',
    items: [
      { path: '/office-ready', labelKey: 'officeReady', icon: ClipboardCheck },
      { path: '/form-helper', labelKey: 'formHelper', icon: FileText },
      { path: '/copilot', labelKey: 'copilot', icon: MessageSquareText },
      { path: '/tracker', labelKey: 'tracker', icon: ListChecks },
    ],
  },
  {
    key: 'admin',
    items: [{ path: '/insights', labelKey: 'insights', icon: BarChart3 }],
  },
];
