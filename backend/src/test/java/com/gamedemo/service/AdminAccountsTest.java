package com.gamedemo.service;

import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class AdminAccountsTest {
    private static final String H1 = PasswordHasher.hash("a".toCharArray(), 20_000);
    private static final String H2 = PasswordHasher.hash("b".toCharArray(), 20_000);

    @Test
    void parsesListAndLegacyPair() {
        Map<String, String> m = AdminAuthService.parse(" One@X.kz|" + H1 + " , bad-entry, two@x.kz|nothash ,", "three@x.kz", H2);
        assertEquals(Map.of("one@x.kz", H1, "three@x.kz", H2), m);
    }

    @Test
    void emptyConfigMeansNoAdmins() {
        assertTrue(AdminAuthService.parse("", "", "").isEmpty());
    }
}
