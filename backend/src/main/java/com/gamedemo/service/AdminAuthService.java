package com.gamedemo.service;

import com.gamedemo.model.Role;
import com.gamedemo.model.UserRecord;
import com.gamedemo.repository.UserRepository;
import io.quarkus.runtime.StartupEvent;
import jakarta.annotation.Priority;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Observes;
import jakarta.inject.Inject;
import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.jboss.logging.Logger;

import java.time.Instant;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * Site administrators sign in with e-mail + password. Passwords are never stored in plain text:
 * ADMIN_ACCOUNTS is "email|pbkdf2-hash,email|pbkdf2-hash,..." (made by scripts/admin_password.py).
 * The older single-account pair ADMIN_EMAIL / ADMIN_PASSWORD_HASH is still accepted.
 * Players never sign in: they leave their e-mail with the feedback form.
 */
@ApplicationScoped
public class AdminAuthService {

    private static final Logger LOG = Logger.getLogger(AdminAuthService.class);
    // A valid hash of a random value: verifying against it for unknown e-mails keeps the timing uniform.
    private static final String DUMMY_HASH = PasswordHasher.hash(UUID.randomUUID().toString().toCharArray(), 210_000);

    @ConfigProperty(name = "game.admin.accounts")
    Optional<String> accountsConfig;

    @ConfigProperty(name = "game.admin.email")
    Optional<String> legacyEmail;

    @ConfigProperty(name = "game.admin.password-hash")
    Optional<String> legacyHash;

    @Inject
    UserRepository users;

    private volatile Map<String, String> accounts = Map.of();

    /** Runs after the schema is created (DatabaseInitializer has the default priority). */
    void onStart(@Observes @Priority(5000) StartupEvent ev) {
        accounts = parse(accountsConfig.orElse(""), legacyEmail.orElse(""), legacyHash.orElse(""));
        if (accounts.isEmpty()) {
            LOG.warn("No admin accounts configured (ADMIN_ACCOUNTS): admin sign-in is disabled.");
        }
        for (String email : accounts.keySet()) {
            users.findByEmail(email).ifPresentOrElse(u -> {
                if (u.role() != Role.ADMIN) users.updateRole(u.id(), Role.ADMIN);
            }, () -> users.save(new UserRecord(UUID.randomUUID(), email, email.substring(0, email.indexOf('@')), null, Role.ADMIN, Instant.now())));
        }
        // Someone removed from the list loses admin rights; AdminResource re-checks the role in the DB on every call,
        // so their still-valid JWT no longer opens the admin API.
        for (UserRecord u : users.findAll()) {
            if (u.role() == Role.ADMIN && !accounts.containsKey(u.email())) {
                users.updateRole(u.id(), Role.USER);
                LOG.infof("Admin rights removed: %s", u.email());
            }
        }
        LOG.infof("Admin accounts: %s", String.join(", ", accounts.keySet()));
    }

    /** Pure parser, unit-tested. Malformed entries are skipped with a warning. */
    static Map<String, String> parse(String list, String singleEmail, String singleHash) {
        Map<String, String> out = new LinkedHashMap<>();
        for (String entry : list.split(",")) {
            String e = entry.trim();
            if (e.isEmpty()) continue;
            int bar = e.indexOf('|');
            String email = bar > 0 ? e.substring(0, bar).trim().toLowerCase(Locale.ROOT) : "";
            String hash = bar > 0 ? e.substring(bar + 1).trim() : "";
            if (email.contains("@") && PasswordHasher.isWellFormed(hash)) out.put(email, hash);
            else LOG.warnf("Ignoring malformed ADMIN_ACCOUNTS entry #%d", out.size() + 1);
        }
        String le = singleEmail.trim().toLowerCase(Locale.ROOT);
        if (le.contains("@") && PasswordHasher.isWellFormed(singleHash)) out.putIfAbsent(le, singleHash.trim());
        return Collections.unmodifiableMap(out);
    }

    public boolean configured() {
        return !accounts.isEmpty();
    }

    /** The admin user when e-mail and password match, otherwise empty. */
    public Optional<UserRecord> authenticate(String email, String password) {
        if (email == null || password == null) {
            PasswordHasher.verify("x".toCharArray(), DUMMY_HASH);
            return Optional.empty();
        }
        String key = email.trim().toLowerCase(Locale.ROOT);
        String hash = accounts.get(key);
        boolean passOk = PasswordHasher.verify(password.toCharArray(), hash != null ? hash : DUMMY_HASH);
        if (hash == null || !passOk) return Optional.empty();
        return users.findByEmail(key).filter(u -> u.role() == Role.ADMIN);
    }
}
