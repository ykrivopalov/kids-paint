import { vi } from 'vitest';

export interface MockCanvasContext {
    buffer: Uint8ClampedArray;
    lineCap: CanvasLineCap;
    lineJoin: CanvasLineJoin;
    fillStyle: string;
    strokeStyle: string;
    lineWidth: number;
    font: string;
    textAlign: CanvasTextAlign;
    textBaseline: CanvasTextBaseline;
    fillStyles: string[];
    fillRect: ReturnType<typeof vi.fn>;
    beginPath: ReturnType<typeof vi.fn>;
    moveTo: ReturnType<typeof vi.fn>;
    lineTo: ReturnType<typeof vi.fn>;
    stroke: ReturnType<typeof vi.fn>;
    closePath: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    restore: ReturnType<typeof vi.fn>;
    translate: ReturnType<typeof vi.fn>;
    scale: ReturnType<typeof vi.fn>;
    bezierCurveTo: ReturnType<typeof vi.fn>;
    quadraticCurveTo: ReturnType<typeof vi.fn>;
    arc: ReturnType<typeof vi.fn>;
    fill: ReturnType<typeof vi.fn>;
    fillText: ReturnType<typeof vi.fn>;
    drawImage: ReturnType<typeof vi.fn>;
    getImageData: ReturnType<typeof vi.fn>;
    putImageData: ReturnType<typeof vi.fn>;
}

export function createMockCanvasContext(width: number, height: number, initialFill = 255): MockCanvasContext {
    const buffer = new Uint8ClampedArray(width * height * 4);
    buffer.fill(initialFill);

    const ctx: MockCanvasContext = {
        buffer,
        lineCap: 'butt',
        lineJoin: 'miter',
        fillStyle: '',
        strokeStyle: '',
        lineWidth: 1,
        font: '',
        textAlign: 'start',
        textBaseline: 'alphabetic',
        fillStyles: [],
        fillRect: vi.fn(),
        beginPath: vi.fn(),
        moveTo: vi.fn(),
        lineTo: vi.fn(),
        stroke: vi.fn(),
        closePath: vi.fn(),
        save: vi.fn(),
        restore: vi.fn(),
        translate: vi.fn(),
        scale: vi.fn(),
        bezierCurveTo: vi.fn(),
        quadraticCurveTo: vi.fn(),
        arc: vi.fn(),
        fill: vi.fn(() => {
            ctx.fillStyles.push(ctx.fillStyle);
        }),
        fillText: vi.fn(),
        drawImage: vi.fn(),
        getImageData: vi.fn((_x: number, _y: number, w: number, h: number) => ({
            data: new Uint8ClampedArray(buffer.subarray(0, w * h * 4)),
            width: w,
            height: h,
            colorSpace: 'srgb' as PredefinedColorSpace,
        })),
        putImageData: vi.fn((imgData: ImageData) => {
            buffer.set(imgData.data.subarray(0, buffer.length));
        }),
    };

    return ctx;
}

export function asRenderingContext2D(mock: MockCanvasContext): CanvasRenderingContext2D {
    return mock as unknown as CanvasRenderingContext2D;
}
