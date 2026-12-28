import type { Path } from '../../lib/content/schema';

export const audioEffectsPath: Path = {
  id: 'audio-effects',
  title: 'Audio Effects',
  description:
    'Learn the 10 core mixing effects — tone, dynamics, space, modulation, cleanup, limiting, and pitch correction — in a DAW-agnostic way.',
  moduleIds: [
    'eq',
    'compression',
    'reverb',
    'delay',
    'saturation',
    'chorus',
    'flanger',
    'noise-gate',
    'limiter',
    'pitch-correction',
  ],
  completionBadge: {
    id: 'effects-architect',
    name: 'Effects Architect',
    description: 'Complete every Module in the Audio Effects Path.',
  },
};
