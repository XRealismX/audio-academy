import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { createFakeAudioRig } from '../../lib/audio/testAudioFake';
import CompressionWidget from './CompressionWidget.svelte';

describe('CompressionWidget', () => {
  it('renders compressor controls and GR meter and reaches target with balanced vocal settings', async () => {
    const rig = createFakeAudioRig();
    const { unmount } = render(CompressionWidget, {
      props: {
        title: 'Vocal Compressor',
        description: 'Tame dynamic peaks while lifting quiet words.',
        audioService: rig.audioService,
      },
    });

    expect(screen.getByRole('meter', { name: /gain reduction/i })).toBeInTheDocument();
    expect(rig.createContext).not.toHaveBeenCalled();

    await fireEvent.input(screen.getByRole('slider', { name: /threshold/i }), {
      target: { value: '-22' },
    });
    await fireEvent.input(screen.getByRole('slider', { name: /ratio/i }), {
      target: { value: '4' },
    });
    await fireEvent.input(screen.getByRole('slider', { name: /attack/i }), {
      target: { value: '15' },
    });
    await fireEvent.input(screen.getByRole('slider', { name: /makeup gain/i }), {
      target: { value: '4' },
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
