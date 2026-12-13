package com.gamedemo.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import org.eclipse.microprofile.config.inject.ConfigProperty;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Iterator;
import java.util.Map;
import java.util.Set;

/**
 * The site's one game (game.json): {@code {"studio": {...}, "game": {...}}}. Plain JSON on purpose: changing the
 * site = editing one file, no code, no DB migration. Paths inside it are relative to the media base URL and are
 * resolved here; the newest GitHub Release (ReleaseSync) is laid over the downloads.
 */
@ApplicationScoped
public class CatalogService {

    /** JSON fields whose string value is a path to a media file. */
    private static final Set<String> PATH_FIELDS = Set.of("src", "file");

    @ConfigProperty(name = "game.catalog.location", defaultValue = "classpath:game.json")
    String location;

    @ConfigProperty(name = "game.media.base-url", defaultValue = "/media")
    String mediaBaseUrl;

    @Inject
    ObjectMapper mapper;

    @Inject
    ReleaseSync releases;

    private volatile long loadedStamp = Long.MIN_VALUE;
    private volatile JsonNode raw;

    /** Studio + game with every media path turned into a full URL and the newest release applied. Safe for browsers. */
    public JsonNode resolved() {
        ObjectNode copy = (ObjectNode) raw().deepCopy();
        copy.set("game", withRelease(copy.path("game")));
        return resolve(copy, mediaBaseUrl);
    }

    /** The game (paths NOT resolved), with the newest GitHub Release laid over the downloads. */
    public JsonNode game() {
        return withRelease(raw().path("game").deepCopy());
    }

    /** The game exactly as written in game.json (for {@link ReleaseSync}). */
    public JsonNode rawGame() {
        return raw().path("game");
    }

    /** The game's slug (stored with downloads and feedback). */
    public String slug() {
        return raw().path("game").path("slug").asText("game");
    }

    private JsonNode withRelease(JsonNode game) {
        JsonNode rel = game.path("release");
        if (game instanceof ObjectNode obj && rel.isObject() && releases != null)
            releases.latest(rel.path("repo").asText(""), rel.path("tagPrefix").asText("")).ifPresent(r -> ReleaseSync.apply(obj, r));
        return game;
    }

    public String url(String path) {
        return join(mediaBaseUrl, path);
    }

    private synchronized JsonNode raw() {
        try {
            if (location.startsWith("file:")) {
                Path file = Path.of(location.substring("file:".length()));
                long stamp = Files.getLastModifiedTime(file).toMillis();
                if (raw == null || stamp != loadedStamp) {          // hot-reload a mounted file
                    raw = check(mapper.readTree(Files.readAllBytes(file)));
                    loadedStamp = stamp;
                }
            } else if (raw == null) {
                String res = "/" + location.replace("classpath:", "");
                try (InputStream is = getClass().getResourceAsStream(res)) {
                    if (is == null) throw new IllegalStateException("Game file not found: " + res);
                    raw = check(mapper.readTree(is));
                }
            }
            return raw;
        } catch (IOException e) {
            throw new UncheckedIOException("Cannot read game file " + location, e);
        }
    }

    private JsonNode check(JsonNode root) {
        if (!root.path("game").isObject() || root.path("game").path("slug").asText("").isEmpty())
            throw new IllegalStateException("game.json needs a \"game\" object with a \"slug\" (" + location + ")");
        return root;
    }

    // ---- pure helpers (unit-tested in CatalogServiceTest) -------------------------------

    static String join(String base, String path) {
        if (path == null || path.isBlank()) return path;
        if (path.matches("^[a-zA-Z][a-zA-Z0-9+.-]*://.*") || path.startsWith("/")) return path; // already absolute
        String b = base == null ? "" : base.replaceAll("/+$", "");
        return b + "/" + path;
    }

    static JsonNode resolve(JsonNode node, String base) {
        if (node instanceof ObjectNode obj) {
            Iterator<Map.Entry<String, JsonNode>> it = obj.fields();
            while (it.hasNext()) {
                Map.Entry<String, JsonNode> e = it.next();
                if (PATH_FIELDS.contains(e.getKey()) && e.getValue().isTextual()) {
                    obj.put(e.getKey(), join(base, e.getValue().asText()));
                } else {
                    resolve(e.getValue(), base);
                }
            }
        } else if (node != null && node.isArray()) {
            node.forEach(child -> resolve(child, base));
        }
        return node;
    }
}
