import sharp from 'sharp';
import { getCv } from './opencv.ts';

type Pt = { x: number; y: number };
export type ScanMode = 'color' | 'bw';

export type ScanResult = {
	buffer: Buffer;
	width: number;
	height: number;
	/** false = no paper found, the whole frame was just enhanced */
	detected: boolean;
};

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);

/** Order corners: top-left, top-right, bottom-right, bottom-left */
function orderCorners(p: Pt[]): Pt[] {
	const bySum = [...p].sort((a, b) => a.x + a.y - (b.x + b.y));
	const byDiff = [...p].sort((a, b) => a.y - a.x - (b.y - b.x));
	return [bySum[0], byDiff[0], bySum[3], byDiff[3]];
}

function findDocumentQuad(cv: any, src: any): Pt[] | null {
	const mats: any[] = [];
	const track = <T>(m: T) => (mats.push(m), m);

	try {
		const scale = 500 / Math.max(src.cols, src.rows);
		const small = track(new cv.Mat());
		cv.resize(src, small, new cv.Size(0, 0), scale, scale, cv.INTER_AREA);

		const gray = track(new cv.Mat());
		const edges = track(new cv.Mat());
		cv.cvtColor(small, gray, cv.COLOR_RGBA2GRAY);
		cv.GaussianBlur(gray, gray, new cv.Size(5, 5), 0);
		cv.Canny(gray, edges, 75, 200);
		const kernel = track(cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(5, 5)));
		cv.dilate(edges, edges, kernel);

		const contours = track(new cv.MatVector());
		const hierarchy = track(new cv.Mat());
		cv.findContours(edges, contours, hierarchy, cv.RETR_LIST, cv.CHAIN_APPROX_SIMPLE);

		// Require >= 35% of frame area so inner tables/boxes aren't mistaken for the page
		const minArea = small.cols * small.rows * 0.35;
		let best: Pt[] | null = null;
		let bestArea = 0;

		for (let i = 0; i < contours.size(); i++) {
			const c = contours.get(i);
			const area = cv.contourArea(c);
			if (area >= minArea && area > bestArea) {
				const approx = new cv.Mat();
				cv.approxPolyDP(c, approx, 0.02 * cv.arcLength(c, true), true);
				if (approx.rows === 4 && cv.isContourConvex(approx)) {
					const d = approx.data32S;
					const pts = [0, 1, 2, 3].map((k) => ({ x: d[k * 2] / scale, y: d[k * 2 + 1] / scale }));
					const [tl, tr, br, bl] = orderCorners(pts);
					const w = Math.max(dist(tl, tr), dist(bl, br));
					const h = Math.max(dist(tl, bl), dist(tr, br));
					const ratio = Math.max(w, h) / Math.max(1, Math.min(w, h));

					// Reject skinny/degenerate quads
					if (w >= 200 && h >= 200 && ratio <= 3.5) {
						best = pts;
						bestArea = area;
					}
				}
				approx.delete();
			}
			c.delete();
		}
		return best;
	} finally {
		mats.forEach((m) => m.delete());
	}
}

function warpToRect(cv: any, src: any, quad: Pt[]) {
	const [tl, tr, br, bl] = orderCorners(quad);
	const w = Math.round(Math.max(dist(tl, tr), dist(bl, br)));
	const h = Math.round(Math.max(dist(tl, bl), dist(tr, br)));

	if (w < 200 || h < 200) {
		return src.clone();
	}

	const from = cv.matFromArray(4, 1, cv.CV_32FC2, [tl.x, tl.y, tr.x, tl.y, br.x, br.y, bl.x, bl.y]);
	const to = cv.matFromArray(4, 1, cv.CV_32FC2, [0, 0, w, 0, w, h, 0, h]);
	const M = cv.getPerspectiveTransform(from, to);
	const out = new cv.Mat();
	cv.warpPerspective(src, out, M, new cv.Size(w, h), cv.INTER_CUBIC, cv.BORDER_REPLICATE);
	from.delete();
	to.delete();
	M.delete();
	return out;
}

/** Returns a 3-channel (RGB) or 1-channel (bw) Mat */
function enhance(cv: any, rgba: any, mode: ScanMode) {
	const rgb = new cv.Mat();
	cv.cvtColor(rgba, rgb, cv.COLOR_RGBA2RGB);

	if (mode === 'bw') {
		const gray = new cv.Mat();
		const out = new cv.Mat();
		cv.cvtColor(rgb, gray, cv.COLOR_RGB2GRAY);
		cv.adaptiveThreshold(gray, out, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C, cv.THRESH_BINARY, 31, 15);
		rgb.delete();
		gray.delete();
		return out;
	}

	const bg = new cv.Mat();
	const out = new cv.Mat();
	const sigma = Math.max(rgb.cols, rgb.rows) / 25;
	cv.GaussianBlur(rgb, bg, new cv.Size(0, 0), sigma);
	cv.divide(rgb, bg, out, 255);
	rgb.delete();
	bg.delete();
	return out;
}

export async function scanDocument(
	input: Buffer,
	opts: { mode?: ScanMode; maxSide?: number } = {}
): Promise<ScanResult> {
	if (!input || input.byteLength === 0) {
		throw new Error('Empty image buffer');
	}

	const { mode = 'color', maxSide = 2200 } = opts;

	// Fail loudly here only if sharp cannot decode the image (e.g., unsupported format/corrupt file)
	const { data, info } = await sharp(input, { failOn: 'error' })
		.rotate()
		.resize({ width: maxSide, height: maxSide, fit: 'inside', withoutEnlargement: true })
		.ensureAlpha()
		.raw()
		.toBuffer({ resolveWithObject: true });

	const cv = await getCv();
	const src = new cv.Mat(info.height, info.width, cv.CV_8UC4);
	src.data.set(data);

	let flat: any, result: any;
	let detected = false;

	try {
		try {
			const quad = findDocumentQuad(cv, src);
			if (quad) {
				flat = warpToRect(cv, src, quad);
				detected = true;
			} else {
				flat = src.clone();
			}
		} catch (e) {
			console.warn('Quad detection/warp fallback to full frame:', e);
			flat = src.clone();
			detected = false;
		}

		result = enhance(cv, flat, mode);

		let img = sharp(Buffer.from(result.data), {
			raw: { width: result.cols, height: result.rows, channels: result.channels() }
		});
		if (mode === 'color') img = img.normalise().sharpen({ sigma: 1 });

		const { data: buf, info: out } = await img
			.jpeg({ quality: 88, mozjpeg: true })
			.toBuffer({ resolveWithObject: true });

		return { buffer: buf, width: out.width, height: out.height, detected };
	} finally {
		src.delete();
		flat?.delete();
		result?.delete();
	}
}
