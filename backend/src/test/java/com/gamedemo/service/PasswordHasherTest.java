package com.gamedemo.service;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class PasswordHasherTest {

    /** Made by scripts/admin_password.py's algorithm (Python hashlib) for "Correct-Horse-9". */
    private static final String PYTHON_HASH = "pbkdf2-sha256:210000:MDEyMzQ1Njc4OWFiY2RlZg==:WWcO84l4sJslTaNj2Nc6nEHXGPjfnP/hqtJCw8gSCXE=";

    @Test
    void verifiesHashMadeByThePythonScript() {
        assertTrue(PasswordHasher.isWellFormed(PYTHON_HASH));
        assertTrue(PasswordHasher.verify("Correct-Horse-9".toCharArray(), PYTHON_HASH));
        assertFalse(PasswordHasher.verify("correct-horse-9".toCharArray(), PYTHON_HASH));
    }

    @Test
    void roundTripAndMalformed() {
        String h = PasswordHasher.hash("s3cret".toCharArray(), 20_000);
        assertTrue(PasswordHasher.verify("s3cret".toCharArray(), h));
        assertFalse(PasswordHasher.verify("s3cre".toCharArray(), h));
        assertFalse(PasswordHasher.verify("x".toCharArray(), "plain-text-password"));
        assertFalse(PasswordHasher.verify("x".toCharArray(), "pbkdf2-sha256:1:AA==:AA=="));
        assertFalse(PasswordHasher.isWellFormed(""));
    }
}
