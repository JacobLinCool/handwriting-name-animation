import { getBrushById } from '$lib/signature/brushes';
import { generateSvgAnimation } from '$lib/signature/svg';
import type { SignatureDocument } from '$lib/signature/types';
import { describe, expect, it } from 'vitest';

describe('svg animation generation', () => {
	it('includes core and bleed layers with deterministic output', () => {
		const document: SignatureDocument = {
			version: 1,
			width: 960,
			height: 320,
			strokes: [
				{
					id: 'stroke-a',
					points: [
						{ x: 20, y: 120, t: 0, pressure: 0.45 },
						{ x: 150, y: 135, t: 30, pressure: 0.5 },
						{ x: 290, y: 160, t: 60, pressure: 0.55 }
					]
				},
				{
					id: 'stroke-b',
					points: [
						{ x: 310, y: 170, t: 70, pressure: 0.4 },
						{ x: 430, y: 180, t: 100, pressure: 0.44 },
						{ x: 520, y: 175, t: 130, pressure: 0.5 }
					]
				}
			]
		};

		const options = {
			brush: getBrushById('brushpen'),
			smoothing: 0.62,
			bleedIntensity: 0.55,
			speedPxPerSec: 220,
			idPrefix: 'test-svg'
		};

		const resultA = generateSvgAnimation(document, options);
		const resultB = generateSvgAnimation(document, options);

		expect(resultA.totalDurationMs).toBeGreaterThan(0);
		expect(resultA.svgText).toContain('mask id="test-svg-mask-core-0"');
		expect(resultA.svgText).toContain('mask id="test-svg-mask-bleed-0"');
		expect(resultA.svgText).toContain('filter id="test-svg-inkBleedSoft"');
		expect(resultA.svgText).toContain('data-layer="core-stroke"');
		expect(resultA.svgText).toContain('data-layer="bleed-path"');
		expect(resultA.svgText).toContain('begin="40ms"');
		expect(resultA.svgText).not.toContain('fill-rule="evenodd"');
		expect(resultA.svgText).toEqual(resultB.svgText);
	});

	it('caps bleed segment count per stroke to avoid oversized output', () => {
		const points = Array.from({ length: 900 }, (_, index) => ({
			x: index * 1.6,
			y: 100 + Math.sin(index / 8) * 24,
			t: index * 8,
			pressure: 0.3 + (index % 5) * 0.08
		}));

		const document: SignatureDocument = {
			version: 1,
			width: 1600,
			height: 420,
			strokes: [{ id: 'long-stroke', points }]
		};

		const result = generateSvgAnimation(document, {
			brush: getBrushById('brushpen'),
			smoothing: 0.72,
			bleedIntensity: 0.7,
			idPrefix: 'segment-cap'
		});

		const segmentCountTags = Array.from(result.svgText.matchAll(/bleed-segment-count:(\d+)/g)).map(
			(match) => Number(match[1])
		);
		expect(segmentCountTags.length).toBeGreaterThan(0);
		expect(segmentCountTags[0]).toBeLessThanOrEqual(84);
	});
});
