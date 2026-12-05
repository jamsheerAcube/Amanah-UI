
import { DOCUMENT, inject } from '@angular/core';
import { environment } from '../../../environments/environment';

export function apiRequestPath(url: string): string | null {
    try {
        const document = inject(DOCUMENT);
        const baseUrl = document.baseURI;

        const apiUrl = new URL(environment.apiBaseUrl, baseUrl);
        const requestUrl = new URL(url, baseUrl);

        // Ignore requests to external domains.
        if (requestUrl.origin !== apiUrl.origin) {
            return null;
        }

        const apiPrefix = apiUrl.pathname.replace(/\/+$/, '');
        const requestPath = requestUrl.pathname;

        if (requestPath === apiPrefix) {
            return '/';
        }

        if (requestPath.startsWith(`${apiPrefix}/`)) {
            return requestPath.substring(apiPrefix.length);
        }

        return null;
    } catch {
        return null;
    }
}
