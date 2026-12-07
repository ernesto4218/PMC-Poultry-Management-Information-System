export type FarmType = 'CCS' | 'CON' | string;

export interface ComputationSummary {
	volume: number;

	mortality: {
		firstRate: number;
		firstValue: number;
		secondRate: number;
		secondValue: number;
	};

	netVolume: {
		first: number;
		second: number;
	};

	midVolume: number;
	netVolumeValue: number;
}

const ceil2 = (value: number) => Math.ceil(value * 100) / 100;

export function getComputationSummary(type: FarmType, volume: number): ComputationSummary {
	const isCCS = type?.toUpperCase() === 'CCS';

	const firstRate = isCCS ? 0.0175 : 0.025;
	const secondRate = isCCS ? 0.035 : 0.05;

	const firstValue = ceil2(volume * firstRate);
	const secondValue = ceil2(volume * secondRate);

	const firstNet = volume - firstValue;
	const secondNet = volume - secondValue;

	return {
		volume,

		mortality: {
			firstRate,
			firstValue,
			secondRate,
			secondValue
		},

		netVolume: {
			first: firstNet,
			second: secondNet
		},

		// Shared computation basis
		midVolume: firstNet,
		netVolumeValue: secondNet
	};
}
