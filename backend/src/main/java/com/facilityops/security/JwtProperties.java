package com.facilityops.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Bound from app.jwt.* in application.yml (values come from environment variables). */
@ConfigurationProperties(prefix = "app.jwt")
public record JwtProperties(String secret, long expirationMinutes) {
}
