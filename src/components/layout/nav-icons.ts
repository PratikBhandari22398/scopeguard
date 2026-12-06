import {
  CheckSquare,
  FileText,
  FolderKanban,
  GitCompareArrows,
  History,
  LayoutDashboard,
  ListChecks,
  MessagesSquare,
  PackageCheck,
  Settings,
  type LucideIcon,
} from 'lucide-react';
import type { NavItemConfig } from '@/config/app.config';

export const NAV_ICON_MAP: Record<NavItemConfig['iconName'], LucideIcon> = {
  LayoutDashboard,
  FolderKanban,
  MessagesSquare,
  ListChecks,
  History,
  GitCompareArrows,
  PackageCheck,
  CheckSquare,
  FileText,
  Settings,
};
