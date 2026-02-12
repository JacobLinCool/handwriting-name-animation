import { getStroke } from 'perfect-freehand';
import {
	buildPointDynamics,
	buildSegmentDynamics,
	limitSegments,
	type PointDynamics
} from './dynamics';
import { polylineLength, smoothAndResamplePoints } from './smoothing';
import type {
	BrushDefinition,
	RawPoint,
	SignatureDocument,
	SvgAnimationResult,
	SvgGenerationOptions
} from './types';

const DEFAULT_SPEED = 260;
const DEFAULT_RESAMPLE = 2;
const BLEED_SEGMENT_LIMIT = 84;
const BLEED_FADE_DELAY_MS = 40;
const BLEED_FADE_DURATION_MS = 160;
const BLEED_MASK_EXTRA_DURATION_MS = 140;

function round(value: number, precision = 2): string {
	return value.toFixed(precision);
}

function pointsToPolylinePath(points: RawPoint[]): string {
	if (points.length === 0) {
		return '';
	}
	const [first, ...rest] = points;
	const commands = [`M ${round(first.x)} ${round(first.y)}`];
	for (const point of rest) {
		commands.push(`L ${round(point.x)} ${round(point.y)}`);
	}
	return commands.join(' ');
}

function polygonToPath(points: number[][]): string {
	if (points.length === 0) {
		return '';
	}
	const [first, ...rest] = points;
	const commands = [`M ${round(first[0])} ${round(first[1])}`];
	for (const [x, y] of rest) {
		commands.push(`L ${round(x)} ${round(y)}`);
	}
	commands.push('Z');
	return commands.join(' ');
}

function ensureRenderablePoints(points: RawPoint[]): RawPoint[] {
	if (points.length !== 1) {
		return points;
	}

	const point = points[0];
	return [point, { ...point, x: point.x + 0.01, t: point.t + 1 }];
}

function buildOutline(points: PointDynamics[], brush: BrushDefinition): string {
	const strokePoints = getStroke(
		points.map((sample) => [sample.point.x, sample.point.y, sample.effectivePressure]),
		{
			size: brush.freehand.size,
			thinning: brush.freehand.thinning,
			smoothing: brush.freehand.smoothing,
			streamline: brush.freehand.streamline,
			simulatePressure: false,
			start: {
				taper: brush.freehand.taperStart,
				cap: true
			},
			end: {
				taper: brush.freehand.taperEnd,
				cap: true
			}
		}
	);
	return polygonToPath(strokePoints);
}

function filterDefs(idPrefix: string, brush: BrushDefinition, bleedIntensity: number): string {
	const roughness = round(0.22 + brush.realism.edgeRoughness * bleedIntensity * 0.95, 3);
	const textureFrequency = round(0.015 + brush.realism.textureGain * bleedIntensity * 0.05, 4);
	const bleedBlur = round(
		brush.realism.blurBase + brush.realism.blurGain * bleedIntensity * 0.65,
		2
	);

	return `
	<filter id="${idPrefix}-inkBleedSoft" x="-30%" y="-30%" width="160%" height="160%">
		<feTurbulence type="fractalNoise" baseFrequency="${textureFrequency}" numOctaves="2" seed="17" result="noise" />
		<feDisplacementMap in="SourceGraphic" in2="noise" scale="${roughness}" result="rough" />
		<feGaussianBlur in="rough" stdDeviation="${bleedBlur}" />
	</filter>
	<filter id="${idPrefix}-pencilNoise" x="-20%" y="-20%" width="140%" height="140%">
		<feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="19" result="noise" />
		<feDisplacementMap in="SourceGraphic" in2="noise" scale="0.7" />
	</filter>
	<filter id="${idPrefix}-chalkDust" x="-20%" y="-20%" width="140%" height="140%">
		<feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="3" seed="23" result="chalkNoise" />
		<feColorMatrix in="chalkNoise" type="saturate" values="0" result="monoNoise" />
		<feBlend in="SourceGraphic" in2="monoNoise" mode="screen" />
	</filter>
	<filter id="${idPrefix}-neonGlow" x="-60%" y="-60%" width="220%" height="220%">
		<feGaussianBlur stdDeviation="2.8" result="blur" />
		<feMerge>
			<feMergeNode in="blur" />
			<feMergeNode in="SourceGraphic" />
		</feMerge>
	</filter>
	`;
}

function resolveCoreFilterRef(brush: BrushDefinition, idPrefix: string): string {
	if (!brush.svgFilterId) {
		return '';
	}

	const mapping = {
		pencilNoise: `${idPrefix}-pencilNoise`,
		chalkDust: `${idPrefix}-chalkDust`,
		neonGlow: `${idPrefix}-neonGlow`
	};

	const targetId = mapping[brush.svgFilterId];
	return targetId ? ` filter="url(#${targetId})"` : '';
}

function buildMask(
	maskId: string,
	path: string,
	pathLength: number,
	trackWidth: number,
	beginMs: number,
	durationMs: number
): string {
	return `
		<mask id="${maskId}" maskUnits="userSpaceOnUse">
			<rect width="100%" height="100%" fill="black" />
			<path
				d="${path}"
				fill="none"
				stroke="white"
				stroke-width="${round(trackWidth)}"
				stroke-linecap="round"
				stroke-linejoin="round"
				stroke-dasharray="${round(pathLength, 3)}"
				stroke-dashoffset="${round(pathLength, 3)}"
			>
				<animate
					attributeName="stroke-dashoffset"
					from="${round(pathLength, 3)}"
					to="0"
					dur="${round(durationMs, 0)}ms"
					begin="${round(beginMs, 0)}ms"
					fill="freeze"
				/>
			</path>
		</mask>
	`;
}

