import { polylineLength, smoothAndResamplePoints } from '$lib/signature/smoothing';
import type { RawPoint } from '$lib/signature/types';
import { describe, expect, it } from 'vitest';

function avgDistanceToBaseline(points: RawPoint[], baselineY: number): number {
	return points.reduce((sum, point) => sum + Math.abs(point.y - baselineY), 0) / points.length;
}

describe('smoothing', () => {
	it('preserves first/last points and reduces jitter', () => {
		const baseline = 50;
		const rawPoints: RawPoint[] = Array.from({ length: 24 }, (_, index) => ({
			x: index * 8,
			y: baseline + (index % 2 === 0 ? 5 : -5),
			t: index * 16,
			pressure: 0.65
		}));

		const processed = smoothAndResamplePoints(rawPoints, 0.85, 2);
		expect(processed[0]).toMatchObject(rawPoints[0]);
		expect(processed.at(-1)).toMatchObject(rawPoints.at(-1) as RawPoint);
		expect(avgDistanceToBaseline(processed, baseline)).toBeLessThan(
			avgDistanceToBaseline(rawPoints, baseline)
		);
	});

	it('keeps polyline length in a reasonable range', () => {
		const rawPoints: RawPoint[] = [
			{ x: 0, y: 0, t: 0, pressure: 0.6 },
			{ x: 30, y: 14, t: 16, pressure: 0.7 },
			{ x: 60, y: 18, t: 32, pressure: 0.7 },
			{ x: 90, y: 16, t: 48, pressure: 0.68 }
		];

		const processed = smoothAndResamplePoints(rawPoints, 0.65, 2);
		const rawLength = polylineLength(rawPoints);
		const processedLength = polylineLength(processed);
		expect(processed.length).toBeGreaterThan(rawPoints.length);
		expect(processedLength).toBeGreaterThan(rawLength * 0.8);
		expect(processedLength).toBeLessThan(rawLength * 1.25);
	});
});
