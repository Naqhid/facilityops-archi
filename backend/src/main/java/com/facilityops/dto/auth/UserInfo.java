package com.facilityops.dto.auth;

import com.facilityops.entity.AppUser;

public record UserInfo(String username, String fullName, String email, String role) {

    public static UserInfo from(AppUser user) {
        return new UserInfo(user.getUsername(), user.getFullName(), user.getEmail(), user.getRole().name());
    }
}
