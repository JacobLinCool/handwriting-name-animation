import { getBrushById } from '$lib/signature/brushes';
import { buildPointDynamics } from '$lib/signature/dynamics';
import type { RawPoint } from '$lib/signature/types';
import { describe, expect, it } from 'vitest';

describe('dynamics model', () => {
	it('produces stronger bleed and blur on slower motion', () => {
		const brush = getBrushById('brushpen');
		const slowPoints: RawPoint[] = [
			{ x: 0, y: 0, t: 0, pressure: 0.45 },
			{ x: 8, y: 1, t: 120, pressure: 0.45 },
			{ x: 16, y: 2, t: 240, pressure: 0.45 }
		];
		const fastPoints: RawPoint[] = [
			{ x: 0, y: 0, t: 0, pressure: 0.45 },
			{ x: 120, y: 6, t: 20, pressure: 0.45 },
			{ x: 240, y: 12, t: 40, pressure: 0.45 }
		];

		const slow = buildPointDynamics(slowPoints, brush, 0.55);
		const fast = buildPointDynamics(fastPoints, brush, 0.55);

		expect(slow[1].bleedWidth).toBeGreaterThan(fast[1].bleedWidth);
		expect(slow[1].blurPx).toBeGreaterThan(fast[1].blurPx);
	});

	it('keeps effective pressure bounded and follows slow-to-fast trend', () => {
		const brush = getBrushById('fountain');
		const points: RawPoint[] = [
			{ x: 0, y: 0, t: 0, pressure: 0.5 },
			{ x: 6, y: 0, t: 120, pressure: 0.5 },
			{ x: 160, y: 0, t: 140, pressure: 0.5 }
		];

		const dynamics = buildPointDynamics(points, brush, 0.55);

		for (const item of dynamics) {
			expect(item.effectivePressure).toBeGreaterThanOrEqual(0.15);
			expect(item.effectivePressure).toBeLessThanOrEqual(1);
		}

		expect(dynamics[1].effectivePressure).toBeGreaterThan(dynamics[2].effectivePressure);
	});
});
