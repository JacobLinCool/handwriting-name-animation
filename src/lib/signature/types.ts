export type Locale = 'zh-TW' | 'en';

export type BrushId = 'fountain' | 'brushpen' | 'marker' | 'pencil' | 'chalk' | 'neon';

export type BrushFilterId = 'pencilNoise' | 'chalkDust' | 'neonGlow';

export interface RawPoint {
	x: number;
	y: number;
	t: number;
	pressure: number;
}

export interface Stroke {
	id: string;
	points: RawPoint[];
}

export interface SignatureDocument {
	version: 1;
	width: number;
	height: number;
	strokes: Stroke[];
}

export interface BrushRealismProfile {
	pressureSpeedBlend: number;
	bleedGain: number;
	blurBase: number;
	blurGain: number;
	edgeRoughness: number;
	textureGain: number;
}

export interface BrushDefinition {
	id: BrushId;
	label: Record<Locale, string>;
	color: string;
	minWidth: number;
	maxWidth: number;
	freehand: {
		size: number;
		thinning: number;
		smoothing: number;
		streamline: number;
		taperStart: number;
		taperEnd: number;
	};
	realism: BrushRealismProfile;
	svgFilterId?: BrushFilterId;
	opacity?: number;
}

export interface SvgAnimationResult {
	svgText: string;
	totalDurationMs: number;
}

export interface SvgGenerationOptions {
	brush: BrushDefinition;
	smoothing: number;
	bleedIntensity: number;
	speedPxPerSec?: number;
	resampleDistance?: number;
	idPrefix?: string;
}

export interface PersistedSignatureState {
	version: 1;
	document: SignatureDocument;
	brushId: BrushId;
	smoothing: number;
	bleedIntensity?: number;
	locale: Locale;
}
