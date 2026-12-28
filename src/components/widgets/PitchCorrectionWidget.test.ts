import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { createFakeAudioRig } from '../../lib/audio/testAudioFake';
import PitchCorrectionWidget from './PitchCorrectionWidget.svelte';

describe('PitchCorrectionWidget', () => {
  it('allows selecting key/scale, toggling natural vs hard-tune, and tuning retune speed', async () => {
    const rig = createFakeAudioRig();
    const { unmount } = render(PitchCorrectionWidget, {
      props: {
        title: 'Pitch Corrector',
        description: 'Tune a detuned vocal melody to the song key.',
        audioService: rig.audioService,
      },
    });

    expect(rig.createContext).not.toHaveBeenCalled();
    expect(screen.getByRole('img', { name: /pitch correction curve/i })).toBeInTheDocument();

    await fireEvent.change(screen.getByRole('combobox', { name: /^key$/i }), {
      target: { value: 'C' },
    });
    await fireEvent.change(screen.getByRole('combobox', { name: /^scale$/i }), {
      target: { value: 'major' },
    });
    await fireEvent.input(screen.getByRole('slider', { name: /retune speed/i }), {
      target: { value: '75' },
    });

    expect(screen.getByRole('status', { name: /goal feedback/i })).toHaveTextContent(
      /target reached/i,
    );

    await fireEvent.click(screen.getByRole('button', { name: /hard-tune/i }));
    expect(screen.getByRole('status', { name: /goal feedback/i })).toHaveTextContent(/watch out/i);

    await fireEvent.click(screen.getByRole('button', { name: /play/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /stop/i })).toHaveAttribute('aria-pressed', 'true');
    });

    unmount();
    expect(rig.oscillators).toHaveLength(1);
  });
});
