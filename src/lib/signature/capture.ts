import type { RawPoint } from './types';

const MIN_PRESSURE = 0.15;
const MAX_PRESSURE = 1;
const DEFAULT_PRESSURE = 0.5;

export function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value));
}

export function estimatePressureFromSpeed(speedPxPerMs: number): number {
	const normalized = 1 - speedPxPerMs / 1.2;
	return clamp(0.15 + normalized * 0.85, MIN_PRESSURE, MAX_PRESSURE);
}

export function resolvePressure(
	nativePressure: number,
	previousPoint: RawPoint | null,
	x: number,
	y: number,
	t: number
): number {
	if (nativePressure > 0) {
		return clamp(nativePressure, MIN_PRESSURE, MAX_PRESSURE);
	}

	if (!previousPoint) {
		return DEFAULT_PRESSURE;
	}

	const distance = Math.hypot(x - previousPoint.x, y - previousPoint.y);
	const deltaTime = Math.max(1, t - previousPoint.t);
	const speedPxPerMs = distance / deltaTime;
	return estimatePressureFromSpeed(speedPxPerMs);
}

export function extractRawPointsFromEvent(
	event: PointerEvent,
	rect: DOMRect,
	previousPoint: RawPoint | null,
	scaleX = 1,
	scaleY = 1
): RawPoint[] {
	const samples =
		typeof event.getCoalescedEvents === 'function' && event.getCoalescedEvents().length > 0
			? event.getCoalescedEvents()
			: [event];

	const points: RawPoint[] = [];
	let previous = previousPoint;

	for (const sample of samples) {
		const timestamp = sample.timeStamp || Date.now();
		const x = (sample.clientX - rect.left) * scaleX;
		const y = (sample.clientY - rect.top) * scaleY;
		const pressure = resolvePressure(sample.pressure ?? 0, previous, x, y, timestamp);
		const point: RawPoint = { x, y, t: timestamp, pressure };
		points.push(point);
		previous = point;
	}

	return points;
}
