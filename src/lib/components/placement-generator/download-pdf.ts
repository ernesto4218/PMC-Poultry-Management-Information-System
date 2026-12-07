// Long bond paper, portrait: 8.5 in wide x 13 in tall (same as the @page rule used for printing)
const PAGE_W_IN = 8.5;
const PAGE_H_IN = 13;

export async function downloadElementAsPdf(id: string, filename = 'report.pdf', marginIn = 0) {
	const el = document.getElementById(id);
	if (!el) return;

	const [{ toPng }, { jsPDF }] = await Promise.all([import('html-to-image'), import('jspdf')]);
	await document.fonts?.ready;

	const rect = el.getBoundingClientRect();
	const width = Math.ceil(rect.width);
	const height = Math.ceil(el.scrollHeight);

	const dataUrl = await toPng(el, {
		pixelRatio: 3,
		backgroundColor: '#ffffff',
		width,
		height,
		// undo any fixed/centered popup styling on the captured copy
		style: {
			transform: 'none',
			translate: 'none', // Tailwind v4 centers with this property
			margin: '0',
			top: '0',
			left: '0',
			right: 'auto',
			bottom: 'auto',
			width: `${width}px`,
			height: `${height}px`,
			maxWidth: 'none',
			maxHeight: 'none',
			overflow: 'visible'
		},
		// leave any buttons out of the PDF
		filter: (node) => !(node instanceof HTMLElement && node.tagName === 'BUTTON')
	});

	const pdf = new jsPDF({ orientation: 'portrait', unit: 'in', format: [PAGE_W_IN, PAGE_H_IN] });
	const pageW = pdf.internal.pageSize.getWidth(); // 8.5
	const pageH = pdf.internal.pageSize.getHeight(); // 13

	// Scale to fit inside the page (margin is 0 by default, like the print CSS)
	const ratio = Math.min((pageW - marginIn * 2) / width, (pageH - marginIn * 2) / height);
	const w = width * ratio;
	const h = height * ratio;

	// Centered horizontally, pinned to the top (print uses left: 50%, top: 0)
	pdf.addImage(dataUrl, 'PNG', (pageW - w) / 2, marginIn, w, h);
	pdf.save(filename);
}
