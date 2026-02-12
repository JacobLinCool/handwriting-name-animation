import {
	estimatePressureFromSpeed,
	extractRawPointsFromEvent,
	resolvePressure
} from '$lib/signature/capture';
import type { RawPoint } from '$lib/signature/types';
import { describe, expect, it } from 'vitest';

describe('pressure capture', () => {
	it('uses native pressure when available and clamps range', () => {
		expect(resolvePressure(1.8, null, 0, 0, 0)).toBe(1);
		expect(resolvePressure(0.08, null, 0, 0, 0)).toBe(0.15);
	});

	it('falls back to speed-derived pressure when native pressure is absent', () => {
		const previous: RawPoint = { x: 0, y: 0, t: 0, pressure: 0.6 };
		const slow = resolvePressure(0, previous, 4, 0, 120);
		const fast = resolvePressure(0, previous, 60, 0, 20);

		expect(slow).toBeGreaterThan(fast);
		expect(slow).toBeGreaterThanOrEqual(0.15);
		expect(fast).toBeLessThanOrEqual(1);
		expect(estimatePressureFromSpeed(3)).toBe(0.15);
	});

	it('collects coalesced events into normalized canvas points', () => {
		const event = {
			clientX: 50,
			clientY: 50,
			timeStamp: 32,
			pressure: 0,
			getCoalescedEvents: () => [
				{ clientX: 10, clientY: 20, timeStamp: 10, pressure: 0.2 },
				{ clientX: 20, clientY: 25, timeStamp: 20, pressure: 0 }
			]
		} as unknown as PointerEvent;

		const rect = new DOMRect(0, 0, 100, 50);
		const points = extractRawPointsFromEvent(event, rect, null, 2, 4);

		expect(points).toHaveLength(2);
		expect(points[0]).toMatchObject({ x: 20, y: 80, pressure: 0.2 });
		expect(points[1].x).toBe(40);
		expect(points[1].y).toBe(100);
	});
});
