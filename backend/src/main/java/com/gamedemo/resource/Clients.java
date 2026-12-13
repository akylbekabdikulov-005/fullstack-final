package com.gamedemo.resource;

import io.vertx.core.http.HttpServerRequest;

final class Clients {
    private Clients() {}

    /**
     * Client IP. With TRUST_PROXY=true Quarkus has already applied X-Forwarded-For (set by nginx from the real
     * socket address, overwriting anything the client sent), so remoteAddress() is the visitor, not the proxy.
     */
    static String ip(HttpServerRequest request) {
        return request != null && request.remoteAddress() != null ? request.remoteAddress().host() : "unknown";
    }
}
