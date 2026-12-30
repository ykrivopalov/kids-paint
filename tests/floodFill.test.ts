import { describe, it, expect } from 'vitest';
import { hexToRgba, hslToRgb, floodFill } from '../src/utils/floodFill';
import type { RgbaColor } from '../src/types';

describe('hexToRgba', () => {
    it('converts standard 6-digit hex colors correctly', () => {
        expect(hexToRgba('#FF0000')).toEqual([255, 0, 0, 255]);
        expect(hexToRgba('#00FF00')).toEqual([0, 255, 0, 255]);
        expect(hexToRgba('#0000FF')).toEqual([0, 0, 255, 255]);
        expect(hexToRgba('#FFFFFF')).toEqual([255, 255, 255, 255]);
        expect(hexToRgba('#000000')).toEqual([0, 0, 0, 255]);
    });

    it('supports shorthand, missing #, whitespace, and mixed case', () => {
        expect(hexToRgba('#f00')).toEqual([255, 0, 0, 255]);
        expect(hexToRgba('abc')).toEqual([170, 187, 204, 255]);
        expect(hexToRgba('ff8800')).toEqual([255, 136, 0, 255]);
        expect(hexToRgba('  #123456  ')).toEqual([0x12, 0x34, 0x56, 255]);
        expect(hexToRgba('#aBcDeF')).toEqual([0xab, 0xcd, 0xef, 255]);
    });

    it('falls back to opaque black for invalid inputs', () => {
        expect(hexToRgba('invalid')).toEqual([0, 0, 0, 255]);
        expect(hexToRgba('#GGGGGG')).toEqual([0, 0, 0, 255]);
        expect(hexToRgba('#12')).toEqual([0, 0, 0, 255]);
        expect(hexToRgba('#1234')).toEqual([0, 0, 0, 255]);
        expect(hexToRgba('#12345678')).toEqual([0, 0, 0, 255]);
        expect(hexToRgba('')).toEqual([0, 0, 0, 255]);
        expect(hexToRgba(undefined)).toEqual([0, 0, 0, 255]);
        expect(hexToRgba(null)).toEqual([0, 0, 0, 255]);
    });
});

describe('hslToRgb', () => {
    it('converts primary HSL colors to RGBA correctly', () => {
        expect(hslToRgb(0, 1, 0.5)).toEqual([255, 0, 0, 255]);
        expect(hslToRgb(120, 1, 0.5)).toEqual([0, 255, 0, 255]);
        expect(hslToRgb(240, 1, 0.5)).toEqual([0, 0, 255, 255]);
    });

    it('wraps hues around 360 including negative angles', () => {
        expect(hslToRgb(360, 1, 0.5)).toEqual([255, 0, 0, 255]);
        expect(hslToRgb(720, 1, 0.5)).toEqual([255, 0, 0, 255]);
        expect(hslToRgb(-120, 1, 0.5)).toEqual([0, 0, 255, 255]);
    });

    it('uses default saturation and lightness arguments', () => {
        expect(hslToRgb(60)).toEqual([255, 255, 0, 255]);
    });

    it('handles achromatic colors when saturation is 0', () => {
        expect(hslToRgb(0, 0, 0)).toEqual([0, 0, 0, 255]);
        expect(hslToRgb(180, 0, 0.5)).toEqual([128, 128, 128, 255]);
        expect(hslToRgb(0, 0, 1)).toEqual([255, 255, 255, 255]);
    });

    it('handles lightness below and above 0.5 and intermediate hues', () => {
        expect(hslToRgb(0, 1, 0.25)).toEqual([128, 0, 0, 255]);
        expect(hslToRgb(120, 1, 0.75)).toEqual([128, 255, 128, 255]);
        expect(hslToRgb(30, 1, 0.5)).toEqual([255, 128, 0, 255]);
        expect(hslToRgb(180, 1, 0.5)).toEqual([0, 255, 255, 255]);
        expect(hslToRgb(300, 1, 0.5)).toEqual([255, 0, 255, 255]);
    });
});

