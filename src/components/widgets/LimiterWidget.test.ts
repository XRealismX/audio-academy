import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { createFakeAudioRig } from '../../lib/audio/testAudioFake';
import LimiterWidget from './LimiterWidget.svelte';

describe('LimiterWidget', () => {
  it('renders peak dBFS and GR meters and hits the -1.0 dBFS ceiling target', async () => {
    const rig = createFakeAudioRig();
    const { unmount } = render(LimiterWidget, {
      props: {
        title: 'Brick-Wall Limiter',
        description: 'Control master peaks cleanly.',
        audioService: rig.audioService,
      },
    });

    expect(rig.createContext).not.toHaveBeenCalled();
    expect(screen.getByRole('meter', { name: /sample peak/i })).toBeInTheDocument();
    expect(screen.getByRole('meter', { name: /gain reduction/i })).toBeInTheDocument();

    await fireEvent.input(screen.getByRole('slider', { name: /input drive/i }), {
      target: { value: '3.5' },
    });
    await fireEvent.input(screen.getByRole('slider', { name: /ceiling/i }), {
      target: { value: '-1' },
    });

    expect(screen.getByRole('status', { name: /goal feedback/i })).toHaveTextContent(
      /target reached/i,
    );

    await fireEvent.click(screen.getByRole('button', { name: /play/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /stop/i })).toHaveAttribute('aria-pressed', 'true');
    });

    unmount();
    expect(rig.compressors).toHaveLength(1);
  });
});
