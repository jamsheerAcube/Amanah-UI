import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { FullCalendarComponent, FullCalendarModule, type CalendarOptions, type EventInput } from '@fullcalendar/angular';
import dayGridPlugin from '@fullcalendar/angular/daygrid';
import timeGridPlugin from '@fullcalendar/angular/timegrid';
import classicTheme from '@fullcalendar/angular/themes/classic';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TextareaModule } from 'primeng/textarea';
import { Observable, finalize, forkJoin } from 'rxjs';
import { AlertMessageService } from '../../core/services/alert-message.service';
import { EventCategoriesService } from './event-categories.service';
import { CalendarEvent, EventCategory, EventCategoryRequest, EventDetails, EventStatus } from './events.models';
import { EventsService } from './events.service';

type CalendarView = 'dayGridMonth' | 'timeGridWeek' | 'timeGridDay';

@Component({
    selector: 'app-events',
    imports: [DatePipe, NgTemplateOutlet, ReactiveFormsModule, FullCalendarModule, ButtonModule, DatePickerModule, DialogModule, InputTextModule, SelectModule, TableModule, TagModule, TextareaModule],
    templateUrl: './events.component.html',
    styleUrl: './events.component.css'
})
export class EventsComponent {
    private readonly calendar = viewChild(FullCalendarComponent);
    private readonly fb = inject(FormBuilder).nonNullable;
    private readonly destroyRef = inject(DestroyRef);
    private readonly eventsApi = inject(EventsService);
    private readonly categoriesApi = inject(EventCategoriesService);
    private readonly alerts = inject(AlertMessageService);
    private readonly events = signal<CalendarEvent[]>([]);

    readonly categories = signal<EventCategory[]>([]);
    readonly activeCategories = computed(() => this.categories().filter(category => category.status === 1));
    readonly categoriesById = computed(() => new Map(this.categories().map(category => [category.id, category])));
    readonly loading = signal(false);
    readonly busy = signal(false);
    readonly loadError = signal(false);
    readonly categoryError = signal('');
    readonly statuses: EventStatus[] = ['Scheduled', 'Completed', 'Cancelled'];
    readonly views: { label: string; value: CalendarView }[] = [
        { label: 'Month', value: 'dayGridMonth' },
        { label: 'Week', value: 'timeGridWeek' },
        { label: 'Day', value: 'timeGridDay' }
    ];
    readonly title = signal('');
    readonly view = signal<CalendarView>('dayGridMonth');
    readonly dialog = signal<'category' | 'add' | 'edit' | 'view' | 'delete' | 'manage' | 'category-form' | 'category-delete' | null>(null);
    readonly selectedCategory = signal<number | null>(null);
    readonly selectedCategoryName = computed(() => this.categoriesById().get(this.selectedCategory() ?? 0)?.name ?? 'Category');
    readonly selected = signal<CalendarEvent | null>(null);
    readonly categorySelection = signal<EventCategory | null>(null);
    readonly today = signal(this.localToday());
    readonly form = this.fb.group({
        title: ['', [Validators.required, Validators.maxLength(200), Validators.pattern(/\S/)]],
        description: [''],
        categoryId: this.fb.control<number | null>(null, Validators.required),
        startDate: this.fb.control<Date | null>(null, Validators.required),
        endDate: this.fb.control<Date | null>(null),
        startTime: [''],
        endTime: [''],
        location: [''],
        status: this.fb.control<EventStatus>('Scheduled')
    }, { validators: control => this.validateSchedule(control) });

