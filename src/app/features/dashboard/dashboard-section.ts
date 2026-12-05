import { toSignal } from '@angular/core/rxjs-interop';
import { Observable, Subject, catchError, combineLatest, map, of, startWith, switchMap } from 'rxjs';

export function dashboardSection<T, F = undefined>(load: (filter: F) => Observable<T>, filters = of(undefined as F)) {
    const reload = new Subject<void>();
    const state = toSignal(combineLatest([filters, reload.pipe(startWith(undefined))]).pipe(
        switchMap(([filter]) => load(filter).pipe(
            map(data => ({ status: 'ready' as const, data })),
            catchError(() => of({ status: 'error' as const })),
            startWith({ status: 'loading' as const })
        ))
    ), { initialValue: { status: 'loading' as const } });

    return { state, retry: () => reload.next() };
}
