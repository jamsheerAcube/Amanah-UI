export function normalizeMenuPath(value: string | null | undefined): string | undefined {
    const path = value?.trim();
    if (!path || !/^\/[\w-]+(?:\/[\w-]+)*\/?$/.test(path)) return undefined;
    const route = path.replace(/\/$/, '');
    return route === '/home' || route.startsWith('/home/') ? route : `/home${route}`;
}
