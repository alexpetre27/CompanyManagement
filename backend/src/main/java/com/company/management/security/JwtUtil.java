package com.company.management.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;

/**
 * Issues and parses the backend access tokens.
 * The subject is the user's numeric id, so renaming a user or changing their
 * e-mail does not invalidate tokens that are already in circulation.
 */
@Component
public class JwtUtil {

    private static final int MIN_SECRET_BYTES = 32;

    private final SecretKey key;
    private final long expirationMs;

    public JwtUtil(
            @Value("${jwt.secret:}") String secret,
            @Value("${jwt.expiration-ms:86400000}") long expirationMs
    ) {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < MIN_SECRET_BYTES) {
            throw new IllegalStateException(
                    "JWT_SECRET must be set and be at least " + MIN_SECRET_BYTES + " bytes long");
        }
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.expirationMs = expirationMs;
    }

    public String generateToken(Long userId) {
        Date now = new Date();
        return Jwts.builder()
                .subject(String.valueOf(userId))
                .issuedAt(now)
                .expiration(new Date(now.getTime() + expirationMs))
                .signWith(key)
                .compact();
    }

    /** What the JWT filter needs from a token. {@code issuedAt} has whole-second precision (JWT "iat"). */
    public record TokenClaims(Long userId, Instant issuedAt) {}

    /** @return the token's user id and issue time; throws if the token is invalid or expired. */
    public TokenClaims parseToken(String token) {
        Claims claims = Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();
        Date issuedAt = claims.getIssuedAt();
        return new TokenClaims(Long.valueOf(claims.getSubject()), issuedAt != null ? issuedAt.toInstant() : null);
    }

    /** @return the user id stored in the token; throws if the token is invalid or expired. */
    public Long extractUserId(String token) {
        return parseToken(token).userId();
    }

    public long getExpirationMs() {
        return expirationMs;
    }
}
