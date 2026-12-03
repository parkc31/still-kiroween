import { vi } from 'vitest';
import { CELL_FULL, CELL_WARN, type FieldResult } from '../../src/scene/field';
import { drawHorrorDither, packRgba, quantizeHorror } from '../../src/scene/horrorDither';
import { placeholderSkin } from '../../src/scene/skins/placeholder';

describe('horror palette quantization', () => {
  it('maps black and white to the darkest and lightest tones', () => {
    expect(quantizeHorror(0, 0, 0, 0, 0)).toBe(0);
    expect(quantizeHorror(255, 255, 255, 0, 0)).toBe(3);
  });

  it('quantizes orange wood into the four-tone palette instead of the red accent', () => {
    const tone = quantizeHorror(200, 120, 70, 7, 11);
    expect([0, 1, 2, 3]).toContain(tone);
  });

  it('uses a fixed repeating Bayer pattern only for middle tones', () => {
    expect(quantizeHorror(180, 180, 180, 0, 0)).toBe(2);
    expect(quantizeHorror(180, 180, 180, 1, 0)).toBe(1);
    expect(quantizeHorror(180, 180, 180, 4, 0)).toBe(2);
    expect(quantizeHorror(180, 180, 180, 1, 4)).toBe(1);
  });

  it('packs RGBA values in the platform byte order used by Uint32Array', () => {
    const bytes = new Uint8Array(new Uint32Array([packRgba(10, 7, 6, 255)]).buffer);
    expect([...bytes]).toEqual([10, 7, 6, 255]);
  });

  it('clamps invalid and out-of-range color channels deterministically', () => {
    expect(quantizeHorror(Number.NaN, -20, 999, 0, 0)).toBe(0);
    expect(quantizeHorror(Number.NaN, -20, 999, 0, 0)).toBe(
      quantizeHorror(Number.NaN, -20, 999, 0, 0),
    );
  });
});

describe('horror dither cache', () => {
  it('falls back first, refreshes at 83ms, and masks once per field cell', () => {
    const fake = createDitherContexts();
    const visible = vi.fn(() => true);
    const draw = (elapsedMs: number, hauntKey: string, field = fullField()) => drawHorrorDither(fake.main, {
      field,
      horror: placeholderSkin.horror,
      elapsedMs,
      hauntKey,
      isCellVisible: visible,
    });

    expect(draw(0, 'ghost:0.4')).toBe(false);
    expect(fake.capture.drawImage).toHaveBeenCalledTimes(1);
    expect(fake.capture.getImageData).not.toHaveBeenCalled();
    expect(fake.main.drawImage).not.toHaveBeenCalled();

    expect(draw(0, 'ghost:0.4')).toBe(false);
    expect(fake.capture.getImageData).not.toHaveBeenCalled();
    expect(draw(0, 'ghost:0.4')).toBe(true);
    expect(fake.capture.getImageData).toHaveBeenCalledTimes(1);
    expect(outputColors(fake.outputData)).toEqual(expect.arrayContaining(['#0a0706', '#2b1312']));
    expect(outputColors(fake.outputData)).not.toContain('#b0101a');

    expect(draw(50, 'ghost:0.4')).toBe(true);
    expect(draw(82, 'ghost:0.4')).toBe(true);
    expect(fake.capture.drawImage).toHaveBeenCalledTimes(1);
    expect(draw(83, 'ghost:0.4')).toBe(true);
    expect(fake.capture.drawImage).toHaveBeenCalledTimes(2);
    expect(draw(83, 'ghost:0.4')).toBe(true);
    expect(fake.capture.getImageData).toHaveBeenCalledTimes(1);
    expect(draw(83, 'ghost:0.4')).toBe(true);

    expect(draw(84, 'ghost:0.5')).toBe(true);
    expect(draw(84, 'ghost:0.5')).toBe(true);
    expect(draw(84, 'ghost:0.5')).toBe(true);
    expect(draw(85, 'ghost:0.5', fieldWithWarning())).toBe(true);
    expect(draw(85, 'ghost:0.5', fieldWithWarning())).toBe(true);
    expect(draw(85, 'ghost:0.5', fieldWithWarning())).toBe(true);

    expect(fake.capture.getImageData).toHaveBeenCalledTimes(4);
    expect(fake.output.putImageData).toHaveBeenCalledTimes(4);
    expect(fake.main.drawImage).toHaveBeenCalledTimes(12);
    expect(visible).toHaveBeenCalledTimes(120 * 75 * 14);
    expect(fake.outputCanvas).toMatchObject({ width: 240, height: 150 });
    expect(fake.captureCanvas).toMatchObject({ width: 240, height: 150 });
    expect(fake.captureCanvas.getContext).toHaveBeenCalledWith('2d', { willReadFrequently: true });
  });

  it('resolves a pending capture when animation time moves backwards', () => {
    const fake = createDitherContexts();
    const options = (elapsedMs: number) => ({
      field: fullField(),
      horror: placeholderSkin.horror,
      elapsedMs,
      hauntKey: 'ghost:0.4',
      isCellVisible: () => true,
    });

    expect(drawHorrorDither(fake.main, options(1_000))).toBe(false);
    expect(drawHorrorDither(fake.main, options(0))).toBe(false);
    expect(drawHorrorDither(fake.main, options(0))).toBe(true);
    expect(drawHorrorDither(fake.main, options(0))).toBe(true);
    expect(drawHorrorDither(fake.main, options(0))).toBe(true);
    expect(fake.capture.getImageData).toHaveBeenCalledTimes(2);
    expect(fake.capture.drawImage).toHaveBeenCalledTimes(2);
  });
});

