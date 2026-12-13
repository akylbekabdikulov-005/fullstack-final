package com.gamedemo.dto;

import io.quarkus.runtime.annotations.RegisterForReflection;

/**
 * Public feedback form. No account: the player leaves an e-mail (and optionally a name), which is stored
 * in the users table so repeat feedback from the same address is grouped. {@code website} is a honeypot:
 * the form hides it from people, bots fill it in.
 */
@RegisterForReflection
public record FeedbackRequest(
        String email,
        String name,
        Integer rating,
        String reviewText,
        String referralSource,
        String platform,
        String website
) {}
