package com.gamedemo.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** Plain unit test (no Quarkus boot, no DB): the media URL resolution is the part that must not regress. */
class CatalogServiceTest {

    @Test
    void joinResolvesRelativePathsAgainstBase() {
        assertEquals("https://cdn.example.com/a/b.webp", CatalogService.join("https://cdn.example.com/", "a/b.webp"));
        assertEquals("/media/a.webp", CatalogService.join("/media", "a.webp"));
        assertEquals("https://other.host/x.zip", CatalogService.join("https://cdn.example.com", "https://other.host/x.zip"));
        assertEquals("/abs/x.png", CatalogService.join("https://cdn.example.com", "/abs/x.png"));
    }

    @Test
    void resolveRewritesOnlySrcAndFileFields() throws Exception {
        JsonNode in = new ObjectMapper().readTree("""
            {"game":{"slug":"g","title":"src","cover":{"src":"g/c.webp"},
              "videos":[{"type":"youtube","id":"abc"},{"type":"file","src":"g/t.mp4","poster":{"src":"g/p.webp"}}],
              "download":{"file":"g/1.0/g.zip","sha256":"ff"}}}""");
        JsonNode out = CatalogService.resolve(in, "https://cdn.example.com");
        JsonNode g = out.path("game");
        assertEquals("https://cdn.example.com/g/c.webp", g.path("cover").path("src").asText());
        assertEquals("https://cdn.example.com/g/t.mp4", g.path("videos").get(1).path("src").asText());
        assertEquals("https://cdn.example.com/g/p.webp", g.path("videos").get(1).path("poster").path("src").asText());
        assertEquals("https://cdn.example.com/g/1.0/g.zip", g.path("download").path("file").asText());
        assertEquals("src", g.path("title").asText());   // text values are untouched
        assertEquals("abc", g.path("videos").get(0).path("id").asText());
    }
}
