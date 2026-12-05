export interface FeeType {
    id: number;
    code: string;
    name: string;
    status: number;
}

export type FeeTypeRequest = Pick<FeeType, 'code' | 'name' | 'status'>;
