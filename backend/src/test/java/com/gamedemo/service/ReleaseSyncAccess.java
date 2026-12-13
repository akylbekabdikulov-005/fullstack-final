package com.gamedemo.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ObjectNode;

/** Test bridge to ReleaseSync's package-private pure helpers. */
public final class ReleaseSyncAccess {
    private ReleaseSyncAccess() {}
    public static ReleaseSync.Release pick(JsonNode releases, String prefix) { return ReleaseSync.pick(releases, prefix); }
    public static void apply(ObjectNode game, ReleaseSync.Release r) { ReleaseSync.apply(game, r); }
}
