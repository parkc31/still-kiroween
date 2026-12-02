export interface CanvasCall {
  readonly name: string;
  readonly args: readonly unknown[];
}

interface GradientReference {
  readonly gradient: number;
}

class RecordedGradient implements CanvasGradient {
  readonly id: number;
  readonly #record: (name: string, args: readonly unknown[]) => void;

  constructor(id: number, record: (name: string, args: readonly unknown[]) => void) {
    this.id = id;
    this.#record = record;
  }

  addColorStop(offset: number, color: string): void {
    this.#record('gradient.addColorStop', [this.id, offset, color]);
  }
}

function normalize(value: unknown): unknown {
  if (value instanceof RecordedGradient) {
    return { gradient: value.id } satisfies GradientReference;
  }
  return value;
}

export interface FakeCanvas {
  readonly ctx: CanvasRenderingContext2D;
  readonly calls: readonly CanvasCall[];
}

interface FakeContextOptions {
  readonly recordCalls?: boolean;
}

export function createFakeContext(options: FakeContextOptions = {}): FakeCanvas {
  let recordedCalls: readonly CanvasCall[] = [];
  let nextGradientId = 0;
  const record = (name: string, args: readonly unknown[] = []): void => {
    if (options.recordCalls === false) return;
    recordedCalls = [...recordedCalls, { name, args: args.map(normalize) }];
  };
  const method = (name: string) => (...args: readonly unknown[]): void => record(name, args);
  const createGradient = (name: string, args: readonly unknown[]): CanvasGradient => {
    record(name, args);
    const gradient = new RecordedGradient(nextGradientId, record);
    nextGradientId += 1;
    return gradient;
  };
  const target: Record<PropertyKey, unknown> = {
    save: method('save'),
    restore: method('restore'),
    beginPath: method('beginPath'),
    closePath: method('closePath'),
    moveTo: method('moveTo'),
    lineTo: method('lineTo'),
    bezierCurveTo: method('bezierCurveTo'),
    quadraticCurveTo: method('quadraticCurveTo'),
    arc: method('arc'),
    ellipse: method('ellipse'),
    roundRect: method('roundRect'),
    rect: method('rect'),
    fill: method('fill'),
    stroke: method('stroke'),
    fillRect: method('fillRect'),
    clearRect: method('clearRect'),
    clip: method('clip'),
    translate: method('translate'),
    rotate: method('rotate'),
    scale: method('scale'),
    setTransform: method('setTransform'),
    transform: method('transform'),
    drawImage: method('drawImage'),
    fillText: method('fillText'),
    strokeText: method('strokeText'),
    setLineDash: method('setLineDash'),
    getLineDash: (): number[] => [],
    measureText: (text: string): TextMetrics => ({ width: text.length * 6 }) as TextMetrics,
    createLinearGradient: (...args: readonly unknown[]): CanvasGradient => createGradient('createLinearGradient', args),
    createRadialGradient: (...args: readonly unknown[]): CanvasGradient => createGradient('createRadialGradient', args),
  };
  const proxy = new Proxy(target, {
    set(object, property, value): boolean {
      object[property] = value;
      record(`set:${String(property)}`, [value]);
      return true;
    },
  });

  return {
    ctx: proxy as unknown as CanvasRenderingContext2D,
    get calls(): readonly CanvasCall[] {
      return recordedCalls;
    },
  };
}
