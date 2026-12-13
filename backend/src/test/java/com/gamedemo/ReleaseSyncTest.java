package com.gamedemo;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.gamedemo.service.ReleaseSyncAccess;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class ReleaseSyncTest {

    private static final ObjectMapper M = new ObjectMapper();

    private static final String RELEASES = """
        [
          {"tag_name":"hf-0.15.0-rc","draft":false,"prerelease":true,"published_at":"2026-11-20T10:00:00Z","assets":[]},
          {"tag_name":"hf-0.14.0","draft":false,"prerelease":false,"published_at":"2026-11-19T10:00:00Z","assets":[
            {"name":"MY-GAME-0.14.0-Windows-Setup.exe","state":"uploaded","size":40975360,
             "browser_download_url":"https://github.com/o/r/releases/download/hf-0.14.0/MY-GAME-0.14.0-Windows-Setup.exe",
             "digest":"sha256:1999D1BB439EAD66336C59BB747C7E50AB5472B84F8869AF6B59444BC18EFF31"},
            {"name":"MY-GAME-0.14.0-Windows-x64.zip","state":"uploaded","size":68491018,
             "browser_download_url":"https://github.com/o/r/releases/download/hf-0.14.0/MY-GAME-0.14.0-Windows-x64.zip"},
            {"name":"MY-GAME-0.14.0-Windows-x64.zip.sha256","state":"uploaded","size":103,
             "browser_download_url":"https://github.com/o/r/releases/download/hf-0.14.0/MY-GAME-0.14.0-Windows-x64.zip.sha256"}
          ]},
          {"tag_name":"hf-0.13.0","draft":false,"prerelease":false,"published_at":"2026-11-18T10:00:00Z","assets":[]},
          {"tag_name":"tools-1","draft":false,"prerelease":false,"published_at":"2026-11-21T10:00:00Z","assets":[]},
          {"tag_name":"hf-0.16.0","draft":true,"prerelease":false,"published_at":"2026-11-22T10:00:00Z","assets":[]}
        ]""";

    private static final String GAME = """
        {"slug":"g","status":"Free demo 0.13.0",
         "release":{"repo":"o/r","tagPrefix":"hf-","statusTemplate":"Free demo {version}"},
         "downloads":[
          {"id":"windows-setup","asset":"-Windows-Setup.exe","file":"old","version":"0.13.0","sizeBytes":1,"sha256":"old"},
          {"id":"windows","asset":"-Windows-x64.zip","file":"old","version":"0.13.0","sizeBytes":1,"sha256":"old"},
          {"id":"macos-arm64","asset":"-macOS-AppleSilicon.zip","file":"keep","version":"0.13.0","sizeBytes":1,"sha256":"keep"}
         ]}""";

    @Test
    void picksNewestPublishedReleaseWithThePrefix() throws Exception {
        var r = ReleaseSyncAccess.pick(M.readTree(RELEASES), "hf-");
        assertNotNull(r);
        assertEquals("hf-0.14.0", r.tag(), "pre-releases, drafts and other tags are ignored");
        assertEquals("0.14.0", r.version());
        assertEquals(3, r.assets().size());
        assertEquals("1999d1bb439ead66336c59bb747c7e50ab5472b84f8869af6b59444bc18eff31",
                r.assets().get("MY-GAME-0.14.0-Windows-Setup.exe").sha256(), "GitHub digest, lower-cased");
    }

    @Test
    void releaseReplacesMatchingDownloadsAndStatus() throws Exception {
        var r = ReleaseSyncAccess.pick(M.readTree(RELEASES), "hf-");
        ObjectNode game = (ObjectNode) M.readTree(GAME);
        ReleaseSyncAccess.apply(game, r);
        JsonNode setup = game.path("downloads").get(0), zip = game.path("downloads").get(1), mac = game.path("downloads").get(2);
        assertTrue(setup.path("file").asText().endsWith("/hf-0.14.0/MY-GAME-0.14.0-Windows-Setup.exe"));
        assertEquals("0.14.0", setup.path("version").asText());
        assertEquals(40975360, setup.path("sizeBytes").asLong());
        assertTrue(zip.path("file").asText().endsWith("-Windows-x64.zip"), "suffix match prefers the zip, not its .sha256");
        assertFalse(zip.has("sha256"), "no digest yet: the stale checksum is dropped, never shown for a new file");
        assertEquals("keep", mac.path("file").asText(), "a platform missing from the release keeps its last build");
        assertEquals("Free demo 0.14.0", game.path("status").asText());
        assertEquals("hf-0.14.0", game.path("releaseTag").asText());
    }

    @Test
    void noMatchingReleaseLeavesTheCatalogAlone() throws Exception {
        assertNull(ReleaseSyncAccess.pick(M.readTree("[]"), "hf-"));
        var other = ReleaseSyncAccess.pick(M.readTree(RELEASES), "tools-");
        ObjectNode game = (ObjectNode) M.readTree(GAME);
        ReleaseSyncAccess.apply(game, other);
        assertEquals("Free demo 0.13.0", game.path("status").asText());
        assertEquals("old", game.path("downloads").get(0).path("file").asText());
    }
}