    readonly categoryForm = this.fb.group({
        name: ['', [Validators.required, Validators.maxLength(100), Validators.pattern(/\S/)]],
        description: [''],
        color: ['#2563eb', [Validators.required, Validators.pattern(/^#[0-9a-f]{6}$/i)]],
        status: this.fb.control<0 | 1>(1)
    });
    readonly categoryStatuses = [{ label: 'Active', value: 1 }, { label: 'Inactive', value: 0 }];

    private readonly upcomingDates = computed(() => {
        const today = this.dateKey(new Date());
        return this.events().filter(event => event.startDate >= today);
    });

    readonly categoryEvents = computed(() => this.upcomingDates()
        .filter(event => event.categoryId === this.selectedCategory())
        .sort((left, right) => left.startDate.localeCompare(right.startDate) || left.startTime.localeCompare(right.startTime)));

    readonly summary = computed(() => {
        const counts = new Map<number, number>();
        for (const event of this.upcomingDates()) {
            if (event.status === 'Scheduled') counts.set(event.categoryId, (counts.get(event.categoryId) ?? 0) + 1);
        }
        return this.categories().map(category => ({
            category,
            count: counts.get(category.id) ?? 0
        })).filter(item => item.count > 0);
    });

    readonly calendarEvents = computed<EventInput[]>(() => this.upcomingDates().map(event => ({
        id: String(event.id),
        title: event.title,
        start: event.startTime ? event.startDate + 'T' + event.startTime : event.startDate,
        end: this.calendarEnd(event),
        allDay: !event.startTime,
        color: this.categoriesById().get(event.categoryId)?.color ?? '#2563eb',
        contrastColor: '#fff',
        interactive: true,
        className: event.status === 'Cancelled' ? 'events-entry events-cancelled' : 'events-entry'
    })));

    readonly calendarOptions: CalendarOptions = {
        plugins: [classicTheme, dayGridPlugin, timeGridPlugin],
        initialView: 'dayGridMonth',
        headerToolbar: false,
        height: 'auto',
        fixedWeekCount: false,
        dayMaxEvents: 3,
        eventDisplay: 'block',
        nowIndicator: true,
        scrollTime: '08:00:00',
        datesSet: ({ view }) => queueMicrotask(() => {
            this.title.set(view.title);
            this.view.set(view.type as CalendarView);
        }),
        eventClick: ({ event }) => {
            const selected = this.events().find(item => String(item.id) === event.id);
            if (selected) {
                this.viewEvent(selected);
            }
        }
    };

    constructor() {
        this.reload();
    }

    reload(): void {
        if (this.loading()) return;
        this.loading.set(true);
        this.loadError.set(false);
        forkJoin({ events: this.eventsApi.getAll(), categories: this.categoriesApi.getAll() }).pipe(
            takeUntilDestroyed(this.destroyRef),
            finalize(() => this.loading.set(false))
        ).subscribe({
            next: ({ events, categories }) => {
                this.events.set(events);
                this.categories.set(categories);
            },
            error: error => {
                this.loadError.set(true);
                this.alerts.reportError(error, 'Could not load events and categories.');
            }
        });
    }

    openCategory(category: number): void {
        this.selectedCategory.set(category);
        this.selected.set(null);
        this.dialog.set('category');
    }

    navigate(action: 'prev' | 'next' | 'today'): void {
        this.calendar()?.getApi()[action]();
    }

    changeView(view: CalendarView): void {
        this.calendar()?.getApi().changeView(view);
    }

    openForm(event?: CalendarEvent): void {
        const today = this.localToday();
        this.today.set(today);
        const calendarDate = this.calendar()?.getApi().getDate();
        this.selected.set(event ?? null);
        this.form.reset(event ? {
            ...event,
            startDate: new Date(event.startDate + 'T00:00:00'),
            endDate: event.endDate ? new Date(event.endDate + 'T00:00:00') : null
        } : { startDate: calendarDate && calendarDate >= today ? calendarDate : today });
        this.dialog.set(event ? 'edit' : 'add');
    }

    save(): void {
        if (this.busy()) return;
        this.today.set(this.localToday());
        this.form.updateValueAndValidity();
        this.form.markAllAsTouched();
        if (this.form.invalid) {
            this.alerts.error(this.form.errors?.['schedule'] ?? 'Enter a valid event title, category, and start date.');
            return;
        }

        const dates = this.form.getRawValue();
        if (!dates.startDate || dates.categoryId === null) return;
        const value: EventDetails = {
            ...dates,
            categoryId: dates.categoryId,
            title: dates.title.trim(),
            startDate: this.dateKey(dates.startDate),
            endDate: dates.endDate ? this.dateKey(dates.endDate) : ''
        };
        const editing = this.dialog() === 'edit' ? this.selected() : null;
        this.request(editing ? this.eventsApi.update(editing.id, value) : this.eventsApi.create(value), event => {
            this.events.update(events => editing ? events.map(item => item.id === event.id ? event : item) : [...events, event]);
            this.alerts.success(editing ? 'Event updated.' : 'Event created.');
            this.returnToCategory();
            this.calendar()?.getApi().gotoDate(event.startDate);
        }, 'Could not save the event.');
    }

    private validateSchedule(control: AbstractControl): ValidationErrors | null {
        const { startDate, endDate, startTime, endTime } = control.value;
        if (!startDate) return null;
        if (!(startDate instanceof Date) || Number.isNaN(startDate.getTime())) {
            return { schedule: 'Choose a valid start date.' };
        }
        if (this.dateKey(startDate) < this.dateKey(this.today())) {
            return { schedule: 'Start date must be today or later.' };
        }
        if (endDate && (!(endDate instanceof Date) || Number.isNaN(endDate.getTime()))) {
            return { schedule: 'Choose a valid end date.' };
        }
        const start = this.dateKey(startDate);
        const end = endDate ? this.dateKey(endDate) : start;
        if (end < start) return { schedule: 'End date must be on or after the start date.' };
        if (endTime && (!startTime || (start === end && endTime <= startTime))) {
            return { schedule: 'Enter a start time and choose an end time after the event starts.' };
        }
        return null;
    }

    private localToday(): Date {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return today;
    }

    remove(): void {
        const event = this.selected();
        if (this.dialog() !== 'delete' || !event) return;
        this.request(this.eventsApi.delete(event.id), () => {
            this.events.update(events => events.filter(item => item.id !== event.id));
            this.alerts.success('Event deleted.');
            this.returnToCategory();
        }, 'Could not delete the event.');
    }

    returnToCategory(): void {
        const category = this.selectedCategory();
        if (category) this.openCategory(category);
        else this.closeDialog();
    }

    confirmDelete(event: CalendarEvent): void {
        this.selected.set(event);
        this.dialog.set('delete');
    }

    viewEvent(event: CalendarEvent): void {
        this.request(this.eventsApi.getById(event.id), details => {
            this.selected.set(details);
            this.dialog.set('view');
        }, 'Could not load the event details.');
    }

    editEvent(event: CalendarEvent): void {
        this.request(this.eventsApi.getById(event.id), details => this.openForm(details), 'Could not load the event for editing.');
    }

    manageCategories(): void {
        this.categorySelection.set(null);
        this.categoryError.set('');
        this.dialog.set('manage');
    }

    openCategoryForm(category?: EventCategory): void {
        this.categorySelection.set(category ?? null);
        this.categoryError.set('');
        this.categoryForm.reset(category ? { ...category, description: category.description ?? '' } : undefined);
        this.dialog.set('category-form');
    }

    saveCategory(): void {
        this.categoryForm.markAllAsTouched();
        if (this.categoryForm.invalid) return;
        const values = this.categoryForm.getRawValue();
        const category: EventCategoryRequest = { ...values, name: values.name.trim(), description: values.description.trim() || null };
        const editing = this.categorySelection();
        this.request(editing ? this.categoriesApi.update(editing.id, category) : this.categoriesApi.create(category), saved => {
            this.categories.update(categories => (editing ? categories.map(item => item.id === saved.id ? saved : item) : [...categories, saved])
                .sort((left, right) => left.name.localeCompare(right.name)));
            this.alerts.success(editing ? 'Category updated.' : 'Category created.');
            this.manageCategories();
        }, 'Could not save the category.');
    }

    confirmCategoryDelete(category: EventCategory): void {
        this.categorySelection.set(category);
        this.categoryError.set('');
        this.dialog.set('category-delete');
    }

    deleteCategory(): void {
        const category = this.categorySelection();
        if (!category) return;
        if (this.events().some(event => event.categoryId === category.id)) {
            const message = 'This category is assigned to existing events and cannot be deleted.';
            this.categoryError.set(message);
            this.alerts.error(message);
            return;
        }
        this.request(this.categoriesApi.delete(category.id), () => {
            this.categories.update(categories => categories.filter(item => item.id !== category.id));
            this.alerts.success('Category deleted.');
            this.manageCategories();
        }, 'Could not delete the category.');
    }

    private request<T>(request: Observable<T>, success: (result: T) => void, fallback: string): void {
        if (this.busy()) return;
        this.busy.set(true);
        this.categoryError.set('');
        request.pipe(
            takeUntilDestroyed(this.destroyRef),
            finalize(() => this.busy.set(false))
        ).subscribe({
            next: success,
            error: error => {
                if (this.dialog() === 'category-delete') {
                    this.categoryError.set(error instanceof HttpErrorResponse && typeof error.error?.message === 'string' ? error.error.message : fallback);
                }
                this.alerts.reportError(error, fallback);
            }
        });
    }

    statusSeverity(status: EventStatus): 'success' | 'danger' | 'info' {
        return status === 'Completed' ? 'success' : status === 'Cancelled' ? 'danger' : 'info';
    }

    closeDialog(): void {
        this.dialog.set(null);
        this.selected.set(null);
        this.selectedCategory.set(null);
    }

    private calendarEnd(event: EventDetails): string | undefined {
        if (event.endTime) return (event.endDate || event.startDate) + 'T' + event.endTime;
        if (!event.endDate || (event.startTime && event.endDate === event.startDate)) return undefined;

        const nextDay = new Date(event.endDate + 'T12:00:00');
        nextDay.setDate(nextDay.getDate() + 1);
        return this.dateKey(nextDay);
    }

    private dateKey(date: Date): string {
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return date.getFullYear() + '-' + month + '-' + day;
    }
}
