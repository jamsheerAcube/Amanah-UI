
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { FeeType, FeeTypeRequest } from '../models/fee-types.model';

@Injectable({
    providedIn: 'root'
})
export class FeeTypesService {

    private readonly http = inject(HttpClient);
    private readonly endpoint = `${environment.apiBaseUrl}/feetypes`;

    getAll(): Observable<FeeType[]> {
        return this.http.get<FeeType[]>(this.endpoint);
    }

    getById(id: number): Observable<FeeType> {
        return this.http.get<FeeType>(`${this.endpoint}/${id}`);
    }

    create(feeType: FeeTypeRequest): Observable<any> {
        return this.http.post(this.endpoint, feeType);
    }

    update(id: number, feeType: FeeTypeRequest): Observable<any> {
        return this.http.put(`${this.endpoint}/${id}`, feeType);
    }

    delete(id: number): Observable<any> {
        return this.http.delete(`${this.endpoint}/${id}`);
    }
}
