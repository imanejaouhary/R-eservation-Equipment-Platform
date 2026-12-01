package com.agri.user.config;

import com.agri.user.entity.Role;
import com.agri.user.entity.User;
import com.agri.user.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class AdminInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AdminInitializer(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) throws Exception {
        if (userRepository.count() == 0) {
            String envPwd = System.getenv("ADMIN_PASSWORD");
            String rawPassword = (envPwd != null && !envPwd.isBlank()) ? envPwd : "admin123";
            User admin = User.builder()
                    .username("admin")
                    .email("admin@agriloc.fr")
                    .firstName("Admin")
                    .lastName("User")
                    .role(Role.ADMIN)
                    .password(passwordEncoder.encode(rawPassword))
                    .emailVerified(true)
                    .build();
            userRepository.save(admin);
        }
    }
}
