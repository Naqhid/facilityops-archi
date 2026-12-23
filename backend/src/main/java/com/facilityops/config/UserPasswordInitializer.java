package com.facilityops.config;

import com.facilityops.entity.AppUser;
import com.facilityops.repository.UserRepository;
import java.nio.charset.StandardCharsets;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * 03_sample_data.sql inserts users with a placeholder password hash. At startup, if
 * INITIAL_USER_PASSWORD is set, those users get a real BCrypt hash of that password.
 * Users that already have a real hash are never touched.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class UserPasswordInitializer implements ApplicationRunner {

    static final String PLACEHOLDER_HASH = "REPLACE_WITH_BCRYPT_HASH";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.bootstrap.initial-password:}")
    private String initialPassword;

    @Override
    public void run(ApplicationArguments args) {
        List<AppUser> pending = userRepository.findByPasswordHash(PLACEHOLDER_HASH);
        if (pending.isEmpty()) {
            return;
        }
        // BCrypt only uses the first 72 bytes, so longer passwords are rejected.
        if (initialPassword == null || initialPassword.length() < 8
                || initialPassword.getBytes(StandardCharsets.UTF_8).length > 72) {
            log.warn("{} user(s) still have the placeholder password. Set INITIAL_USER_PASSWORD "
                    + "(8 to 72 bytes) and restart to enable login.", pending.size());
            return;
        }
        String hash = passwordEncoder.encode(initialPassword);
        pending.forEach(user -> user.setPasswordHash(hash));
        userRepository.saveAll(pending);
        log.info("Initial password applied to {} user(s).", pending.size());
    }
}