function fullField(): FieldResult {
  return {
    cells: new Uint8Array(120 * 75).fill(CELL_FULL),
    columns: 120,
    rows: 75,
    cellSize: 4,
    ratio: 1,
  };
}

function fieldWithWarning(): FieldResult {
  const cells = new Uint8Array(120 * 75).fill(CELL_FULL);
  cells[0] = CELL_WARN;
  return { ...fullField(), cells };
}

function outputColors(data: Uint8ClampedArray): string[] {
  const colors = new Set<string>();
  for (let index = 0; index < data.length; index += 4) {
    colors.add(`#${[data[index], data[index + 1], data[index + 2]]
      .map((channel) => (channel ?? 0).toString(16).padStart(2, '0'))
      .join('')}`);
  }
  return [...colors].sort();
}

function createDitherContexts() {
  const sourceData = orangeSourceData();
  const outputData = new Uint8ClampedArray(240 * 150 * 4);
  const output = {
    putImageData: vi.fn(),
    createImageData: vi.fn(() => ({ data: outputData })),
  };
  const capture = {
    imageSmoothingEnabled: true,
    drawImage: vi.fn(),
    getImageData: vi.fn(() => ({ data: sourceData })),
  };
  const outputCanvas = { width: 0, height: 0, getContext: vi.fn(() => output) };
  const captureCanvas = { width: 0, height: 0, getContext: vi.fn(() => capture) };
  const createElement = vi.fn()
    .mockReturnValueOnce(outputCanvas)
    .mockReturnValueOnce(captureCanvas);
  const mainCanvas = { width: 480, height: 300, ownerDocument: { createElement } };
  const main = {
    canvas: mainCanvas,
    imageSmoothingEnabled: true,
    drawImage: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
  };
  return {
    main: main as unknown as CanvasRenderingContext2D,
    output,
    capture,
    outputCanvas,
    captureCanvas,
    outputData,
  };
}

function orangeSourceData(): Uint8ClampedArray {
  const data = new Uint8ClampedArray(240 * 150 * 4);
  for (let index = 0; index < data.length; index += 4) {
    data[index] = 200;
    data[index + 1] = 120;
    data[index + 2] = 70;
    data[index + 3] = 255;
  }
  return data;
}
