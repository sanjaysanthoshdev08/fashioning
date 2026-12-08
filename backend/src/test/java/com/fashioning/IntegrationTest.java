package com.fashioning;

import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

/** Base class: full application against a real PostgreSQL container, called through MockMvc. */
@SpringBootTest(properties = {
        // Fixed test-only key (Base64 of 32 bytes); real keys come from the environment.
        "app.jwt.secret=dGVzdC1vbmx5LWp3dC1zZWNyZXQtMzItYnl0ZXMtISE=",
        "app.cors.allowed-origins=http://localhost:5175",
        "app.cookie.secure=false"
})
@AutoConfigureMockMvc
@Import(TestcontainersConfig.class)
public abstract class IntegrationTest {

    @Autowired
    protected MockMvc mockMvc;

    /** A unique email per test, so tests never collide in the shared database. */
    protected static String uniqueEmail() {
        return "user-" + UUID.randomUUID() + "@example.com";
    }
}
