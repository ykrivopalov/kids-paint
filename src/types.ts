export type Tool = 'brush' | 'fill' | 'spray' | 'eraser' | 'stamp';

export type StampType = 'star' | 'heart' | 'flower' | 'circle' | 'sparkles' | 'emoji';

export type BrushSize = 5 | 15 | 30;

export type RgbaColor = [number, number, number, number];

export type FillColor = RgbaColor | [number, number, number];

export interface CanvasHandle {
  clearCanvas: () => void;
  download: () => void;
}
