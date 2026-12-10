import cvModule from '@techstark/opencv-js';

let cvPromise: Promise<any> | undefined;

/** OpenCV WASM takes a moment to initialise, so do it once and reuse it. */
export function getCv(): Promise<any> {
	cvPromise ??= (async () => {
		const mod: any = cvModule;
		if (mod?.Mat) return mod;
		if (typeof mod?.then === 'function') return await mod;
		return new Promise((resolve) => {
			mod.onRuntimeInitialized = () => resolve(mod);
		});
	})();
	return cvPromise;
}
