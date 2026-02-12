import { clamp } from './capture';
import type { RawPoint } from './types';

function lerp(a: number, b: number, t: number): number {
	return a + (b - a) * t;
}

function cardinalInterpolate(
	p0: number,
	p1: number,
	p2: number,
	p3: number,
	t: number,
	tension: number
): number {
	const t2 = t * t;
	const t3 = t2 * t;
	const m1 = ((1 - tension) * (p2 - p0)) / 2;
	const m2 = ((1 - tension) * (p3 - p1)) / 2;
	const a = 2 * t3 - 3 * t2 + 1;
	const b = t3 - 2 * t2 + t;
	const c = -2 * t3 + 3 * t2;
	const d = t3 - t2;
	return a * p1 + b * m1 + c * p2 + d * m2;
}

function distance(a: RawPoint, b: RawPoint): number {
	return Math.hypot(b.x - a.x, b.y - a.y);
}

export function polylineLength(points: RawPoint[]): number {
	let length = 0;
	for (let i = 1; i < points.length; i += 1) {
		length += distance(points[i - 1], points[i]);
	}
	return length;
}

export function smoothPoints(points: RawPoint[], smoothing: number, segments = 6): RawPoint[] {
	if (points.length < 3) {
		return points.map((point) => ({ ...point }));
	}

	const normalizedSmoothing = clamp(smoothing, 0, 1);
	const tension = 1 - normalizedSmoothing * 0.92;
	const output: RawPoint[] = [{ ...points[0] }];

	for (let i = 0; i < points.length - 1; i += 1) {
		const p0 = points[Math.max(0, i - 1)];
		const p1 = points[i];
		const p2 = points[i + 1];
		const p3 = points[Math.min(points.length - 1, i + 2)];

		for (let step = 1; step <= segments; step += 1) {
			const t = step / segments;
			const x = cardinalInterpolate(p0.x, p1.x, p2.x, p3.x, t, tension);
			const y = cardinalInterpolate(p0.y, p1.y, p2.y, p3.y, t, tension);
			const pressure = clamp(lerp(p1.pressure, p2.pressure, t), 0.15, 1);
			const time = lerp(p1.t, p2.t, t);
			output.push({ x, y, pressure, t: time });
		}
	}

	output[0] = { ...points[0] };
	output[output.length - 1] = { ...points[points.length - 1] };
	return output;
}

function interpolatePoint(a: RawPoint, b: RawPoint, ratio: number): RawPoint {
	return {
		x: lerp(a.x, b.x, ratio),
		y: lerp(a.y, b.y, ratio),
		t: lerp(a.t, b.t, ratio),
		pressure: clamp(lerp(a.pressure, b.pressure, ratio), 0.15, 1)
	};
}

export function resamplePoints(points: RawPoint[], spacing = 2): RawPoint[] {
	if (points.length <= 2 || spacing <= 0) {
		return points.map((point) => ({ ...point }));
	}

	const totalLength = polylineLength(points);
	if (totalLength <= spacing) {
		return points.map((point) => ({ ...point }));
	}

	const result: RawPoint[] = [{ ...points[0] }];
	let targetDistance = spacing;
	let traversed = 0;
	let segmentIndex = 1;

	while (targetDistance < totalLength && segmentIndex < points.length) {
		const start = points[segmentIndex - 1];
		const end = points[segmentIndex];
		const segmentLength = distance(start, end);

		if (segmentLength === 0) {
			segmentIndex += 1;
			continue;
		}

		if (traversed + segmentLength >= targetDistance) {
			const ratio = (targetDistance - traversed) / segmentLength;
			result.push(interpolatePoint(start, end, ratio));
			targetDistance += spacing;
			continue;
		}

		traversed += segmentLength;
		segmentIndex += 1;
	}

	const lastPoint = points[points.length - 1];
	const tail = result[result.length - 1];
	if (tail.x !== lastPoint.x || tail.y !== lastPoint.y || tail.t !== lastPoint.t) {
		result.push({ ...lastPoint });
	}

	return result;
}

export function smoothAndResamplePoints(
	points: RawPoint[],
	smoothing: number,
	resampleDistance = 2
): RawPoint[] {
	const smoothed = smoothPoints(points, smoothing);
	return resamplePoints(smoothed, resampleDistance);
}
