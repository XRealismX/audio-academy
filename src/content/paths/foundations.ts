import type { Path } from '../../lib/content/schema';

export const foundationsPath: Path = {
  id: 'foundations',
  title: 'Foundations',
  description:
    'Start from the physics of sound and move into decibels, gain staging, headroom, and clipping in order.',
  moduleIds: ['what-is-sound', 'gain-and-decibels'],
  completionBadge: {
    id: 'pathfinder',
    name: 'Pathfinder',
    description: 'Complete every Module in the Foundations Path.',
  },
};
