package com.gamedemo.resource;

import com.gamedemo.dto.AdminLoginRequest;
import com.gamedemo.dto.AuthResponse;
import com.gamedemo.dto.UserDTO;
import com.gamedemo.repository.UserRepository;
import com.gamedemo.service.AdminAuthService;
import com.gamedemo.service.RateLimiter;
import com.gamedemo.service.TokenService;
import io.quarkus.security.Authenticated;
import io.vertx.core.http.HttpServerRequest;
import jakarta.annotation.security.PermitAll;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.eclipse.microprofile.jwt.JsonWebToken;

import java.time.Duration;
import java.util.Map;
import java.util.UUID;

@Path("/api/v1/auth")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class AuthResource {

    @Inject AdminAuthService adminAuth;
    @Inject TokenService tokenService;
    @Inject UserRepository userRepository;
    @Inject RateLimiter limiter;
    @Inject JsonWebToken jwt;

    /** Admin sign-in (e-mail + password). 5 attempts per 15 minutes per IP. */
    @POST
    @Path("/admin")
    @PermitAll
    public Response adminLogin(AdminLoginRequest body, @Context HttpServerRequest request) {
        String ip = Clients.ip(request);
        if (!limiter.tryAcquire("admin-login:" + ip, 5, Duration.ofMinutes(15))) {
            return Response.status(429).entity(Map.of("message", "Too many attempts. Try again in 15 minutes.")).build();
        }
        if (body == null) {
            return Response.status(Response.Status.BAD_REQUEST).entity(Map.of("message", "Missing e-mail or password")).build();
        }
        return adminAuth.authenticate(body.email(), body.password())
                .map(user -> Response.ok(new AuthResponse(tokenService.generateToken(user), UserDTO.fromRecord(user))).build())
                .orElseGet(() -> Response.status(Response.Status.UNAUTHORIZED)
                        .entity(Map.of("message", "Wrong e-mail or password")).build());
    }

    @GET
    @Path("/me")
    @Authenticated
    public Response me() {
        UUID id;
        try {
            id = UUID.fromString(jwt.getSubject());
        } catch (RuntimeException e) {
            return Response.status(Response.Status.UNAUTHORIZED).build();
        }
        return userRepository.findById(id)
                .map(user -> Response.ok(UserDTO.fromRecord(user)).build())
                .orElseGet(() -> Response.status(Response.Status.UNAUTHORIZED).build());
    }
}
