import type { BrushDefinition, BrushId } from './types';

export const BRUSHES: BrushDefinition[] = [
	{
		id: 'brushpen',
		label: { 'zh-TW': '毛筆', en: 'Brush Pen' },
		color: '#201814',
		minWidth: 2,
		maxWidth: 10,
		opacity: 0.96,
		realism: {
			pressureSpeedBlend: 0.72,
			bleedGain: 1.05,
			blurBase: 0.35,
			blurGain: 1.6,
			edgeRoughness: 0.45,
			textureGain: 0.3
		},
		freehand: {
			size: 12,
			thinning: 0.72,
			smoothing: 0.64,
			streamline: 0.5,
			taperStart: 28,
			taperEnd: 18
		}
	},
	{
		id: 'fountain',
		label: { 'zh-TW': '鋼筆', en: 'Fountain' },
		color: '#1f1a17',
		minWidth: 1.1,
		maxWidth: 3.8,
		opacity: 0.95,
		realism: {
			pressureSpeedBlend: 0.46,
			bleedGain: 0.45,
			blurBase: 0.15,
			blurGain: 0.85,
			edgeRoughness: 0.2,
			textureGain: 0.16
		},
		freehand: {
			size: 5,
			thinning: 0.42,
			smoothing: 0.45,
			streamline: 0.45,
			taperStart: 0,
			taperEnd: 0
		}
	},
	{
		id: 'marker',
		label: { 'zh-TW': '麥克筆', en: 'Marker' },
		color: '#0e5f5f',
		minWidth: 3.4,
		maxWidth: 7.8,
		opacity: 0.88,
		realism: {
			pressureSpeedBlend: 0.3,
			bleedGain: 0.18,
			blurBase: 0.08,
			blurGain: 0.35,
			edgeRoughness: 0.08,
			textureGain: 0.06
		},
		freehand: {
			size: 8,
			thinning: 0.24,
			smoothing: 0.55,
			streamline: 0.36,
			taperStart: 0,
			taperEnd: 0
		}
	},
	{
		id: 'pencil',
		label: { 'zh-TW': '鉛筆', en: 'Pencil' },
		color: '#474747',
		minWidth: 0.9,
		maxWidth: 2.9,
		opacity: 0.78,
		svgFilterId: 'pencilNoise',
		realism: {
			pressureSpeedBlend: 0.2,
			bleedGain: 0.06,
			blurBase: 0.05,
			blurGain: 0.2,
			edgeRoughness: 0.22,
			textureGain: 0.38
		},
		freehand: {
			size: 4,
			thinning: 0.36,
			smoothing: 0.2,
			streamline: 0.28,
			taperStart: 6,
			taperEnd: 6
		}
	},
	{
		id: 'chalk',
		label: { 'zh-TW': '粉筆', en: 'Chalk' },
		color: '#17677a',
		minWidth: 2.3,
		maxWidth: 5.9,
		opacity: 0.74,
		svgFilterId: 'chalkDust',
		realism: {
			pressureSpeedBlend: 0.42,
			bleedGain: 0.52,
			blurBase: 0.22,
			blurGain: 1.1,
			edgeRoughness: 0.55,
			textureGain: 0.65
		},
		freehand: {
			size: 6,
			thinning: 0.26,
			smoothing: 0.48,
			streamline: 0.3,
			taperStart: 2,
			taperEnd: 4
		}
	},
	{
		id: 'neon',
		label: { 'zh-TW': '霓虹', en: 'Neon' },
		color: '#cb4a16',
		minWidth: 2,
		maxWidth: 6.4,
		opacity: 0.9,
		svgFilterId: 'neonGlow',
		realism: {
			pressureSpeedBlend: 0.25,
			bleedGain: 0.02,
			blurBase: 0.1,
			blurGain: 0.12,
			edgeRoughness: 0.05,
			textureGain: 0.04
		},
		freehand: {
			size: 7,
			thinning: 0.52,
			smoothing: 0.6,
			streamline: 0.5,
			taperStart: 16,
			taperEnd: 16
		}
	}
];

const BRUSH_MAP: Record<BrushId, BrushDefinition> = BRUSHES.reduce(
	(acc, brush) => {
		acc[brush.id] = brush;
		return acc;
	},
	{} as Record<BrushId, BrushDefinition>
);

export function getBrushById(brushId: BrushId): BrushDefinition {
	return BRUSH_MAP[brushId] ?? BRUSH_MAP.fountain;
}
