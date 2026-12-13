package com.gamedemo.resource;

import com.fasterxml.jackson.databind.JsonNode;
import com.gamedemo.model.DownloadRecord;
import com.gamedemo.repository.DownloadRepository;
import com.gamedemo.service.CatalogService;
import com.gamedemo.service.RateLimiter;
import io.vertx.core.http.HttpServerRequest;
import jakarta.annotation.security.PermitAll;
import jakarta.inject.Inject;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.Response;
import org.jboss.logging.Logger;

import java.net.URI;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

/**
 * GET /api/v1/download/{build} -> 302 to the file in the external storage (GitHub Releases).
 * The backend never stores or streams game files: it records the click and redirects.
 * {build} is the "id" of an entry in the game's "downloads" list in game.json (e.g. windows, macos-arm64).
 */
@Path("/api/v1/download")
@PermitAll
public class DownloadResource {

    private static final Logger LOG = Logger.getLogger(DownloadResource.class);

    @Inject DownloadRepository downloads;
    @Inject CatalogService catalog;
    @Inject RateLimiter limiter;

    @GET
    @Path("/{build}")
    public Response download(@PathParam("build") String build, @Context HttpServerRequest request) {
        String game = catalog.slug();
        JsonNode entry = null;
        for (JsonNode d : catalog.game().path("downloads")) {
            if (build.equals(d.path("id").asText())) entry = d;
        }
        if (entry == null || !entry.path("file").isTextual() || entry.path("file").asText().isBlank()) {
            return Response.status(Response.Status.NOT_FOUND).entity("No such build").build();
        }
        String url = catalog.url(entry.path("file").asText());
        boolean localApk = url.matches("^/downloads/[A-Za-z0-9._-]+\\.apk$");
        if (!url.startsWith("https://") && !localApk) {
            LOG.errorf("Refusing non-https download URL for %s/%s", game, build);
            return Response.serverError().build();
        }

        String ip = Clients.ip(request);
        // Count at most 20 clicks per IP per hour (download managers retry and split requests); still redirect.
        if (limiter.tryAcquire("download:" + ip, 20, Duration.ofHours(1))) {
            try {
                downloads.save(new DownloadRecord(UUID.randomUUID(), null, Instant.now(), ip, game, build));
            } catch (RuntimeException e) {
                LOG.warn("Could not record download (redirecting anyway)", e); // statistics must never block a download
            }
        }
        return Response.status(Response.Status.FOUND).location(URI.create(url))
                .header("Cache-Control", "no-store").build();
    }
}
