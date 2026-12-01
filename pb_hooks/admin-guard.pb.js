/// <reference path="../pb_data/types.d.ts" />

// Blokir akses Admin UI (/_/) dan API superuser saat diakses lewat Cloudflare Tunnel / domain publik
routerUse((e) => {
    const path = e.request.url.path || "";
    const isAdminRoute =
        path === "/_" ||
        path.startsWith("/_/") ||
        path.startsWith("/api/collections/_superusers");

    if (!isAdminRoute) {
        return e.next();
    }

    const h = e.request.header;
    const hasProxyHeader = Boolean(
        h.get("Cf-Connecting-Ip") ||
        h.get("Cf-Ray") ||
        h.get("X-Forwarded-For") ||
        h.get("X-Forwarded-Host") ||
        h.get("Forwarded")
    );

    const hostOnly = (e.request.host || "").split(":")[0].toLowerCase();
    const isLocalHost =
        hostOnly === "localhost" ||
        hostOnly === "127.0.0.1" ||
        hostOnly === "::1" ||
        hostOnly.startsWith("192.168.") ||
        hostOnly.startsWith("10.");

    if (hasProxyHeader || !isLocalHost) {
        return e.notFoundError("Not found.", null);
    }

    return e.next();
});
