package com.gamedemo.resource;

import com.gamedemo.dto.AdminStatsResponse;
import com.gamedemo.dto.UserDTO;
import com.gamedemo.repository.DownloadRepository;
import com.gamedemo.repository.FeedbackRepository;
import com.gamedemo.repository.UserRepository;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.ForbiddenException;
import jakarta.ws.rs.core.Response;
import com.gamedemo.model.Role;
import org.eclipse.microprofile.jwt.JsonWebToken;
import java.util.UUID;

import java.util.LinkedHashMap;
import java.util.Map;

@Path("/api/v1/admin")
@Produces(MediaType.APPLICATION_JSON)
@RolesAllowed("ADMIN")
public class AdminResource {

    @Inject DownloadRepository downloads;
    @Inject FeedbackRepository feedback;
    @Inject UserRepository users;
    @Inject JsonWebToken jwt;

    /** The token's ADMIN group is not enough: the account must still be an admin in the database. */
    private void requireCurrentAdmin() {
        UUID id;
        try {
            id = UUID.fromString(jwt.getSubject());
        } catch (RuntimeException e) {
            throw new ForbiddenException();
        }
        if (users.findById(id).map(u -> u.role() != Role.ADMIN).orElse(true)) throw new ForbiddenException();
    }

    @GET
    @Path("/stats")
    public Response stats() {
        requireCurrentAdmin();
        Map<String, Long> referrals = new LinkedHashMap<>();
        for (String k : new String[]{"Social Media", "Friend/Word of Mouth", "Streamer", "Other"}) referrals.put(k, 0L);
        referrals.putAll(feedback.countByReferral());

        return Response.ok(new AdminStatsResponse(
                downloads.count(),
                feedback.count(),
                Math.round(feedback.averageRating() * 10.0) / 10.0,
                downloads.daily(14),
                referrals,
                downloads.countByPlatform(),
                downloads.findRecentEvents(50),
                feedback.findRecent(100)
        )).build();
    }

    @GET
    @Path("/users")
    public Response users() {
        requireCurrentAdmin();
        return Response.ok(users.findAll().stream().map(UserDTO::fromRecord).toList()).build();
    }
}