function createSolidCanvas(width: number, height: number, color: RgbaColor = [255, 255, 255, 255]): Uint8ClampedArray {
    const data = new Uint8ClampedArray(width * height * 4);
    for (let i = 0; i < data.length; i += 4) {
        data[i] = color[0];
        data[i + 1] = color[1];
        data[i + 2] = color[2];
        data[i + 3] = color[3];
    }
    return data;
}

function getPixel(data: Uint8ClampedArray, width: number, x: number, y: number): RgbaColor {
    const idx = (y * width + x) * 4;
    return [data[idx], data[idx + 1], data[idx + 2], data[idx + 3]];
}

function setPixel(data: Uint8ClampedArray, width: number, x: number, y: number, color: RgbaColor): void {
    const idx = (y * width + x) * 4;
    data[idx] = color[0];
    data[idx + 1] = color[1];
    data[idx + 2] = color[2];
    data[idx + 3] = color[3];
}

describe('floodFill', () => {
    it('fills an enclosed rectangular region without leaking', () => {
        const W = 20;
        const H = 20;
        const data = createSolidCanvas(W, H);

        for (let x = 5; x <= 15; x++) {
            setPixel(data, W, x, 5, [0, 0, 0, 255]);
            setPixel(data, W, x, 15, [0, 0, 0, 255]);
        }
        for (let y = 5; y <= 15; y++) {
            setPixel(data, W, 5, y, [0, 0, 0, 255]);
            setPixel(data, W, 15, y, [0, 0, 0, 255]);
        }

        const result = floodFill({
            data,
            width: W,
            height: H,
            startX: 10,
            startY: 10,
            fillColor: [0, 0, 255, 255],
        });

        expect(result).toBe(true);
        expect(getPixel(data, W, 10, 10)).toEqual([0, 0, 255, 255]);
        expect(getPixel(data, W, 5, 5)).toEqual([0, 0, 0, 255]);
        expect(getPixel(data, W, 2, 2)).toEqual([255, 255, 255, 255]);
    });

    it('respects template overlay outlines as boundaries', () => {
        const W = 20;
        const H = 20;
        const data = createSolidCanvas(W, H);
        const templateData = new Uint8ClampedArray(W * H * 4);

        for (let y = 0; y < H; y++) {
            setPixel(templateData, W, 10, y, [0, 0, 0, 255]);
        }

        const result = floodFill({
            data,
            width: W,
            height: H,
            startX: 5,
            startY: 5,
            fillColor: [0, 255, 0, 255],
            templateData,
        });

        expect(result).toBe(true);
        expect(getPixel(data, W, 5, 5)).toEqual([0, 255, 0, 255]);
        expect(getPixel(data, W, 15, 5)).toEqual([255, 255, 255, 255]);
    });

    it('returns false when clicking on template boundary stroke', () => {
        const W = 10;
        const H = 10;
        const data = createSolidCanvas(W, H);
        const templateData = new Uint8ClampedArray(W * H * 4);
        setPixel(templateData, W, 5, 5, [0, 0, 0, 255]);

        const result = floodFill({
            data,
            width: W,
            height: H,
            startX: 5,
            startY: 5,
            fillColor: [255, 0, 0, 255],
            templateData,
        });

        expect(result).toBe(false);
    });

    it('uses template alpha > 64 as the boundary threshold', () => {
        const W = 10;
        const H = 1;
        const data = createSolidCanvas(W, H);
        const templateData = new Uint8ClampedArray(W * H * 4);

        // Alpha 64 should NOT block
        setPixel(templateData, W, 3, 0, [0, 0, 0, 64]);
        // Alpha 65 SHOULD block
        setPixel(templateData, W, 6, 0, [0, 0, 0, 65]);

        const result = floodFill({
            data,
            width: W,
            height: H,
            startX: 0,
            startY: 0,
            fillColor: [255, 0, 0, 255],
            templateData,
        });

        expect(result).toBe(true);
        expect(getPixel(data, W, 3, 0)).toEqual([255, 0, 0, 255]);
        expect(getPixel(data, W, 5, 0)).toEqual([255, 0, 0, 255]);
        expect(getPixel(data, W, 6, 0)).toEqual([255, 255, 255, 255]);
        expect(getPixel(data, W, 7, 0)).toEqual([255, 255, 255, 255]);

        // Starting directly on alpha 64 succeeds, alpha 65 fails
        const data2 = createSolidCanvas(2, 1);
        const tpl2 = new Uint8ClampedArray(2 * 4);
        setPixel(tpl2, 2, 0, 0, [0, 0, 0, 64]);
        setPixel(tpl2, 2, 1, 0, [0, 0, 0, 65]);
        expect(floodFill({ data: data2, width: 2, height: 1, startX: 1, startY: 0, fillColor: [0, 0, 255, 255], templateData: tpl2 })).toBe(false);
        expect(floodFill({ data: data2, width: 2, height: 1, startX: 0, startY: 0, fillColor: [0, 0, 255, 255], templateData: tpl2 })).toBe(true);
    });

    it('returns false when clicking an area already matching or very close to fill color', () => {
        const W = 10;
        const H = 10;
        const data = createSolidCanvas(W, H);

        expect(floodFill({
            data,
            width: W,
            height: H,
            startX: 5,
            startY: 5,
            fillColor: [255, 255, 255, 255],
        })).toBe(false);

        const nearData = createSolidCanvas(W, H, [253, 253, 253, 255]);
        const snapshot = new Uint8ClampedArray(nearData);
        expect(floodFill({
            data: nearData,
            width: W,
            height: H,
            startX: 5,
            startY: 5,
            fillColor: [255, 255, 255, 255],
        })).toBe(false);
        expect(nearData).toEqual(snapshot);
    });

    it('defaults alpha to 255 for 3-element fillColor and preserves explicit alpha', () => {
        const data1 = createSolidCanvas(2, 2);
        expect(floodFill({ data: data1, width: 2, height: 2, startX: 0, startY: 0, fillColor: [10, 20, 30] })).toBe(true);
        expect(getPixel(data1, 2, 1, 1)).toEqual([10, 20, 30, 255]);

        const data2 = createSolidCanvas(2, 2);
        expect(floodFill({ data: data2, width: 2, height: 2, startX: 0, startY: 0, fillColor: [10, 20, 30, 128] })).toBe(true);
        expect(getPixel(data2, 2, 1, 1)).toEqual([10, 20, 30, 128]);
    });

    it('respects default and custom color tolerance', () => {
        const W = 4;
        const H = 1;
        const data = createSolidCanvas(W, H, [255, 255, 255, 255]);
        // diff = 20+20+20 = 60 (within default 70)
        setPixel(data, W, 1, 0, [235, 235, 235, 255]);
        // diff = 30+30+30 = 90 (exceeds default 70)
        setPixel(data, W, 2, 0, [225, 225, 225, 255]);

        floodFill({ data, width: W, height: H, startX: 0, startY: 0, fillColor: [255, 0, 0, 255] });
        expect(getPixel(data, W, 0, 0)).toEqual([255, 0, 0, 255]);
        expect(getPixel(data, W, 1, 0)).toEqual([255, 0, 0, 255]);
        expect(getPixel(data, W, 2, 0)).toEqual([225, 225, 225, 255]);
        expect(getPixel(data, W, 3, 0)).toEqual([255, 255, 255, 255]);

        const customData = createSolidCanvas(W, H, [255, 255, 255, 255]);
        setPixel(customData, W, 1, 0, [245, 245, 245, 255]); // diff = 30
        floodFill({
            data: customData,
            width: W,
            height: H,
            startX: 0,
            startY: 0,
            fillColor: [0, 0, 255, 255],
            tolerance: 20,
        });
        expect(getPixel(customData, W, 0, 0)).toEqual([0, 0, 255, 255]);
        expect(getPixel(customData, W, 1, 0)).toEqual([245, 245, 245, 255]);
    });

    it('uses 4-way connectivity: fills L-shape and does not leak diagonally', () => {
        const W = 5;
        const H = 5;
        // L-shape surrounded by black
        const lData = createSolidCanvas(W, H, [0, 0, 0, 255]);
        const lCells: ReadonlyArray<[number, number]> = [[1, 1], [1, 2], [1, 3], [2, 3], [3, 3]];
        for (const [x, y] of lCells) {
            setPixel(lData, W, x, y, [255, 255, 255, 255]);
        }
        floodFill({ data: lData, width: W, height: H, startX: 1, startY: 1, fillColor: [0, 255, 0, 255] });
        for (const [x, y] of lCells) {
            expect(getPixel(lData, W, x, y)).toEqual([0, 255, 0, 255]);
        }
        expect(getPixel(lData, W, 2, 2)).toEqual([0, 0, 0, 255]);

        // Diagonal barrier separates (0,0) from (2,2) in 4-way connectivity
        const dData = createSolidCanvas(3, 3, [255, 255, 255, 255]);
        setPixel(dData, 3, 2, 0, [0, 0, 0, 255]);
        setPixel(dData, 3, 1, 1, [0, 0, 0, 255]);
        setPixel(dData, 3, 0, 2, [0, 0, 0, 255]);
        floodFill({ data: dData, width: 3, height: 3, startX: 0, startY: 0, fillColor: [255, 0, 0, 255] });
        expect(getPixel(dData, 3, 0, 0)).toEqual([255, 0, 0, 255]);
        expect(getPixel(dData, 3, 1, 0)).toEqual([255, 0, 0, 255]);
        expect(getPixel(dData, 3, 0, 1)).toEqual([255, 0, 0, 255]);
        expect(getPixel(dData, 3, 2, 2)).toEqual([255, 255, 255, 255]);
    });

    it('handles edge coordinates without wrapping rows and works on 1x1 canvas', () => {
        const W = 4;
        const H = 3;
        const data = createSolidCanvas(W, H, [255, 255, 255, 255]);
        // Wall separating row 0 and row 1
        for (let x = 0; x < W; x++) {
            setPixel(data, W, x, 1, [0, 0, 0, 255]);
        }
        floodFill({ data, width: W, height: H, startX: 0, startY: 0, fillColor: [255, 0, 0, 255] });
        expect(getPixel(data, W, 3, 0)).toEqual([255, 0, 0, 255]);
        expect(getPixel(data, W, 0, 2)).toEqual([255, 255, 255, 255]);

        floodFill({ data, width: W, height: H, startX: W - 1, startY: H - 1, fillColor: [0, 0, 255, 255] });
        expect(getPixel(data, W, 0, 2)).toEqual([0, 0, 255, 255]);
        expect(getPixel(data, W, 0, 0)).toEqual([255, 0, 0, 255]);

        const single = createSolidCanvas(1, 1);
        expect(floodFill({ data: single, width: 1, height: 1, startX: 0, startY: 0, fillColor: [1, 2, 3, 255] })).toBe(true);
        expect(getPixel(single, 1, 0, 0)).toEqual([1, 2, 3, 255]);
    });

    it('handles out of bounds coordinates gracefully', () => {
        const W = 10;
        const H = 10;
        const data = createSolidCanvas(W, H);

        expect(floodFill({ data, width: W, height: H, startX: -1, startY: 5, fillColor: [255, 0, 0, 255] })).toBe(false);
        expect(floodFill({ data, width: W, height: H, startX: 10, startY: 5, fillColor: [255, 0, 0, 255] })).toBe(false);
        expect(floodFill({ data, width: W, height: H, startX: 5, startY: -1, fillColor: [255, 0, 0, 255] })).toBe(false);
        expect(floodFill({ data, width: W, height: H, startX: 5, startY: 10, fillColor: [255, 0, 0, 255] })).toBe(false);
    });

    it('fills a large 100x100 region without stack overflow', () => {
        const W = 100;
        const H = 100;
        const data = createSolidCanvas(W, H);
        const result = floodFill({
            data,
            width: W,
            height: H,
            startX: 50,
            startY: 50,
            fillColor: [12, 34, 56, 255],
        });

        expect(result).toBe(true);
        for (let i = 0; i < data.length; i += 4) {
            expect(data[i]).toBe(12);
            expect(data[i + 1]).toBe(34);
            expect(data[i + 2]).toBe(56);
            expect(data[i + 3]).toBe(255);
        }
    });
});
