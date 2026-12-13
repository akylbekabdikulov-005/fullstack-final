package com.gamedemo.resource;

import com.fasterxml.jackson.databind.JsonNode;
import com.gamedemo.service.CatalogService;
import com.gamedemo.service.ReleaseSync;
import jakarta.ws.rs.POST;
import jakarta.annotation.security.PermitAll;
import jakarta.inject.Inject;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import java.util.Map;

@Path("/api/v1")
@Produces(MediaType.APPLICATION_JSON)
@PermitAll
public class CatalogResource {

    @Inject
    CatalogService catalog;

    @Inject
    ReleaseSync releases;

    /** Which GitHub Release each game currently follows. */
    @GET
    @Path("/release")
    public Response release() {
        return Response.ok(Map.of("following", releases.tags())).header("Cache-Control", "no-store").build();
    }

    /**
     * Pick up a just-published GitHub Release now instead of within a minute (also usable as a GitHub webhook URL).
     * Harmless and public: it only re-reads public release data, at most once per 20 s.
     */
    @POST
    @Path("/release/refresh")
    public Response refresh() {
        boolean started = releases.requestRefresh();
        return Response.status(started ? 202 : 429).entity(Map.of("refreshing", started)).header("Cache-Control", "no-store").build();
    }

    /** The studio and its one game, media paths already resolved to full URLs. */
    @GET
    @Path("/game")
    public Response game() {
        JsonNode body = catalog.resolved();
        return Response.ok(body).header("Cache-Control", "public, max-age=15").build();
    }

    /** Liveness for deploy scripts and the proxy. */
    @GET
    @Path("/health")
    public Response health() {
        catalog.resolved(); // fails loudly if the catalog cannot be read
        return Response.ok(Map.of("status", "ok")).header("Cache-Control", "no-store").build();
    }
}
