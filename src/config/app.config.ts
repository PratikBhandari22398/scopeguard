export type FeatureImplementationStatus = 'implemented' | 'scaffolded' | 'planned';

export interface NavItemConfig {
  label: string;
  href: string;
  iconName:
    | 'LayoutDashboard'
    | 'FolderKanban'
    | 'MessagesSquare'
    | 'ListChecks'
    | 'History'
    | 'GitCompareArrows'
    | 'PackageCheck'
    | 'CheckSquare'
    | 'FileText'
    | 'Settings';
  status: FeatureImplementationStatus;
  description: string;
}

export const APP_CONFIG = {
  name: 'ScopeGuard',
  tagline: "Your project's memory. Your scope's protection.",
  team: 'DUO',
  version: '0.1.0',
  category: 'AI-Powered Project Scope Intelligence Platform',
  uploadLimits: {
    maxTranscriptBytes: 5 * 1024 * 1024, // 5 MB
    maxDocumentBytes: 10 * 1024 * 1024, // 10 MB
    maxAudioBytes: 50 * 1024 * 1024, // 50 MB
    allowedTranscriptExtensions: ['.txt', '.md', '.vtt', '.srt', '.json'] as const,
    allowedDocumentExtensions: ['.pdf', '.docx'] as const,
    allowedAudioExtensions: ['.mp3', '.wav', '.m4a', '.webm'] as const,
    storageBucket: 'meeting-sources',
  },
} as const;

export const DASHBOARD_NAV_ITEMS: NavItemConfig[] = [
  {
    label: 'Dashboard',
    href: '/dashboard',
    iconName: 'LayoutDashboard',
    status: 'implemented',
    description: 'Overview of active projects, pending reviews, and scope alerts.',
  },
  {
    label: 'Projects',
    href: '/projects',
    iconName: 'FolderKanban',
    status: 'implemented',
    description: 'Project workspace directory and validated creation flow.',
  },
  {
    label: 'Meetings',
    href: '/meetings',
    iconName: 'MessagesSquare',
    status: 'implemented',
    description: 'Meeting management and multi-format transcript ingestion.',
  },
  {
    label: 'Requirements',
    href: '/requirements',
    iconName: 'ListChecks',
    status: 'implemented',
    description: 'Gemini-extracted requirements with verbatim evidence and human review.',
  },
  {
    label: 'Decision Memory',
    href: '/decisions',
    iconName: 'History',
    status: 'implemented',
    description:
      'Chronological record of proposed, accepted, rejected, and superseded decisions.',
  },
  {
    label: 'Scope Changes',
    href: '/scope-changes',
    iconName: 'GitCompareArrows',
    status: 'implemented',
    description: 'Baseline vs. incoming request comparison and approval queue.',
  },
  {
    label: 'Deliverables',
    href: '/deliverables',
    iconName: 'PackageCheck',
    status: 'implemented',
    description: 'Deliverable checklists linked to requirements and acceptance criteria.',
  },
  {
    label: 'Action Items',
    href: '/action-items',
    iconName: 'CheckSquare',
    status: 'implemented',
    description:
      'Follow-up tasks, owners, and due dates tied to decisions and requirements.',
  },
  {
    label: 'Project Brief',
    href: '/project-brief',
    iconName: 'FileText',
    status: 'implemented',
    description:
      'Dynamic brief generated from live requirements, deliverables, and decisions.',
  },
  {
    label: 'Settings',
    href: '/settings',
    iconName: 'Settings',
    status: 'implemented',
    description: 'Workspace, AI provider, integration, and security configuration.',
  },
];
