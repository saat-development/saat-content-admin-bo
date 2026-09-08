export const ACTION_FILTER_OPTIONS = [
  { value: '', label: 'All Actions' },
  { value: 'LOGIN', label: 'Login' },
  { value: 'LOGOUT', label: 'Logout' },
  { value: 'PASSWORD_CHANGED', label: 'Password Changed' },
  { value: 'PROFILE_UPDATED', label: 'Profile Updated' },
  { value: 'SECTION_CREATED', label: 'Section Created' },
  { value: 'SECTION_UPDATED', label: 'Section Updated' },
  { value: 'SECTION_PUBLISHED', label: 'Section Published' },
  { value: 'SECTION_HIDDEN', label: 'Section Hidden' },
  { value: 'SECTION_ARCHIVED', label: 'Section Archived' },
  { value: 'SECTION_REORDERED', label: 'Section Reordered' },
  { value: 'SECTION_TRANSLATION_CREATED', label: 'Translation Created' },
  { value: 'SECTION_TRANSLATION_UPDATED', label: 'Translation Updated' },
  { value: 'SECTION_TRANSLATION_DELETED', label: 'Translation Deleted' },
  { value: 'MEDIA_UPLOADED', label: 'Media Uploaded' },
  { value: 'MEDIA_UPDATED', label: 'Media Updated' },
  { value: 'MEDIA_FILE_REPLACED', label: 'Media File Replaced' },
  { value: 'MEDIA_DELETED', label: 'Media Deleted' },
  { value: 'SITE_SETTINGS_CREATED', label: 'Site Settings Created' },
  { value: 'SITE_SETTINGS_UPDATED', label: 'Site Settings Updated' },
  { value: 'SAATMENU_SETTINGS_CREATED', label: 'SaatMenu Settings Created' },
  { value: 'SAATMENU_SETTINGS_UPDATED', label: 'SaatMenu Settings Updated' },
] as const;

export const ENTITY_TYPE_FILTER_OPTIONS = [
  { value: '', label: 'All Entities' },
  { value: 'CMS_SECTION', label: 'CMS Section' },
  { value: 'MEDIA_ASSET', label: 'Media' },
  { value: 'SITE_SETTING', label: 'Site Settings' },
  { value: 'SAATMENU_SETTING', label: 'SaatMenu Settings' },
  { value: 'USER', label: 'User Account' },
] as const;

const ENTITY_TYPE_LABELS: Record<string, string> = Object.fromEntries(
  ENTITY_TYPE_FILTER_OPTIONS.filter((option) => option.value).map((option) => [
    option.value,
    option.label,
  ]),
);

export function formatEntityType(entityType: string): string {
  return ENTITY_TYPE_LABELS[entityType] ?? humanize(entityType);
}

export function formatActionLabel(action: string): string {
  return humanize(action);
}

function humanize(value: string): string {
  return value
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export type ActionPillStyle = 'create' | 'update' | 'publish' | 'hide' | 'delete' | 'auth';

export function getActionPillStyle(action: string): ActionPillStyle {
  if (action === 'LOGIN' || action === 'LOGOUT' || action === 'PASSWORD_CHANGED') {
    return 'auth';
  }
  if (action.endsWith('_PUBLISHED')) return 'publish';
  if (action.endsWith('_HIDDEN') || action.endsWith('_ARCHIVED')) return 'hide';
  if (action.endsWith('_DELETED')) return 'delete';
  if (action.endsWith('_CREATED')) return 'create';
  return 'update';
}

export const ACTION_PILL_CLASSES: Record<ActionPillStyle, string> = {
  create: 'bg-[#EAF8F1] text-[#16865C]',
  update: 'bg-[#EAF2FF] text-[#0052CC]',
  publish: 'bg-[#E9F7F0] text-[#117A52]',
  hide: 'bg-[#FFF6E5] text-[#9A6700]',
  delete: 'bg-[#FFF0EE] text-[#C9372C]',
  auth: 'bg-[#F0F2F5] text-[#667085]',
};

export const PROJECT_PILL_CLASSES: Record<'WATER' | 'WASH' | 'GLOBAL', string> = {
  WATER: 'bg-[#E5F8FB] text-[#007F95]',
  WASH: 'bg-[#EAF8F1] text-[#16865C]',
  GLOBAL: 'bg-[#F0F2F5] text-[#667085]',
};

export function formatProjectLabel(project: 'WATER' | 'WASH' | null): string {
  if (project === 'WATER') return 'SAAT Water';
  if (project === 'WASH') return 'SAAT Wash';
  return 'Global';
}

export function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatLogTimestamp(isoDate: string): string {
  const date = new Date(isoDate);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();

  const time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  if (isToday) return time;

  return `${date.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${time}`;
}
