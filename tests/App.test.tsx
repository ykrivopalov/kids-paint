import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import App from '../src/App';
import { asRenderingContext2D, createMockCanvasContext, type MockCanvasContext } from './helpers/mockCanvas';

describe('App', () => {
    let mockCtx: MockCanvasContext;

    beforeEach(() => {
        mockCtx = createMockCanvasContext(40, 40, 0);
        vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(asRenderingContext2D(mockCtx));
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.useRealTimers();
    });

    it('renders toolbar sections, default tool, default size, templates, and canvas', () => {
        const { container } = render(<App />);

        expect(screen.getByText('Цвета')).toBeTruthy();
        expect(screen.getByText('Инструменты')).toBeTruthy();
        expect(screen.getByText('Штампы')).toBeTruthy();
        expect(screen.getByText('Размер')).toBeTruthy();
        expect(screen.getByText('Действия')).toBeTruthy();
        expect(screen.getByText('Раскраски')).toBeTruthy();

        expect(screen.getByTitle('Кисть').className).toContain('selected');
        expect(screen.getByTitle('#FF0000').className).toContain('selected');
        expect(screen.getByText<HTMLButtonElement>('●').disabled).toBe(true);
        expect(screen.getByText<HTMLButtonElement>('•').disabled).toBe(false);
        expect(screen.getByText<HTMLButtonElement>('⬤').disabled).toBe(false);
        expect(container.querySelector('canvas')).toBeTruthy();
    });

    it('updates selected color and only leaves eraser when a color is clicked', () => {
        const { container } = render(<App />);

        const blueSwatch = screen.getByTitle('#0000FF');
        const eraserBtn = screen.getByTitle('Ластик');
        const brushBtn = screen.getByTitle('Кисть');
        const fillBtn = screen.getByTitle('Заливка');
        const sprayBtn = screen.getByTitle('Распылитель');
        const starBtn = container.querySelector<HTMLButtonElement>('.toolbar button[title="Звезда"]');
        expect(starBtn).not.toBeNull();
        if (!starBtn) return;

        fireEvent.click(eraserBtn);
        expect(eraserBtn.className).toContain('selected');
        expect(screen.getByTitle('#FF0000').className).not.toContain('selected');

        fireEvent.click(blueSwatch);
        expect(brushBtn.className).toContain('selected');
        expect(blueSwatch.className).toContain('selected');

        for (const toolBtn of [fillBtn, sprayBtn, starBtn]) {
            fireEvent.click(toolBtn);
            expect(toolBtn.className).toContain('selected');
            fireEvent.click(screen.getByTitle('#00FF00'));
            expect(toolBtn.className).toContain('selected');
            expect(screen.getByTitle('#00FF00').className).toContain('selected');
        }
    });

    it('shows EmojiPicker only for emoji stamp and updates active emoji', () => {
        const { container } = render(<App />);

        expect(container.querySelector('.emoji-picker')).toBeNull();

        fireEvent.click(screen.getByTitle('Эмодзи'));
        expect(container.querySelector('.emoji-picker')).toBeTruthy();

        fireEvent.click(screen.getByTitle('🦄'));
        expect(screen.getByTitle('Эмодзи').textContent).toBe('🦄');
        expect(screen.getByTitle('🦄').className).toContain('selected');

        const heartStampBtn = container.querySelector<HTMLButtonElement>('.toolbar button[title="Сердце"]');
        expect(heartStampBtn).not.toBeNull();
        if (!heartStampBtn) return;
        fireEvent.click(heartStampBtn);
        expect(container.querySelector('.emoji-picker')).toBeNull();

        fireEvent.click(screen.getByTitle('Эмодзи'));
        expect(container.querySelector('.emoji-picker')).toBeTruthy();

        fireEvent.click(screen.getByTitle('Кисть'));
        expect(container.querySelector('.emoji-picker')).toBeNull();
    });

    it('toggles coloring template overlay on selection and blank sheet', () => {
        const { container } = render(<App />);

        expect(screen.queryByAltText('template')).toBeNull();

        const starTemplateBtn = container.querySelector<HTMLButtonElement>('.template-btn[title="Звезда"]');
        expect(starTemplateBtn).not.toBeNull();
        if (!starTemplateBtn) return;
        fireEvent.click(starTemplateBtn);
        const overlay = screen.getByAltText('template');
        expect(overlay).toBeTruthy();
        expect(overlay.className).toBe('template-overlay');
        expect(starTemplateBtn.className).toContain('selected');

        fireEvent.click(screen.getByTitle('Пустой лист'));
        expect(screen.queryByAltText('template')).toBeNull();
        expect(screen.getByTitle('Пустой лист').className).toContain('selected');
    });

    it('toggles brush size buttons properly', () => {
        render(<App />);

        const smallBtn = screen.getByText<HTMLButtonElement>('•');
        const mediumBtn = screen.getByText<HTMLButtonElement>('●');
        const largeBtn = screen.getByText<HTMLButtonElement>('⬤');

        fireEvent.click(smallBtn);
        expect(smallBtn.disabled).toBe(true);
        expect(mediumBtn.disabled).toBe(false);
        expect(largeBtn.disabled).toBe(false);

        fireEvent.click(largeBtn);
        expect(largeBtn.disabled).toBe(true);
        expect(smallBtn.disabled).toBe(false);
        expect(mediumBtn.disabled).toBe(false);

        fireEvent.click(mediumBtn);
        expect(mediumBtn.disabled).toBe(true);
    });

    it('handles clear confirmation modal cancel and confirm flows', () => {
        render(<App />);

        mockCtx.fillRect.mockClear();

        fireEvent.click(screen.getByTitle('Очистить'));
        expect(screen.getByText('Очистить рисунок?')).toBeTruthy();

        fireEvent.click(screen.getByText('Нет 🙅'));
        expect(screen.queryByText('Очистить рисунок?')).toBeNull();
        expect(mockCtx.fillRect).not.toHaveBeenCalled();

        fireEvent.click(screen.getByTitle('Очистить'));
        expect(screen.getByText('Очистить рисунок?')).toBeTruthy();

        fireEvent.click(screen.getByText('Да! 👍'));
        expect(screen.queryByText('Очистить рисунок?')).toBeNull();
        expect(mockCtx.fillRect).toHaveBeenCalledTimes(1);
    });

    it('triggers camera flash overlay and hides it after 500ms', () => {
        vi.useFakeTimers();
        const { container } = render(<App />);

        expect(container.querySelector('.flash-overlay')).toBeNull();

        fireEvent.click(screen.getByTitle('Сохранить'));
        expect(container.querySelector('.flash-overlay')).toBeTruthy();

        act(() => {
            vi.advanceTimersByTime(499);
        });
        expect(container.querySelector('.flash-overlay')).toBeTruthy();

        act(() => {
            vi.advanceTimersByTime(1);
        });
        expect(container.querySelector('.flash-overlay')).toBeNull();
    });
});
