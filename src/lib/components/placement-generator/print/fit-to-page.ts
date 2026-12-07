// 8.5in x 13in portrait (long bond paper) at 96 CSS px/in
const PAGE_W = 8.5 * 96;
const PAGE_H = 13 * 96;
const SAFE = 0; // px margin per side; raise to ~12 if your printer clips the edges

export function fitToPage(node: HTMLElement) {
	node.style.transformOrigin = 'top center';

	function update() {
		// scrollWidth/scrollHeight also catch content that overflows the block
		const w = Math.max(node.offsetWidth, node.scrollWidth);
		const h = Math.max(node.offsetHeight, node.scrollHeight);
		if (!w || !h) return;

		const scale = Math.min((PAGE_W - SAFE * 2) / w, (PAGE_H - SAFE * 2) / h);
		node.style.setProperty('--fit-w', `${w}px`);
		node.style.setProperty('--fit-scale', String(scale));
	}

	const ro = new ResizeObserver(update);
	ro.observe(node);
	for (const child of Array.from(node.children)) ro.observe(child);
	window.addEventListener('beforeprint', update);
	update();

	return {
		destroy() {
			ro.disconnect();
			window.removeEventListener('beforeprint', update);
		}
	};
}
