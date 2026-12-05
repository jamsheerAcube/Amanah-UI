export type EntityId = string | number;

export interface MemberFeeAssignment {
    feeTypeId: EntityId;
    feeTypeName: string;
    amount: string;
}

export interface MemberListItem {
    id: EntityId;
    member_id?: EntityId | null;
    name: string;
    email: string | null;
    phone: string | null;
    address: string | null;
    image: string | null;
    isActive: boolean | 0 | 1;
    createdAt: string | null;
    updatedAt: string | null;
}

export interface MembersPage {
    success: boolean;
    data: MemberListItem[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
}

export interface Member {
    id: EntityId;
    member_id: string | null;
    name: string;
    email: string | null;
    phone: string | null;
    address: string | null;
    image: string | null;
    is_active: 0 | 1;
    created_at: string | null;
    updated_at: string | null;
}

export interface MemberDetail extends Member {
    feeAssignments: MemberFeeAssignment[];
}

export type MemberFeeAssignmentRequest = Omit<MemberFeeAssignment, 'amount'> & { amount: number };

export interface CreateMemberRequest {
    name: string;
    email: string | null;
    phone: string;
    address: string | null;
    isActive: boolean;
    feeAssignments: MemberFeeAssignmentRequest[];
    removeImage?: boolean;
}

export interface UpdateMemberRequest extends CreateMemberRequest {
    removeImage: boolean;
}
