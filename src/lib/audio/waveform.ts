export function findRisingZeroCrossing(samples: Float32Array<ArrayBuffer>): number {
  const searchLimit = Math.floor(samples.length / 2);
  for (let i = 1; i < searchLimit; i++) {
    if (samples[i - 1] < 0 && samples[i] >= 0) {
      return i;
    }
  }
  return 0;
}

export function drawWaveformCanvas(
  canvas: HTMLCanvasElement | null,
  samples: Float32Array<ArrayBuffer>,
  playing: boolean,
): void {
  if (!canvas) {
    return;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return;
  }

  const { width, height } = canvas;
  const midY = height / 2;

  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, 0, width, height);

  // Subtle centerline reference
  ctx.strokeStyle = '#27272a';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, midY);
  ctx.lineTo(width, midY);
  ctx.stroke();

  const triggerIndex = playing ? findRisingZeroCrossing(samples) : 0;
  const drawCount = Math.min(samples.length - triggerIndex, 1024);
  if (drawCount <= 1) {
    return;
  }

  ctx.strokeStyle = playing ? '#fbbf24' : '#52525b';
  ctx.lineWidth = 2;
  ctx.beginPath();

  for (let i = 0; i < drawCount; i++) {
    const x = (i / (drawCount - 1)) * width;
    const y = midY - samples[triggerIndex + i] * (height * 0.42);
    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }

  ctx.stroke();
}