interface BleedBucket {
	width: number;
	opacity: number;
	commands: string[];
}

function buildBleedBuckets(
	segments: ReturnType<typeof buildSegmentDynamics>,
	brushOpacity: number,
	bleedIntensity: number
): Map<string, BleedBucket> {
	const buckets = new Map<string, BleedBucket>();
	for (const segment of segments) {
		const baseOpacity = brushOpacity * 0.28 * segment.opacity * bleedIntensity;
		if (baseOpacity < 0.035) {
			continue;
		}

		const width = Math.max(0.8, Math.round(segment.bleedWidth * 2) / 2);
		const opacity = Math.max(0.05, Math.min(1, Math.round(baseOpacity * 100) / 100));
		const key = `${width}|${opacity}`;
		let bucket = buckets.get(key);
		if (!bucket) {
			bucket = { width, opacity, commands: [] };
			buckets.set(key, bucket);
		}

		bucket.commands.push(
			`M ${round(segment.start.x)} ${round(segment.start.y)} L ${round(segment.end.x)} ${round(segment.end.y)}`
		);
	}
	return buckets;
}

export function generateSvgAnimation(
	document: SignatureDocument,
	options: SvgGenerationOptions
): SvgAnimationResult {
	const speedPxPerSec = options.speedPxPerSec ?? DEFAULT_SPEED;
	const resampleDistance = options.resampleDistance ?? DEFAULT_RESAMPLE;
	const idPrefix = options.idPrefix ?? 'sig';
	const brush = options.brush;
	const bleedIntensity = Math.max(0, Math.min(1, options.bleedIntensity));

	let elapsed = 0;
	let hasBleedLayer = false;
	const defs: string[] = [];
	const corePaths: string[] = [];
	const bleedPaths: string[] = [];

	document.strokes.forEach((stroke, index) => {
		if (stroke.points.length === 0) {
			return;
		}

		const processedPoints = ensureRenderablePoints(
			smoothAndResamplePoints(stroke.points, options.smoothing, resampleDistance)
		);
		const pointDynamics = buildPointDynamics(processedPoints, brush, bleedIntensity);
		const centerPath = pointsToPolylinePath(processedPoints);
		const outlinePath = buildOutline(pointDynamics, brush);

		if (!centerPath || !outlinePath) {
			return;
		}

		const pathLength = Math.max(polylineLength(processedPoints), 1);
		const durationMs = Math.max(160, (pathLength / speedPxPerSec) * 1000);
		const beginMs = elapsed;
		const coreMaskId = `${idPrefix}-mask-core-${index}`;
		const bleedMaskId = `${idPrefix}-mask-bleed-${index}`;
		const coreTrackWidth = Math.max(brush.maxWidth * 1.75, 4);
		const bleedTrackWidth = Math.max(coreTrackWidth * 1.2, 6);

		defs.push(buildMask(coreMaskId, centerPath, pathLength, coreTrackWidth, beginMs, durationMs));
		defs.push(
			buildMask(
				bleedMaskId,
				centerPath,
				pathLength,
				bleedTrackWidth,
				beginMs,
				durationMs + BLEED_MASK_EXTRA_DURATION_MS
			)
		);

		corePaths.push(`
			<path
				data-layer="core-stroke"
				d="${outlinePath}"
				fill="${brush.color}"
				fill-opacity="${round(brush.opacity ?? 0.95, 2)}"
				mask="url(#${coreMaskId})"
				${resolveCoreFilterRef(brush, idPrefix)}
			/>
		`);

		if (bleedIntensity > 0 && brush.realism.bleedGain > 0.03) {
			const limitedSegments = limitSegments(
				buildSegmentDynamics(pointDynamics),
				BLEED_SEGMENT_LIMIT
			);
			const buckets = buildBleedBuckets(limitedSegments, brush.opacity ?? 0.95, bleedIntensity);

			if (buckets.size > 0) {
				hasBleedLayer = true;
			}

			bleedPaths.push(`<!-- bleed-segment-count:${limitedSegments.length} -->`);
			for (const bucket of buckets.values()) {
				bleedPaths.push(`
					<path
						data-layer="bleed-path"
						d="${bucket.commands.join(' ')}"
						fill="none"
						stroke="${brush.color}"
						stroke-width="${round(bucket.width, 2)}"
						stroke-linecap="round"
						stroke-linejoin="round"
						stroke-opacity="0"
						mask="url(#${bleedMaskId})"
						filter="url(#${idPrefix}-inkBleedSoft)"
					>
						<animate
							attributeName="stroke-opacity"
							from="0"
							to="${round(bucket.opacity, 3)}"
							dur="${BLEED_FADE_DURATION_MS}ms"
							begin="${round(beginMs + BLEED_FADE_DELAY_MS, 0)}ms"
							fill="freeze"
						/>
					</path>
				`);
			}
		}

		elapsed += durationMs;
	});

	const totalDurationMs = elapsed + (hasBleedLayer ? BLEED_MASK_EXTRA_DURATION_MS : 0);
	const svgText = `
	<svg xmlns="http://www.w3.org/2000/svg" width="${document.width}" height="${document.height}" viewBox="0 0 ${document.width} ${document.height}" role="img" aria-label="Signature animation">
		<title>Signature animation</title>
		<style>
			.signature-bg { fill: #fffdf7; }
		</style>
		<defs>
			${filterDefs(idPrefix, brush, bleedIntensity)}
			${defs.join('\n')}
		</defs>
		<rect class="signature-bg" width="100%" height="100%" rx="12" ry="12" />
		<g>
			${bleedPaths.join('\n')}
			${corePaths.join('\n')}
		</g>
	</svg>
	`.trim();

	return {
		svgText,
		totalDurationMs
	};
}
