import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

const context2dStub = {
	clearRect: vi.fn(),
	beginPath: vi.fn(),
	moveTo: vi.fn(),
	lineTo: vi.fn(),
	stroke: vi.fn(),
	arc: vi.fn(),
	fill: vi.fn(),
	save: vi.fn(),
	restore: vi.fn(),
	set strokeStyle(_value: string) {},
	set fillStyle(_value: string) {},
	set lineCap(_value: CanvasLineCap) {},
	set lineJoin(_value: CanvasLineJoin) {},
	set globalAlpha(_value: number) {},
	set lineWidth(_value: number) {},
	set filter(_value: string) {}
};

Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
	value: () => context2dStub
});
