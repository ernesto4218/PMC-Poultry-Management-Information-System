export const fmt = (d: string, year = false) =>
	new Date(`${d}T00:00:00`).toLocaleDateString('en-PH', {
		month: 'short',
		day: 'numeric',
		...(year && { year: 'numeric' })
	});
