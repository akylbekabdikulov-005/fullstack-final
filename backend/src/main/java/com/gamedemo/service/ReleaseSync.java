package com.gamedemo.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import io.quarkus.runtime.ShutdownEvent;
import io.quarkus.runtime.StartupEvent;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Observes;
import jakarta.inject.Inject;
import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.jboss.logging.Logger;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicLong;

/**
 * Follows the newest GitHub Release of each game, so publishing a release is the whole deploy: no rebuild, no
 * catalog edit. The game opts in with {@code "release": {"repo": "owner/name", "tagPrefix": "v"}} in game.json and
 * each download names its file with {@code "asset": "-Windows-Setup.exe"} (a suffix of the asset name).
 * <p>
 * Every {@code game.release.refresh-seconds} the newest published (non-draft, non-prerelease) release whose tag starts
 * with the prefix is read; download URL, size, sha256 (GitHub's asset digest, else a {@code <asset>.sha256} file) and
 * version are laid over the game. Conditional requests (ETag) keep polling free of GitHub's rate limit; an optional
 * {@code GITHUB_TOKEN} raises it anyway. Until the first answer, and whenever GitHub fails, game.json values stand.
 */
@ApplicationScoped
public class ReleaseSync {

    private static final Logger LOG = Logger.getLogger(ReleaseSync.class);

    /** What the newest release offers: asset name -> (url, size, sha256), plus its version. */
    public record Asset(String name, String url, long size, String sha256) {}
    public record Release(String tag, String version, Instant published, Map<String, Asset> assets) {}

    @ConfigProperty(name = "game.release.enabled", defaultValue = "true") boolean enabled;
    @ConfigProperty(name = "game.release.refresh-seconds", defaultValue = "60") int refreshSeconds;
    @ConfigProperty(name = "game.release.api", defaultValue = "https://api.github.com") String api;
    @ConfigProperty(name = "game.release.token") Optional<String> token;

    @Inject ObjectMapper mapper;
    @Inject CatalogService catalog;

    private final Map<String, Release> latest = new ConcurrentHashMap<>();   // repo|prefix -> release
    private final Map<String, String> etags = new ConcurrentHashMap<>();
    private final Map<String, String> digests = new ConcurrentHashMap<>();   // asset url -> sha256 (from .sha256 files)
    private final AtomicLong lastManual = new AtomicLong();
    private ScheduledExecutorService timer;
    private HttpClient http;

