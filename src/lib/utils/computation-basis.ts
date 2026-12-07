export type ComputationBasis = {
	mortalityRate: number; // full: CCS 3.5%, CON 5%
	halfRate: number; // CCS 1.75%, CON 2.5%
	volume: number;
	halfMortality: number; // e.g. 857.50
	fullMortality: number; // e.g. 1,715.00
	midVolume: number; // volume less half mortality (starter / advances)
	netVolume: number; // volume less full mortality (grower)
};

export function getComputationBasis(
	type: string | null | undefined,
	volume: number
): ComputationBasis {
	const mortalityRate = type?.toUpperCase() === 'CCS' ? 0.035 : 0.05;
	const halfRate = mortalityRate / 2;
	const halfMortality = volume * halfRate;
	const fullMortality = volume * mortalityRate;

	const result = {
		mortalityRate,
		halfRate,
		volume,
		halfMortality,
		fullMortality,
		midVolume: volume - halfMortality,
		netVolume: volume - fullMortality
	};

	console.log('getComputationBasis', { type, ...result });

	return result;
}

// 0.0175 -> "1.75%", 0.05 -> "5%"
export const fmtPct = (n: number) => `${parseFloat((n * 100).toFixed(2))}%`;

// 1715 -> "1,715.00"
export const fmt2 = (n: number) =>
	n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
