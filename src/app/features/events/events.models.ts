export type EventStatus = 'Scheduled' | 'Completed' | 'Cancelled';

export interface EventDetails {
    title: string;
    description: string;
    categoryId: number;
    startDate: string;
    endDate: string;
    startTime: string;
    endTime: string;
    location: string;
    status: EventStatus;
}

export interface CalendarEvent extends EventDetails {
    id: number;
}

export interface EventCategoryRequest {
    name: string;
    description: string | null;
    color: string;
    status: 0 | 1;
    icon?: string | null;
}

export interface EventCategory extends EventCategoryRequest {
    id: number;
}

export interface ApiResult {
    success: boolean;
    message?: string;
}

export interface ApiData<T> extends ApiResult {
    data: T;
}
