import { clamp } from './capture';
import type { BrushDefinition, RawPoint } from './types';

const SPEED_BLEND = 0.35;
const SPEED_NORM_MIN = 0.03;
const SPEED_NORM_MAX = 1.1;
const MIN_PRESSURE = 0.15;
const MAX_PRESSURE = 1;

function lerp(a: number, b: number, t: number): number {
	return a + (b - a) * t;
}

function distance(a: RawPoint, b: RawPoint): number {
	return Math.hypot(b.x - a.x, b.y - a.y);
}

function stableNoise(point: RawPoint, index: number): number {
	return Math.sin(point.x * 0.073 + point.y * 0.051 + index * 0.37);
}

export interface PointDynamics {
	point: RawPoint;
	speedPxPerMs: number;
	speedSmoothed: number;
	speedNorm: number;
	inkFlow: number;
	effectivePressure: number;
	coreWidth: number;
	bleedWidth: number;
	blurPx: number;
}

export interface SegmentDynamics {
	start: RawPoint;
	end: RawPoint;
	coreWidth: number;
	bleedWidth: number;
	blurPx: number;
	inkFlow: number;
	opacity: number;
}

export function buildPointDynamics(
	points: RawPoint[],
	brush: BrushDefinition,
	bleedIntensity: number
): PointDynamics[] {
	if (points.length === 0) {
		return [];
	}

	const normalizedBleed = clamp(bleedIntensity, 0, 1);
	const output: PointDynamics[] = [];
	let previousSmoothedSpeed = 0;

	for (let index = 0; index < points.length; index += 1) {
		const point = points[index];
		const previous = index > 0 ? points[index - 1] : null;
		const speedPxPerMs = previous
			? distance(previous, point) / Math.max(1, point.t - previous.t)
			: 0;
		const speedSmoothed =
			index === 0 ? speedPxPerMs : lerp(previousSmoothedSpeed, speedPxPerMs, SPEED_BLEND);
		const speedNorm = clamp(
			(speedSmoothed - SPEED_NORM_MIN) / (SPEED_NORM_MAX - SPEED_NORM_MIN),
			0,
			1
		);
		const inkFlow = Math.pow(1 - speedNorm, 1.25);
		const effectivePressure = clamp(
			point.pressure * (1 - brush.realism.pressureSpeedBlend) +
				inkFlow * brush.realism.pressureSpeedBlend,
			MIN_PRESSURE,
			MAX_PRESSURE
		);

		const coreWidth = lerp(brush.minWidth, brush.maxWidth, effectivePressure);
		const textureNoise = stableNoise(point, index);
		const textureFactor = 1 + textureNoise * brush.realism.textureGain * normalizedBleed * 0.08;
		const roughnessFactor = 1 + textureNoise * brush.realism.edgeRoughness * normalizedBleed * 0.05;
		const bleedWidth =
			coreWidth *
			(1 + normalizedBleed * brush.realism.bleedGain * inkFlow) *
			Math.max(0.82, textureFactor * roughnessFactor);
		const blurPx =
			(brush.realism.blurBase + normalizedBleed * brush.realism.blurGain * inkFlow) *
			(1 + textureNoise * brush.realism.textureGain * normalizedBleed * 0.03);

		output.push({
			point,
			speedPxPerMs,
			speedSmoothed,
			speedNorm,
			inkFlow,
			effectivePressure,
			coreWidth,
			bleedWidth: Math.max(coreWidth, bleedWidth),
			blurPx: Math.max(0, blurPx)
		});

		previousSmoothedSpeed = speedSmoothed;
	}

	return output;
}

export function buildSegmentDynamics(points: PointDynamics[]): SegmentDynamics[] {
	if (points.length < 2) {
		return [];
	}

	const segments: SegmentDynamics[] = [];
	for (let index = 1; index < points.length; index += 1) {
		const start = points[index - 1];
		const end = points[index];
		segments.push({
			start: start.point,
			end: end.point,
			coreWidth: (start.coreWidth + end.coreWidth) / 2,
			bleedWidth: (start.bleedWidth + end.bleedWidth) / 2,
			blurPx: (start.blurPx + end.blurPx) / 2,
			inkFlow: (start.inkFlow + end.inkFlow) / 2,
			opacity: clamp(((start.inkFlow + end.inkFlow) / 2) * 0.6 + 0.2, 0.1, 1)
		});
	}
	return segments;
}

export function limitSegments<T>(segments: T[], maxSegments: number): T[] {
	if (segments.length <= maxSegments || maxSegments <= 0) {
		return segments;
	}

	const stride = Math.ceil(segments.length / maxSegments);
	const selected: T[] = [];
	for (let index = 0; index < segments.length; index += stride) {
		selected.push(segments[index]);
	}

	if (selected[selected.length - 1] !== segments[segments.length - 1]) {
		selected.push(segments[segments.length - 1]);
	}

	return selected.slice(0, maxSegments);
}
