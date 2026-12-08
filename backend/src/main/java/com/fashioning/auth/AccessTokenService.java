package com.fashioning.auth;

import java.time.Instant;
import java.util.List;

import com.fashioning.config.AppProperties;
import com.fashioning.user.User;

import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

/** Issues short-lived JWT access tokens. */
@Service
public class AccessTokenService {

    private final JwtEncoder encoder;
    private final AppProperties.Jwt jwtProperties;

    public AccessTokenService(JwtEncoder encoder, AppProperties properties) {
        this.encoder = encoder;
        this.jwtProperties = properties.jwt();
    }

    public String issue(User user) {
        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(jwtProperties.issuer())
                .subject(user.id().toString())
                .issuedAt(now)
                .expiresAt(now.plus(jwtProperties.accessTokenTtl()))
                .claim("roles", List.of(user.role().name()))
                .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }

    public long ttlSeconds() {
        return jwtProperties.accessTokenTtl().toSeconds();
    }
}
