import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRef } from 'react';
import { render, fireEvent } from '@testing-library/react';
import Canvas from '../src/components/Canvas';
import type { BrushSize, CanvasHandle, StampType } from '../src/types';
import { asRenderingContext2D, createMockCanvasContext, type MockCanvasContext } from './helpers/mockCanvas';

function getCanvas(container: HTMLElement): HTMLCanvasElement {
    const canvas = container.querySelector('canvas');
    if (!canvas) {
        throw new Error('Expected <canvas> element to be rendered');
    }
    return canvas;
}

describe('Canvas', () => {
    const W = 40;
    const H = 40;
    let origInnerWidth: number;
    let origInnerHeight: number;
    let mainCtx: MockCanvasContext;
    let offCtx: MockCanvasContext;

    beforeEach(() => {
        origInnerWidth = window.innerWidth;
        origInnerHeight = window.innerHeight;
        window.innerWidth = W;
        window.innerHeight = H;

        mainCtx = createMockCanvasContext(W, H, 255);
        offCtx = createMockCanvasContext(W, H, 0);

        vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
            return asRenderingContext2D(this.isConnected ? mainCtx : offCtx);
        });

        vi.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect').mockReturnValue({
            left: 0,
            top: 0,
            width: W,
            height: H,
            right: W,
            bottom: H,
            x: 0,
            y: 0,
            toJSON: () => ({}),
        });
    });

    afterEach(() => {
        window.innerWidth = origInnerWidth;
        window.innerHeight = origInnerHeight;
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it('initializes white background and updates strokeStyle/lineWidth for brush and eraser', () => {
        const { rerender } = render(
            <Canvas color="#FF0000" tool="brush" brushSize={15} activeTemplate={null} />
        );

        expect(mainCtx.lineCap).toBe('round');
        expect(mainCtx.lineJoin).toBe('round');
        expect(mainCtx.fillStyle).toBe('white');
        expect(mainCtx.fillRect).toHaveBeenCalledWith(0, 0, W, H);
        expect(mainCtx.strokeStyle).toBe('#FF0000');
        expect(mainCtx.lineWidth).toBe(15);

        rerender(<Canvas color="#FF0000" tool="eraser" brushSize={15} activeTemplate={null} />);
        expect(mainCtx.strokeStyle).toBe('#ffffff');
        expect(mainCtx.lineWidth).toBe(30);
    });

    it('draws smooth freehand brush paths and cycles rainbow hues', () => {
        const { container } = render(
            <Canvas color="#0000FF" tool="brush" brushSize={5} activeTemplate={null} />
        );
        const canvas = getCanvas(container);

        fireEvent.pointerDown(canvas, { clientX: 5, clientY: 6 });
        fireEvent.pointerMove(canvas, { clientX: 10, clientY: 12 });
        fireEvent.pointerUp(canvas);

        expect(mainCtx.beginPath).toHaveBeenCalled();
        expect(mainCtx.moveTo).toHaveBeenCalledWith(5, 6);
        expect(mainCtx.lineTo).toHaveBeenCalledWith(10, 12);
        expect(mainCtx.stroke).toHaveBeenCalledTimes(1);
        expect(mainCtx.closePath).toHaveBeenCalledTimes(1);

        // Rainbow brush cycles HSL strokeStyle
        const { container: rainbowContainer } = render(
            <Canvas color="RAINBOW" tool="brush" brushSize={5} activeTemplate={null} />
        );
        const rainbowCanvas = getCanvas(rainbowContainer);
        mainCtx.strokeStyle = '';

        fireEvent.pointerDown(rainbowCanvas, { clientX: 1, clientY: 1 });
        expect(mainCtx.strokeStyle).toMatch(/^hsl\(\d+, 100%, 50%\)$/);
        const firstHueStyle = mainCtx.strokeStyle;

        fireEvent.pointerMove(rainbowCanvas, { clientX: 4, clientY: 4 });
        expect(mainCtx.strokeStyle).toMatch(/^hsl\(\d+, 100%, 50%\)$/);
        expect(mainCtx.strokeStyle).not.toBe(firstHueStyle);
    });

    it('stops drawing on pointerLeave and pointerCancel', () => {
        const { container } = render(
            <Canvas color="#FF0000" tool="brush" brushSize={15} activeTemplate={null} />
        );
        const canvas = getCanvas(container);

        fireEvent.pointerDown(canvas, { clientX: 2, clientY: 2 });
        fireEvent.pointerLeave(canvas);
        mainCtx.lineTo.mockClear();
        fireEvent.pointerMove(canvas, { clientX: 8, clientY: 8 });
        expect(mainCtx.lineTo).not.toHaveBeenCalled();

        fireEvent.pointerDown(canvas, { clientX: 3, clientY: 3 });
        fireEvent.pointerCancel(canvas);
        mainCtx.lineTo.mockClear();
        fireEvent.pointerMove(canvas, { clientX: 9, clientY: 9 });
        expect(mainCtx.lineTo).not.toHaveBeenCalled();
    });

    it('draws spray particles on pointer down and move including rainbow mode', () => {
        const { container } = render(
            <Canvas color="RAINBOW" tool="spray" brushSize={15} activeTemplate={null} />
        );
        const canvas = getCanvas(container);
        mainCtx.fillRect.mockClear();

        fireEvent.pointerDown(canvas, { clientX: 10, clientY: 10 });
        expect(mainCtx.fillRect).toHaveBeenCalledTimes(50);
        expect(mainCtx.fillStyle).toMatch(/^hsl\(\d+, 100%, 50%\)$/);

        fireEvent.pointerMove(canvas, { clientX: 15, clientY: 15 });
        expect(mainCtx.fillRect).toHaveBeenCalledTimes(100);
        fireEvent.pointerUp(canvas);
    });

    it('places all geometric stamps and uses contrast center for yellow flowers', () => {
        const stamps: readonly StampType[] = ['star', 'heart', 'flower', 'circle', 'sparkles'];
        for (const stamp of stamps) {
            const ctx = createMockCanvasContext(W, H, 255);
            vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(asRenderingContext2D(ctx));
            const { container, unmount } = render(
                <Canvas
                    color={stamp === 'flower' ? '#FFFF00' : '#FF0000'}
                    tool="stamp"
                    stamp={stamp}
                    brushSize={15}
                    activeTemplate={null}
                />
            );
            fireEvent.pointerDown(getCanvas(container), { clientX: 20, clientY: 20, timeStamp: 100 });
            expect(ctx.fill).toHaveBeenCalled();

            if (stamp === 'heart') {
                expect(ctx.bezierCurveTo).toHaveBeenCalledTimes(4);
            } else if (stamp === 'flower') {
                expect(ctx.fillStyles).toContain('#FF8C00');
            } else if (stamp === 'sparkles') {
                expect(ctx.quadraticCurveTo).toHaveBeenCalledTimes(12);
            } else if (stamp === 'circle') {
                expect(ctx.arc).toHaveBeenCalledTimes(1);
            } else if (stamp === 'star') {
                expect(ctx.lineTo).toHaveBeenCalled();
            }
            unmount();
        }

        // Non-yellow flower uses #FFD700 center core
        const redFlowerCtx = createMockCanvasContext(W, H, 255);
        vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(asRenderingContext2D(redFlowerCtx));
        const { container } = render(
            <Canvas color="#FF0000" tool="stamp" stamp="flower" brushSize={15} activeTemplate={null} />
        );
        fireEvent.pointerDown(getCanvas(container), { clientX: 20, clientY: 20 });
        expect(redFlowerCtx.fillStyles).toContain('#FFD700');
    });

    it('renders emoji stamps scaled by brushSize and throttles drag stamping', () => {
        const expectedSizes: ReadonlyArray<readonly [BrushSize, string]> = [
            [5, '24px serif'],
            [15, '48px serif'],
            [30, '80px serif'],
        ];
        for (const [size, font] of expectedSizes) {
            const ctx = createMockCanvasContext(W, H, 255);
            vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(asRenderingContext2D(ctx));
            const { container, unmount } = render(
                <Canvas color="#FF0000" tool="stamp" stamp="emoji" emoji="🚀" brushSize={size} activeTemplate={null} />
            );
            fireEvent.pointerDown(getCanvas(container), { clientX: 10, clientY: 10, timeStamp: 100 });
            expect(ctx.font).toBe(font);
            expect(ctx.fillText).toHaveBeenCalledWith('🚀', 10, 10);
            unmount();
        }

        // Drag-stamping throttling (for brushSize=5, itemSize=24, minDistance=32.4, minDelay=120)
        const dragCtx = createMockCanvasContext(W, H, 255);
        vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(asRenderingContext2D(dragCtx));
        const { container } = render(
            <Canvas color="#FF0000" tool="stamp" stamp="emoji" emoji="⭐" brushSize={5} activeTemplate={null} />
        );
        const canvas = getCanvas(container);

        const dispatchPointer = (type: string, clientX: number, clientY: number, timeStamp: number) => {
            const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX, clientY });
            Object.defineProperty(event, 'timeStamp', { value: timeStamp });
            canvas.dispatchEvent(event);
        };

        dispatchPointer('pointerdown', 0, 0, 1000);
        expect(dragCtx.fillText).toHaveBeenCalledTimes(1);

        // Too close and too soon
        dispatchPointer('pointermove', 10, 0, 1050);
        expect(dragCtx.fillText).toHaveBeenCalledTimes(1);

        // Far enough, too soon
        dispatchPointer('pointermove', 40, 0, 1050);
        expect(dragCtx.fillText).toHaveBeenCalledTimes(1);

        // Long enough, too close
        dispatchPointer('pointermove', 10, 0, 1200);
        expect(dragCtx.fillText).toHaveBeenCalledTimes(1);

        // Far enough AND long enough
        dispatchPointer('pointermove', 40, 0, 1200);
        expect(dragCtx.fillText).toHaveBeenCalledTimes(2);
    });

    it('runs flood fill on pointerDown for solid and rainbow colors', () => {
        const { container } = render(
            <Canvas color="#FF0000" tool="fill" brushSize={15} activeTemplate={null} />
        );
        fireEvent.pointerDown(getCanvas(container), { clientX: 5, clientY: 5 });
        expect(mainCtx.putImageData).toHaveBeenCalledTimes(1);
        expect(mainCtx.buffer[0]).toBe(255);
        expect(mainCtx.buffer[1]).toBe(0);
        expect(mainCtx.buffer[2]).toBe(0);

        const rainbowCtx = createMockCanvasContext(W, H, 255);
        vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(asRenderingContext2D(rainbowCtx));
        const { container: rainbowContainer } = render(
            <Canvas color="RAINBOW" tool="fill" brushSize={15} activeTemplate={null} />
        );
        fireEvent.pointerDown(getCanvas(rainbowContainer), { clientX: 5, clientY: 5 });
        expect(rainbowCtx.putImageData).toHaveBeenCalledTimes(1);
        expect(rainbowCtx.buffer.slice(0, 3)).not.toEqual(new Uint8ClampedArray([255, 255, 255]));
    });

    it('respects loaded template overlay boundaries during flood fill', () => {
        // Vertical black stroke at x=20 in offscreen template buffer
        for (let y = 0; y < H; y++) {
            const idx = (y * W + 20) * 4;
            offCtx.buffer[idx + 3] = 255;
        }

        const createdImages: MockImage[] = [];
        class MockImage {
            crossOrigin = '';
            src = '';
            onload: (() => void) | null = null;
            complete = true;
            constructor() {
                createdImages.push(this);
            }
        }
        vi.stubGlobal('Image', MockImage);

        const { container } = render(
            <Canvas color="#00FF00" tool="fill" brushSize={15} activeTemplate="star.svg" />
        );
        expect(createdImages).toHaveLength(1);
        createdImages[0].onload?.();

        fireEvent.pointerDown(getCanvas(container), { clientX: 5, clientY: 5 });
        expect(mainCtx.putImageData).toHaveBeenCalledTimes(1);

        // Left side filled green
        const leftIdx = (5 * W + 5) * 4;
        expect([mainCtx.buffer[leftIdx], mainCtx.buffer[leftIdx + 1], mainCtx.buffer[leftIdx + 2]]).toEqual([0, 255, 0]);
        // Right side remains white
        const rightIdx = (5 * W + 30) * 4;
        expect([mainCtx.buffer[rightIdx], mainCtx.buffer[rightIdx + 1], mainCtx.buffer[rightIdx + 2]]).toEqual([255, 255, 255]);
    });

    it('exposes clearCanvas and download via imperative ref', () => {
        const ref = createRef<CanvasHandle>();
        render(<Canvas ref={ref} color="#FF0000" tool="brush" brushSize={15} activeTemplate={null} />);

        expect(ref.current).not.toBeNull();
        mainCtx.fillRect.mockClear();
        ref.current?.clearCanvas();
        expect(mainCtx.fillStyle).toBe('white');
        expect(mainCtx.fillRect).toHaveBeenCalledWith(0, 0, W, H);

        vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,abc');
        const createdLink = { download: '', href: '', click: vi.fn() };
        const origCreateElement = document.createElement.bind(document);
        vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
            if (tag === 'a') return createdLink as unknown as HTMLAnchorElement;
            return origCreateElement(tag);
        });

        ref.current?.download();
        expect(createdLink.download).toBe('my-painting.png');
        expect(createdLink.href).toBe('data:image/png;base64,abc');
        expect(createdLink.click).toHaveBeenCalledTimes(1);
    });
});
