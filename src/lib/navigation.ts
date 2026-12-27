export type ViewId = 'home' | 'library' | 'lesson' | 'profile';

export interface NavItem {
  readonly id: ViewId;
  readonly label: string;
  readonly description: string;
}

export const NAV_ITEMS: readonly NavItem[] = [
  {
    id: 'home',
    label: 'Home',
    description: 'Guided Paths',
  },
  {
    id: 'library',
    label: 'Library',
    description: 'All Modules',
  },
  {
    id: 'lesson',
    label: 'Lesson',
    description: 'Active Lesson',
  },
  {
    id: 'profile',
    label: 'Profile',
    description: 'Progress, XP & Badges',
  },
];
