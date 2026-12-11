import type { Account } from './accounts';

export interface Farm {
	id: string;
	name: string;
	code: string;
	address: string;
	type: string;
	staff: number;
	brooding: number;
	volume: number;
	particularsMemoryId: string | null;
	validatorCount: number | null;
}

export const farmTypes = ['CON', 'CCS'];

export type FarmForm = Omit<Farm, 'id'>;

export const emptyFarmForm = (): FarmForm => ({
	name: '',
	code: '',
	address: '',
	type: '',
	volume: 0,
	staff: 0,
	brooding: 0,
	particularsMemoryId: '',
	validatorCount: 0
});

export const farmToForm = (farm: Farm): FarmForm => {
	const { id: _id, ...rest } = farm;
	return { ...rest };
};

export type FarmAssignment = {
	farmId: string;
	farmName: string;
	farmCode: string;
	farmType: string;
};

export type ValidatorAccount = Account & {
	farm: FarmAssignment | null;
};
