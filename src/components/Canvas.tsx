import { useRef, useEffect, useImperativeHandle, useCallback } from 'react';
import type { PointerEvent, Ref } from 'react';
import { floodFill, hexToRgba, hslToRgb } from '../utils/floodFill';
import type { BrushSize, CanvasHandle, FillColor, StampType, Tool } from '../types';

interface Point {
    x: number;
    y: number;
}

interface CanvasProps {
    color: string;
    tool: Tool;
    stamp?: StampType;
    emoji?: string;
    brushSize: BrushSize;
    activeTemplate: string | null;
    ref?: Ref<CanvasHandle>;
}

const Canvas = ({
    color,
    tool,
    stamp = 'star',
    emoji = '😀',
    brushSize,
    activeTemplate,
    ref,
}: CanvasProps) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const isDrawingRef = useRef(false);
    const contextRef = useRef<CanvasRenderingContext2D | null>(null);
    const hueRef = useRef(0);
    const lastStampPosRef = useRef<Point | null>(null);
    const lastStampTimeRef = useRef(0);
    const templateImgRef = useRef<HTMLImageElement | null>(null);
    const templateDataRef = useRef<Uint8ClampedArray | null>(null);

    const updateTemplateData = useCallback((img: HTMLImageElement | null = templateImgRef.current) => {
        const canvas = canvasRef.current;
        if (!canvas || !img) {
            templateDataRef.current = null;
            return;
        }
        const W = canvas.width;
        const H = canvas.height;
        const offCanvas = document.createElement('canvas');
        offCanvas.width = W;
        offCanvas.height = H;
        const offCtx = offCanvas.getContext('2d', { willReadFrequently: true });
        if (!offCtx) return;

        const CW = canvas.parentElement ? canvas.parentElement.clientWidth : W;
        const CH = canvas.parentElement ? canvas.parentElement.clientHeight : H;
        const size = Math.min(CW, CH);
        const offsetX = (CW - size) / 2;
        const offsetY = (CH - size) / 2;

        offCtx.drawImage(img, offsetX, offsetY, size, size);
        try {
            templateDataRef.current = offCtx.getImageData(0, 0, W, H).data;
        } catch {
            templateDataRef.current = null;
        }
    }, []);

    // Load template image and generate boundary buffer
    useEffect(() => {
        if (!activeTemplate) {
            templateImgRef.current = null;
            templateDataRef.current = null;
            return;
        }
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
            templateImgRef.current = img;
            updateTemplateData(img);
        };
        img.src = activeTemplate;
    }, [activeTemplate, updateTemplateData]);

    // Initialize Canvas
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        // Set drawing buffer size to match client size for high DPI or full screen
        const updateSize = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            // set white background initially
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            if (!ctx) return;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.fillStyle = 'white';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            contextRef.current = ctx;
        };

        updateSize();

        // Ideally handle resize, but for simple app we might just keep it fixed or reset
        // window.addEventListener('resize', updateSize);
        // return () => window.removeEventListener('resize', updateSize);
    }, []);

    // Update Context when props change
    useEffect(() => {
        if (contextRef.current) {
            contextRef.current.strokeStyle = tool === 'eraser' ? '#ffffff' : color;
            contextRef.current.lineWidth = tool === 'eraser' ? brushSize * 2 : brushSize;
        }
    }, [color, tool, brushSize]);

    useImperativeHandle(ref, () => ({
        clearCanvas: () => {
            const canvas = canvasRef.current;
            if (!canvas) return;
            const context = canvas.getContext('2d');
            if (!context) return;
            context.fillStyle = 'white';
            context.fillRect(0, 0, canvas.width, canvas.height);
        },
        download: () => {
            const canvas = canvasRef.current;
            if (!canvas) return;
            const link = document.createElement('a');
            link.download = 'my-painting.png';
            link.href = canvas.toDataURL();
            link.click();
        },
    }));

    const getCoordinates = (event: PointerEvent<HTMLCanvasElement>): Point => {
        const canvas = canvasRef.current;
        if (!canvas) return { x: 0, y: 0 };
        const rect = canvas.getBoundingClientRect();
        return {
            x: event.clientX - rect.left,
            y: event.clientY - rect.top,
        };
    };

    const drawStar = (ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, fillStyle: string) => {
        const spikes = 5;
        const innerRadius = radius * 0.48;
        let rot = -Math.PI / 2;
        const step = Math.PI / spikes;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx, cy - radius);
        for (let i = 0; i < spikes; i++) {
            let x = cx + Math.cos(rot) * radius;
            let y = cy + Math.sin(rot) * radius;
            ctx.lineTo(x, y);
            rot += step;

            x = cx + Math.cos(rot) * innerRadius;
            y = cy + Math.sin(rot) * innerRadius;
            ctx.lineTo(x, y);
            rot += step;
        }
        ctx.lineTo(cx, cy - radius);
        ctx.closePath();
        ctx.fillStyle = fillStyle;
        ctx.fill();
        ctx.restore();
    };

    const drawHeart = (ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, fillStyle: string) => {
        ctx.save();
        ctx.beginPath();
        ctx.translate(cx, cy);
        const s = size / 20;
        ctx.scale(s, s);
        ctx.moveTo(0, -6);
        ctx.bezierCurveTo(0, -18, -20, -18, -20, -4);
        ctx.bezierCurveTo(-20, 8, -10, 15, 0, 22);
        ctx.bezierCurveTo(10, 15, 20, 8, 20, -4);
        ctx.bezierCurveTo(20, -18, 0, -18, 0, -6);
        ctx.closePath();
        ctx.fillStyle = fillStyle;
        ctx.fill();
        ctx.restore();
    };

    const drawFlower = (ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, fillStyle: string) => {
        ctx.save();
        const numPetals = 5;
        const petalRadius = size * 0.45;
        const centerOffset = size * 0.45;

        // Draw petals
        ctx.fillStyle = fillStyle;
        for (let i = 0; i < numPetals; i++) {
            const angle = (i * 2 * Math.PI) / numPetals - Math.PI / 2;
            const px = cx + Math.cos(angle) * centerOffset;
            const py = cy + Math.sin(angle) * centerOffset;
            ctx.beginPath();
            ctx.arc(px, py, petalRadius, 0, Math.PI * 2);
            ctx.fill();
        }

        // Draw center core
        ctx.beginPath();
        ctx.arc(cx, cy, size * 0.35, 0, Math.PI * 2);
        ctx.fillStyle = fillStyle === '#FFFF00' || fillStyle === '#FFD700' ? '#FF8C00' : '#FFD700';
        ctx.fill();
        ctx.restore();
    };

    const drawCircle = (ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, fillStyle: string) => {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, radius * 0.85, 0, Math.PI * 2);
        ctx.fillStyle = fillStyle;
        ctx.fill();
        ctx.restore();
    };

    const drawSparkleStar = (ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, fillStyle: string) => {
        ctx.save();
        ctx.beginPath();
        ctx.fillStyle = fillStyle;
        ctx.moveTo(cx, cy - radius);
        ctx.quadraticCurveTo(cx, cy, cx + radius, cy);
        ctx.quadraticCurveTo(cx, cy, cx, cy + radius);
        ctx.quadraticCurveTo(cx, cy, cx - radius, cy);
        ctx.quadraticCurveTo(cx, cy, cx, cy - radius);
        ctx.fill();
        ctx.restore();
    };

    const drawSparkles = (ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, fillStyle: string) => {
        drawSparkleStar(ctx, cx - size * 0.05, cy, size * 0.65, fillStyle);
        drawSparkleStar(ctx, cx + size * 0.45, cy - size * 0.4, size * 0.32, fillStyle);
        drawSparkleStar(ctx, cx - size * 0.4, cy + size * 0.4, size * 0.22, fillStyle);
    };

    const drawEmoji = (x: number, y: number) => {
        const ctx = contextRef.current;
        if (!ctx) return;
        const emojiSize = brushSize === 5 ? 24 : brushSize === 15 ? 48 : 80;
        ctx.save();
        ctx.font = `${emojiSize}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(emoji, x, y);
        ctx.restore();
    };

    const stampShape = (x: number, y: number) => {
        const ctx = contextRef.current;
        if (!ctx) return;
        let currentFillColor = color;
        if (color === 'RAINBOW') {
            hueRef.current = (hueRef.current + 30) % 360;
            currentFillColor = `hsl(${hueRef.current}, 100%, 50%)`;
        }
        const stampSize = brushSize === 5 ? 24 : brushSize === 15 ? 48 : 80;
        if (stamp === 'heart') {
            drawHeart(ctx, x, y, stampSize, currentFillColor);
        } else if (stamp === 'flower') {
            drawFlower(ctx, x, y, stampSize, currentFillColor);
        } else if (stamp === 'circle') {
            drawCircle(ctx, x, y, stampSize, currentFillColor);
        } else if (stamp === 'sparkles') {
            drawSparkles(ctx, x, y, stampSize, currentFillColor);
        } else if (stamp === 'emoji') {
            drawEmoji(x, y);
        } else {
            drawStar(ctx, x, y, stampSize, currentFillColor);
        }
    };

    const handleFill = (x: number, y: number) => {
        const canvas = canvasRef.current;
        const ctx = contextRef.current || canvas?.getContext('2d');
        if (!canvas || !ctx) return;

        // If template image is loaded but data hasn't been generated yet, generate it
        if (activeTemplate && !templateDataRef.current && templateImgRef.current?.complete) {
            updateTemplateData();
        }

        let fillColor: FillColor;
        if (color === 'RAINBOW') {
            hueRef.current = (hueRef.current + 35) % 360;
            fillColor = hslToRgb(hueRef.current, 1, 0.5);
        } else {
            fillColor = hexToRgba(color);
        }

        const W = canvas.width;
        const H = canvas.height;
        const imgData = ctx.getImageData(0, 0, W, H);

        const filled = floodFill({
            data: imgData.data,
            width: W,
            height: H,
            startX: Math.floor(x),
            startY: Math.floor(y),
            fillColor,
            templateData: templateDataRef.current,
            tolerance: 70,
        });

        if (filled) {
            ctx.putImageData(imgData, 0, 0);
        }
    };

    const drawSpray = (x: number, y: number) => {
        const context = contextRef.current;
        if (!context) return;
        const density = 50; // Increased density for more intensity

        if (color === 'RAINBOW') {
            hueRef.current = (hueRef.current + 1) % 360;
            context.fillStyle = `hsl(${hueRef.current}, 100%, 50%)`;
        } else {
            context.fillStyle = color;
        }

        for (let i = 0; i < density; i++) {
            const angle = Math.random() * Math.PI * 2;
            const radius = Math.random() * brushSize;
            const offsetX = Math.cos(angle) * radius;
            const offsetY = Math.sin(angle) * radius;

            context.fillRect(x + offsetX, y + offsetY, 1, 1);
        }
    };

    const startDrawing = (event: PointerEvent<HTMLCanvasElement>) => {
        event.preventDefault();
        const { x, y } = getCoordinates(event);

        if (tool === 'fill') {
            handleFill(x, y);
            return;
        }

        if (tool === 'stamp') {
            stampShape(x, y);
            lastStampPosRef.current = { x, y };
            lastStampTimeRef.current = event.timeStamp;
            isDrawingRef.current = true;
            return;
        }

        const ctx = contextRef.current;
        if (!ctx) return;

        if (color === 'RAINBOW') {
            hueRef.current = (hueRef.current + 2) % 360;
            ctx.strokeStyle = `hsl(${hueRef.current}, 100%, 50%)`;
        } else if (tool !== 'eraser') {
            ctx.strokeStyle = color;
        }

        ctx.beginPath();
        ctx.moveTo(x, y);
        isDrawingRef.current = true;

        if (tool === 'spray') {
            drawSpray(x, y);
        }
    };

    const finishDrawing = () => {
        if (contextRef.current && tool !== 'stamp' && tool !== 'fill') contextRef.current.closePath();
        isDrawingRef.current = false;
        lastStampPosRef.current = null;
    };

    const draw = (event: PointerEvent<HTMLCanvasElement>) => {
        if (!isDrawingRef.current) {
            return;
        }
        event.preventDefault();
        const { x, y } = getCoordinates(event);

        if (tool === 'stamp') {
            const itemSize = brushSize === 5 ? 24 : brushSize === 15 ? 48 : 80;
            const minDistance = itemSize * 1.35;
            const minDelay = 120; // ms between consecutive placements

            const lastPos = lastStampPosRef.current;
            const lastTime = lastStampTimeRef.current;
            const now = event.timeStamp;

            if (lastPos) {
                const dist = Math.hypot(x - lastPos.x, y - lastPos.y);
                if (dist >= minDistance && now - lastTime >= minDelay) {
                    stampShape(x, y);
                    lastStampPosRef.current = { x, y };
                    lastStampTimeRef.current = now;
                }
            } else {
                stampShape(x, y);
                lastStampPosRef.current = { x, y };
                lastStampTimeRef.current = now;
            }
            return;
        }

        if (tool === 'spray') {
            drawSpray(x, y);
        } else {
            const ctx = contextRef.current;
            if (!ctx) return;
            if (color === 'RAINBOW') {
                hueRef.current = (hueRef.current + 2) % 360;
                ctx.strokeStyle = `hsl(${hueRef.current}, 100%, 50%)`;
            }
            ctx.lineTo(x, y);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(x, y);
        }
    };

    return (
        <canvas
            onPointerDown={startDrawing}
            onPointerUp={finishDrawing}
            onPointerMove={draw}
            onPointerLeave={finishDrawing}
            onPointerCancel={finishDrawing}
            ref={canvasRef}
            style={{
                touchAction: 'none',
                WebkitTapHighlightColor: 'transparent',
                WebkitTouchCallout: 'none',
                userSelect: 'none',
                WebkitUserSelect: 'none',
                display: 'block',
                cursor: tool === 'eraser' ? 'cell' : tool === 'stamp' ? 'pointer' : 'crosshair',
            }}
        />
    );
};

export default Canvas;
