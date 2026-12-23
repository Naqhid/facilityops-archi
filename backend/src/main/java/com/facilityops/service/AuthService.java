package com.facilityops.service;

import com.facilityops.dto.auth.LoginRequest;
import com.facilityops.dto.auth.LoginResponse;
import com.facilityops.dto.auth.UserInfo;
import com.facilityops.entity.AppUser;
import com.facilityops.exception.ResourceNotFoundException;
import com.facilityops.repository.UserRepository;
import com.facilityops.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final JwtService jwtService;

    public LoginResponse login(LoginRequest request) {
        // Throws an AuthenticationException (HTTP 401) for a wrong password or a disabled account.
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.username(), request.password()));

        AppUser user = findByUsername(request.username());
        String token = jwtService.generateToken(user.getUsername(), user.getRole().name());
        return new LoginResponse(token, "Bearer", jwtService.expiresInSeconds(), UserInfo.from(user));
    }

    public UserInfo currentUser(String username) {
        return UserInfo.from(findByUsername(username));
    }

    private AppUser findByUsername(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User", username));
    }
}
