package com.facilityops.dto.auth;

public record LoginResponse(String token, String tokenType, long expiresInSeconds, UserInfo user) {
}
