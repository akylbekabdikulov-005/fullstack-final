package com.gamedemo.db;

import io.quarkus.runtime.StartupEvent;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Observes;
import jakarta.inject.Inject;
import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.jboss.logging.Logger;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.Objects;

@ApplicationScoped
public class DatabaseInitializer {

    private static final Logger LOG = Logger.getLogger(DatabaseInitializer.class);

    private final NamedParameterTemplate template;

    @ConfigProperty(name = "game.db.seed", defaultValue = "false")
    boolean seed;

    @Inject
    public DatabaseInitializer(NamedParameterTemplate template) {
        this.template = Objects.requireNonNull(template, "NamedParameterTemplate cannot be null");
    }

    // Any failure here propagates and aborts startup: a backend running on a
    // half-initialised schema is worse than one that refuses to start.
    void onStart(@Observes StartupEvent ev) {
        run("/schema.sql");
        if (seed) {
            LOG.warn("game.db.seed=true: loading DEMO seed data (never enable in production)");
            run("/seed.sql");
        }
    }

    private void run(String resource) {
        try (InputStream is = getClass().getResourceAsStream(resource)) {
            if (is == null) {
                throw new IllegalStateException("Missing classpath resource " + resource
                        + " (native build: check quarkus.native.resources.includes)");
            }
            template.execute(new String(is.readAllBytes(), StandardCharsets.UTF_8));
            LOG.infof("Executed %s", resource);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
