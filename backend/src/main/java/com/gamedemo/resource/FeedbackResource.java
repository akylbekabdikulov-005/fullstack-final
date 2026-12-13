package com.gamedemo.resource;

import com.gamedemo.dto.FeedbackRequest;
import com.gamedemo.model.FeedbackRecord;
import com.gamedemo.model.Role;
import com.gamedemo.model.UserRecord;
import com.gamedemo.repository.FeedbackRepository;
import com.gamedemo.repository.UserRepository;
import com.gamedemo.service.CatalogService;
import com.gamedemo.service.RateLimiter;
import io.vertx.core.http.HttpServerRequest;
import jakarta.annotation.security.PermitAll;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

/** Public feedback: no sign-in, the player leaves an e-mail. Damped by a honeypot and a per-IP limit. */
@Path("/api/v1/feedback")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class FeedbackResource {

    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]{1,64}@[^@\\s]{1,190}\\.[^@\\s]{2,63}$");
    private static final Set<String> REFERRALS = Set.of("Social Media", "Friend/Word of Mouth", "Streamer", "Other");
    private static final Set<String> PLATFORMS = Set.of("android", "windows", "macos", "other");

    @Inject FeedbackRepository feedbackRepository;
    @Inject UserRepository userRepository;
    @Inject CatalogService catalog;
    @Inject RateLimiter limiter;

    @POST
    @PermitAll
    public Response submit(FeedbackRequest req, @Context HttpServerRequest http) {
        if (req == null) return bad("Empty request");
        String ip = Clients.ip(http);

        // Honeypot filled in: pretend success, store nothing.
        if (req.website() != null && !req.website().isBlank()) {
            return Response.status(Response.Status.CREATED).entity(Map.of("ok", true)).build();
        }

        String email = req.email() == null ? "" : req.email().trim().toLowerCase();
        if (email.length() > 254 || !EMAIL.matcher(email).matches()) return bad("Please enter a valid e-mail.");
        String name = req.name() == null ? "" : req.name().trim();
        if (name.length() > 80) return bad("Name is too long (80 characters max).");
        if (req.rating() == null || req.rating() < 1 || req.rating() > 5) return bad("Rating must be 1 to 5.");
        String text = req.reviewText() == null ? "" : req.reviewText().trim();
        if (text.isEmpty()) return bad("Please write a few words.");
        if (text.length() > 2000) return bad("Feedback is too long (2000 characters max).");
        String referral = REFERRALS.contains(req.referralSource()) ? req.referralSource() : "Other";
        String game = catalog.slug(); // the site has one game
        String platform = req.platform() != null && PLATFORMS.contains(req.platform()) ? req.platform() : null;

        if (!limiter.tryAcquire("feedback:" + ip, 5, Duration.ofHours(1))) {
            return Response.status(429).entity(Map.of("message", "Too many submissions from your network. Try again later.")).build();
        }

        String displayName = name.isEmpty() ? email.substring(0, email.indexOf('@')) : name;
        UserRecord user = userRepository.findByEmail(email).orElseGet(() ->
                userRepository.save(new UserRecord(UUID.randomUUID(), email, displayName, null, Role.USER, Instant.now())));
        if (!name.isEmpty() && user.role() == Role.USER && !name.equals(user.name())) {
            user = userRepository.save(new UserRecord(user.id(), user.email(), name, user.googleId(), user.role(), user.createdAt()));
        }

        feedbackRepository.save(new FeedbackRecord(UUID.randomUUID(), user.id(), req.rating(), text, referral,
                game, platform, ip, Instant.now()));
        return Response.status(Response.Status.CREATED).entity(Map.of("ok", true)).build();
    }

    private static Response bad(String message) {
        return Response.status(Response.Status.BAD_REQUEST).entity(Map.of("message", message)).build();
    }
}
