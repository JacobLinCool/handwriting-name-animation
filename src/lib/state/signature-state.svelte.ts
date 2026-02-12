import { BRUSHES, getBrushById } from '$lib/signature/brushes';
import { clamp } from '$lib/signature/capture';
import {
	DEFAULT_BLEED_INTENSITY,
	loadPersistedState,
	savePersistedState
} from '$lib/signature/persist';
import { generateSvgAnimation } from '$lib/signature/svg';
import type {
	BrushDefinition,
	BrushId,
	Locale,
	RawPoint,
	SignatureDocument,
	Stroke,
	SvgAnimationResult
} from '$lib/signature/types';

const DEFAULT_CANVAS_WIDTH = 960;
const DEFAULT_CANVAS_HEIGHT = 320;
const DEFAULT_SMOOTHING = 0.58;
const DEFAULT_BRUSH: BrushId = 'fountain';
const SVG_REFRESH_DELAY_MS = 90;

function createStrokeId(): string {
	if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
		return crypto.randomUUID();
	}
	return `stroke-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function cloneStroke(stroke: Stroke): Stroke {
	return {
		id: stroke.id,
		points: stroke.points.map((point) => ({ ...point }))
	};
}

function cloneStrokes(strokes: Stroke[]): Stroke[] {
	return strokes.map((stroke) => cloneStroke(stroke));
}

function resolveLocale(value: string | undefined): Locale {
	return value === 'en' ? 'en' : 'zh-TW';
}

function resolveBrush(value: string | undefined): BrushId {
	return BRUSHES.some((brush) => brush.id === value) ? (value as BrushId) : DEFAULT_BRUSH;
}

function loadInitialState() {
	if (typeof window === 'undefined') {
		return null;
	}

	try {
		return loadPersistedState();
	} catch {
		return null;
	}
}

function downloadTextFile(text: string, filename: string): void {
	const blob = new Blob([text], { type: 'image/svg+xml;charset=utf-8' });
	const url = URL.createObjectURL(blob);
	const anchor = document.createElement('a');
	anchor.href = url;
	anchor.download = filename;
	document.body.append(anchor);
	anchor.click();
	anchor.remove();
	URL.revokeObjectURL(url);
}

export interface SignatureState {
	readonly locale: Locale;
	readonly brushId: BrushId;
	readonly brush: BrushDefinition;
	readonly smoothing: number;
	readonly bleedIntensity: number;
	readonly strokes: Stroke[];
	readonly canUndo: boolean;
	readonly canRedo: boolean;
	readonly hasStrokes: boolean;
	readonly canvasSize: { width: number; height: number };
	readonly signatureDocument: SignatureDocument;
	readonly svgAnimation: SvgAnimationResult;
	readonly brushes: BrushDefinition[];

	startStroke(strokeId?: string): void;
	addPoint(point: RawPoint): void;
	endStroke(): void;
	undo(): void;
	redo(): void;
	clear(): void;
	replay(): void;
	exportSvg(): SvgAnimationResult;
	downloadSvg(filename?: string): void;
	setBrush(id: BrushId): void;
	setLocale(locale: Locale): void;
	setSmoothing(value: number): void;
	setBleedIntensity(value: number): void;
	setCanvasSize(width: number, height: number): void;
}

export function createSignatureState(): SignatureState {
	const restored = loadInitialState();
	const restoredDocument = restored?.document;

	let locale = $state<Locale>(resolveLocale(restored?.locale));
	let brushId = $state<BrushId>(resolveBrush(restored?.brushId));
	let smoothing = $state(clamp(restored?.smoothing ?? DEFAULT_SMOOTHING, 0, 1));
	let bleedIntensity = $state(clamp(restored?.bleedIntensity ?? DEFAULT_BLEED_INTENSITY, 0, 1));
	let width = $state(restoredDocument?.width ?? DEFAULT_CANVAS_WIDTH);
	let height = $state(restoredDocument?.height ?? DEFAULT_CANVAS_HEIGHT);
	let strokes = $state<Stroke[]>(cloneStrokes(restoredDocument?.strokes ?? []));
	let redoStack = $state<Stroke[]>([]);
	let replayNonce = $state(0);
	let persistTimer = $state<ReturnType<typeof setTimeout> | null>(null);
	let svgRefreshTimer = $state<ReturnType<typeof setTimeout> | null>(null);

	const brush = $derived(getBrushById(brushId));
	const canUndo = $derived(strokes.length > 0);
	const canRedo = $derived(redoStack.length > 0);
	const hasStrokes = $derived(strokes.length > 0);
	const signatureDocument = $derived<SignatureDocument>({
		version: 1,
		width,
		height,
		strokes
	});

	let svgAnimation = $state<SvgAnimationResult>({
		svgText: '',
		totalDurationMs: 0
	});

	function recomputeSvgAnimation(): void {
		svgAnimation = generateSvgAnimation(
			{
				version: 1,
				width,
				height,
				strokes
			},
			{
				brush,
				smoothing,
				bleedIntensity,
				idPrefix: `sig-${replayNonce}`
			}
		);
	}

	function scheduleSvgRefresh(immediate = false): void {
		if (immediate || typeof window === 'undefined') {
			if (svgRefreshTimer) {
				clearTimeout(svgRefreshTimer);
				svgRefreshTimer = null;
			}
			recomputeSvgAnimation();
			return;
		}

		if (svgRefreshTimer) {
			return;
		}

		svgRefreshTimer = setTimeout(() => {
			svgRefreshTimer = null;
			recomputeSvgAnimation();
		}, SVG_REFRESH_DELAY_MS);
	}

	function flushSvgRefresh(): void {
		if (svgRefreshTimer) {
			clearTimeout(svgRefreshTimer);
			svgRefreshTimer = null;
			recomputeSvgAnimation();
		}
	}

	function schedulePersist(): void {
		if (typeof window === 'undefined') {
			return;
		}

		if (persistTimer) {
			clearTimeout(persistTimer);
		}

		persistTimer = setTimeout(() => {
			savePersistedState({
				version: 1,
				document: {
					version: 1,
					width,
					height,
					strokes: cloneStrokes(strokes)
				},
				brushId,
				smoothing,
				bleedIntensity,
				locale
			});
		}, 250);
	}

	function startStroke(strokeId = createStrokeId()): void {
		strokes.push({ id: strokeId, points: [] });
		redoStack = [];
	}

	function addPoint(point: RawPoint): void {
		const currentStroke = strokes[strokes.length - 1];
		if (!currentStroke) {
			return;
		}

		const lastPoint = currentStroke.points[currentStroke.points.length - 1];
		if (lastPoint) {
			const distance = Math.hypot(point.x - lastPoint.x, point.y - lastPoint.y);
			const deltaTime = point.t - lastPoint.t;
			if (distance < 0.35 && deltaTime < 2) {
				return;
			}
		}

		currentStroke.points.push(point);
		scheduleSvgRefresh(false);
	}

	function endStroke(): void {
		const currentStroke = strokes[strokes.length - 1];
		if (!currentStroke) {
			return;
		}

		if (currentStroke.points.length === 0) {
			strokes.pop();
		}

		scheduleSvgRefresh(true);
		schedulePersist();
	}

	function undo(): void {
		const stroke = strokes.pop();
		if (!stroke) {
			return;
		}
		redoStack.push(stroke);
		scheduleSvgRefresh(true);
		schedulePersist();
	}

	function redo(): void {
		const stroke = redoStack.pop();
		if (!stroke) {
			return;
		}
		strokes.push(stroke);
		scheduleSvgRefresh(true);
		schedulePersist();
	}

	function clear(): void {
		strokes = [];
		redoStack = [];
		scheduleSvgRefresh(true);
		schedulePersist();
	}

	function replay(): void {
		replayNonce += 1;
		scheduleSvgRefresh(true);
	}

	function exportSvg(): SvgAnimationResult {
		flushSvgRefresh();
		return svgAnimation;
	}

	function downloadSvg(filename = 'signature-animation.svg'): void {
		if (typeof document === 'undefined') {
			return;
		}

		const svg = exportSvg();
		downloadTextFile(svg.svgText, filename);
	}

	function setBrush(id: BrushId): void {
		brushId = id;
		scheduleSvgRefresh(true);
		schedulePersist();
	}

	function setLocale(nextLocale: Locale): void {
		locale = resolveLocale(nextLocale);
		schedulePersist();
	}

	function setSmoothing(value: number): void {
		smoothing = clamp(value, 0, 1);
		scheduleSvgRefresh(true);
		schedulePersist();
	}

	function setBleedIntensity(value: number): void {
		bleedIntensity = clamp(value, 0, 1);
		scheduleSvgRefresh(true);
		schedulePersist();
	}

	function setCanvasSize(nextWidth: number, nextHeight: number): void {
		width = Math.max(100, Math.round(nextWidth));
		height = Math.max(100, Math.round(nextHeight));
		scheduleSvgRefresh(true);
		schedulePersist();
	}

	recomputeSvgAnimation();

	return {
		get locale() {
			return locale;
		},
		get brushId() {
			return brushId;
		},
		get brush() {
			return brush;
		},
		get smoothing() {
			return smoothing;
		},
		get bleedIntensity() {
			return bleedIntensity;
		},
		get strokes() {
			return strokes;
		},
		get canUndo() {
			return canUndo;
		},
		get canRedo() {
			return canRedo;
		},
		get hasStrokes() {
			return hasStrokes;
		},
		get canvasSize() {
			return { width, height };
		},
		get signatureDocument() {
			return signatureDocument;
		},
		get svgAnimation() {
			return svgAnimation;
		},
		get brushes() {
			return BRUSHES;
		},
		startStroke,
		addPoint,
		endStroke,
		undo,
		redo,
		clear,
		replay,
		exportSvg,
		downloadSvg,
		setBrush,
		setLocale,
		setSmoothing,
		setBleedIntensity,
		setCanvasSize
	};
}