    void start(@Observes StartupEvent e) {
        if (!enabled) return;
        http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(8)).followRedirects(HttpClient.Redirect.NORMAL).build();
        timer = Executors.newSingleThreadScheduledExecutor(r -> { Thread t = new Thread(r, "release-sync"); t.setDaemon(true); return t; });
        timer.scheduleWithFixedDelay(this::refreshQuietly, 2, Math.max(15, refreshSeconds), TimeUnit.SECONDS);
    }

    void stop(@Observes ShutdownEvent e) { if (timer != null) timer.shutdownNow(); }

    /** Ask for an immediate refresh (rate-limited to one per 20 s). Returns false when throttled or disabled. */
    public boolean requestRefresh() {
        if (timer == null) return false;
        long now = System.currentTimeMillis(), last = lastManual.get();
        if (now - last < 20_000 || !lastManual.compareAndSet(last, now)) return false;
        timer.execute(this::refreshQuietly);
        return true;
    }

    public Optional<Release> latest(String repo, String prefix) { return Optional.ofNullable(latest.get(repo + "|" + prefix)); }

    /** Current view for the status endpoint: repo|prefix -> tag. */
    public Map<String, String> tags() {
        Map<String, String> m = new LinkedHashMap<>();
        latest.forEach((k, v) -> m.put(k, v.tag()));
        return m;
    }

    private void refreshQuietly() {
        try {
            JsonNode rel = catalog.rawGame().path("release");
            String repo = rel.path("repo").asText(""), prefix = rel.path("tagPrefix").asText("");
            if (!repo.matches("[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+") || repo.equals("OWNER/REPO")) return; // not configured yet
            refresh(repo, prefix);
        } catch (RuntimeException ex) {
            LOG.warn("Release sync failed: " + ex.getMessage());
        }
    }

    private void refresh(String repo, String prefix) {
        String key = repo + "|" + prefix;
        try {
            var req = HttpRequest.newBuilder(URI.create(api + "/repos/" + repo + "/releases?per_page=15"))
                    .timeout(Duration.ofSeconds(15))
                    .header("Accept", "application/vnd.github+json")
                    .header("User-Agent", "game-site-template");
            token.filter(t -> !t.isBlank()).ifPresent(t -> req.header("Authorization", "Bearer " + t));
            String etag = etags.get(key);
            if (etag != null && latest.containsKey(key)) req.header("If-None-Match", etag);
            HttpResponse<String> res = http.send(req.build(), HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() == 304) return;
            if (res.statusCode() != 200) { LOG.warnf("GitHub releases %s: HTTP %d", repo, res.statusCode()); return; }
            Release r = pick(mapper.readTree(res.body()), prefix);
            if (r == null) return;
            r = withChecksums(r);
            Release before = latest.put(key, r);
            res.headers().firstValue("ETag").ifPresent(t -> etags.put(key, t));
            if (before == null || !before.tag().equals(r.tag()) || !before.assets().equals(r.assets()))
                LOG.infof("Release %s %s: %d assets", repo, r.tag(), r.assets().size());
        } catch (InterruptedException ie) {
            Thread.currentThread().interrupt();
        } catch (Exception ex) {
            LOG.warnf("GitHub releases %s: %s", repo, ex.getMessage());
        }
    }

    /** Fill missing sha256 from "<asset>.sha256" files (cached per URL; release files never change in place). */
    private Release withChecksums(Release r) {
        Map<String, Asset> out = new LinkedHashMap<>();
        for (Asset a : r.assets().values()) {
            String sha = a.sha256();
            if (sha == null && !a.name().endsWith(".sha256")) {
                Asset side = r.assets().get(a.name() + ".sha256");
                if (side != null) sha = digests.computeIfAbsent(side.url(), this::fetchSha);
                if (sha != null && sha.isEmpty()) { digests.remove(side.url()); sha = null; }
            }
            out.put(a.name(), new Asset(a.name(), a.url(), a.size(), sha));
        }
        return new Release(r.tag(), r.version(), r.published(), out);
    }

    private String fetchSha(String url) {
        try {
            var res = http.send(HttpRequest.newBuilder(URI.create(url)).timeout(Duration.ofSeconds(15)).header("User-Agent", "game-site-template").build(),
                    HttpResponse.BodyHandlers.ofString());
            String first = res.statusCode() == 200 ? res.body().trim().split("\\s+")[0].toLowerCase() : "";
            return first.matches("[0-9a-f]{64}") ? first : "";
        } catch (Exception ex) {
            return "";
        }
    }

    // ---- pure helpers (unit-tested in ReleaseSyncTest) -------------------------------

    /** Newest published release whose tag starts with the prefix (GitHub lists newest first). */
    static Release pick(JsonNode releases, String prefix) {
        Release best = null;
        for (JsonNode r : releases) {
            String tag = r.path("tag_name").asText("");
            if (r.path("draft").asBoolean() || r.path("prerelease").asBoolean() || !tag.startsWith(prefix)) continue;
            Instant at;
            try { at = Instant.parse(r.path("published_at").asText()); } catch (Exception e) { continue; }
            if (best != null && !at.isAfter(best.published())) continue;
            Map<String, Asset> assets = new LinkedHashMap<>();
            for (JsonNode a : r.path("assets")) {
                String name = a.path("name").asText(""), url = a.path("browser_download_url").asText("");
                if (name.isEmpty() || !url.startsWith("https://") || !"uploaded".equals(a.path("state").asText("uploaded"))) continue;
                String digest = a.path("digest").asText("");
                String sha = digest.startsWith("sha256:") ? digest.substring(7).toLowerCase() : null;
                assets.put(name, new Asset(name, url, a.path("size").asLong(), sha));
            }
            best = new Release(tag, tag.substring(prefix.length()).replaceFirst("^v", ""), at, assets);
        }
        return best;
    }

    /** Lay a release over one game (a copy of its catalog entry). Downloads whose asset is missing keep their values. */
    static void apply(ObjectNode game, Release r) {
        int matched = 0;
        for (JsonNode d : game.path("downloads")) {
            if (!(d instanceof ObjectNode dl)) continue;
            String suffix = dl.path("asset").asText("");
            if (suffix.isEmpty()) continue;
            Asset hit = null;
            for (Asset a : r.assets().values()) if (a.name().endsWith(suffix) && (hit == null || a.name().length() < hit.name().length())) hit = a;
            if (hit == null) continue;
            dl.put("file", hit.url());
            dl.put("version", r.version());
            if (hit.size() > 0) dl.put("sizeBytes", hit.size());
            if (hit.sha256() != null) dl.put("sha256", hit.sha256()); else dl.remove("sha256");
            matched++;
        }
        if (matched == 0) return;
        String template = game.path("release").path("statusTemplate").asText("");
        if (!template.isEmpty()) game.put("status", template.replace("{version}", r.version()));
        game.put("releaseTag", r.tag());
        game.put("releasedAt", r.published().toString());
    }
}
