
package com.agri.user.service;

import com.agri.user.dto.AgencyProfileDTO;
import com.agri.user.dto.LoginRequest;
import com.agri.user.dto.RoleUpdateRequest;
import com.agri.user.dto.UserDTO;
import com.agri.user.entity.AgencyProfile;
import com.agri.user.entity.AgencyVerificationStatus;
import com.agri.user.entity.EmailVerificationToken;
import com.agri.user.entity.Role;
import com.agri.user.entity.User;
import com.agri.user.repository.AgencyProfileRepository;
import com.agri.user.repository.UserRepository;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class UserService {

    private static final Logger log = LoggerFactory.getLogger(UserService.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;
    private final AgencyProfileRepository agencyProfileRepository;
    private final AgencyProfileService agencyProfileService;

    public UserService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       EmailService emailService,
                       AgencyProfileRepository agencyProfileRepository,
                       AgencyProfileService agencyProfileService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailService = emailService;
        this.agencyProfileRepository = agencyProfileRepository;
        this.agencyProfileService = agencyProfileService;
    }

    // ─── AUTHENTICATE / LOGIN ─────────────────────────────────────────────

    public UserDTO authenticate(LoginRequest request) {
        String identifier = request.getUsername().trim();

        User user = userRepository.findByUsernameIgnoreCase(identifier)
                .or(() -> userRepository.findByEmailIgnoreCase(identifier))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Email ou mot de passe incorrect"));

        if (!passwordEncoder.matches(
                request.getPassword(), user.getPassword())) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Email ou mot de passe incorrect");
        }

        if (!user.isEmailVerified()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Veuillez vérifier votre adresse email avant de vous connecter.");
        }

        return mapToDTO(user);
    }

    // ─── READ ─────────────────────────────────────────────────────────────

    public List<UserDTO> getAllUsers() {
        List<User> users = userRepository.findAll();
        List<Long> agencyIds = users.stream()
                .filter(u -> u.getRole() == Role.AGENCY)
                .map(User::getId)
                .collect(Collectors.toList());

        Map<Long, AgencyVerificationStatus> agencyStatuses = agencyIds.isEmpty()
                ? Map.of()
                : agencyProfileRepository.findByUserIdIn(agencyIds).stream()
                        .collect(Collectors.toMap(
                                p -> p.getUser().getId(),
                                p -> p.getVerificationStatus() != null
                                        ? p.getVerificationStatus()
                                        : AgencyVerificationStatus.PENDING,
                                (a, b) -> a
                        ));

        return users.stream()
                .map(user -> mapToDTO(
                        user,
                        user.getRole() == Role.AGENCY
                                ? agencyStatuses.getOrDefault(user.getId(), AgencyVerificationStatus.PENDING)
                                : null
                ))
                .collect(Collectors.toList());
    }

    public UserDTO getUserById(Long id) {
        return mapToDTO(findOrThrow(id));
    }

    // ─── CREATE ───────────────────────────────────────────────────────────

    @Transactional(rollbackFor = Exception.class)
    public UserDTO createUser(UserDTO userDTO) {

        if (userDTO.getPassword() == null
                || userDTO.getPassword().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Password is required");
        }

        if (userRepository.existsByUsername(userDTO.getUsername())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Username already exists");
        }

        if (userRepository.existsByEmail(userDTO.getEmail())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Email already exists");
        }

        // Public registration cannot create ADMIN accounts
        if (userDTO.getRole() == Role.ADMIN) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot assign ADMIN role on public registration");
        }

        // Assign only USER or AGENCY roles
        Role roleToAssign = (userDTO.getRole() == Role.AGENCY)
                ? Role.AGENCY
                : Role.USER;

        User user = User.builder()
                .username(userDTO.getUsername())
                .email(userDTO.getEmail())
                .firstName(userDTO.getFirstName())
                .lastName(userDTO.getLastName())
                .role(roleToAssign)
                .password(passwordEncoder.encode(userDTO.getPassword()))
                .emailVerified(false)
                .build();

        User savedUser = userRepository.save(user);

        AgencyProfileDTO createdAgencyProfile = null;
        if (savedUser.getRole() == Role.AGENCY) {
            createdAgencyProfile = agencyProfileService.createInitialAgencyProfile(
                    savedUser, userDTO.getAgencyProfile());
        }

        EmailVerificationToken verificationToken = EmailVerificationToken.create(savedUser, 24);
        emailService.saveToken(verificationToken);

        // Ne pas masquer les erreurs SMTP : en cas d'échec, @Transactional annule la création
        // et l'erreur explicite remonte au client.
        emailService.sendVerificationEmail(savedUser, verificationToken.getToken());

        UserDTO result = mapToDTO(savedUser, createdAgencyProfile != null ? AgencyVerificationStatus.PENDING : null);
        result.setAgencyProfile(createdAgencyProfile);
        return result;
    }

    // ─── UPDATE ───────────────────────────────────────────────────────────

    public boolean isUsernameAvailable(String username, Long excludeUserId) {
        if (username == null || username.isBlank()) {
            return false;
        }
        return userRepository.findByUsernameIgnoreCase(username.trim())
                .map(found -> excludeUserId != null && found.getId().equals(excludeUserId))
                .orElse(true);
    }

    public UserDTO updateUser(Long id, UserDTO userDTO) {
        User existingUser = findOrThrow(id);

        if (userDTO.getUsername() != null
                && !userDTO.getUsername().equals(existingUser.getUsername())
                && userRepository.existsByUsername(userDTO.getUsername())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Username already exists");
        }

        if (userDTO.getEmail() != null
                && !userDTO.getEmail().equals(existingUser.getEmail())
                && userRepository.existsByEmail(userDTO.getEmail())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Email already exists");
        }

        if (userDTO.getUsername() != null) {
            existingUser.setUsername(userDTO.getUsername());
        }

        if (userDTO.getEmail() != null) {
            existingUser.setEmail(userDTO.getEmail());
        }

        if (userDTO.getFirstName() != null) {
            existingUser.setFirstName(userDTO.getFirstName());
        }

        if (userDTO.getLastName() != null) {
            existingUser.setLastName(userDTO.getLastName());
        }

        if (userDTO.getPhone() != null) {
            String trimmedPhone = userDTO.getPhone().trim();
            existingUser.setPhone(trimmedPhone.isEmpty() ? null : trimmedPhone);
        }

        if (userDTO.getAddress() != null) {
            String trimmedAddress = userDTO.getAddress().trim();
            existingUser.setAddress(trimmedAddress.isEmpty() ? null : trimmedAddress);
        }

        if (userDTO.getPassword() != null
                && !userDTO.getPassword().isBlank()) {
            existingUser.setPassword(
                    passwordEncoder.encode(userDTO.getPassword()));
        }

        return mapToDTO(userRepository.save(existingUser));
    }

    // ─── ROLE UPDATE ──────────────────────────────────────────────────────

    @Transactional
    public UserDTO updateRole(Long id, RoleUpdateRequest request) {
        User user = findOrThrow(id);
        user.setRole(request.getRole());

        User saved = userRepository.save(user);
        if (saved.getRole() == Role.AGENCY && agencyProfileRepository.findByUserId(saved.getId()).isEmpty()) {
            agencyProfileRepository.save(AgencyProfile.builder()
                    .user(saved)
                    .verificationStatus(AgencyVerificationStatus.PENDING)
                    .build());
        }

        return mapToDTO(saved);
    }

    // ─── DELETE ───────────────────────────────────────────────────────────

    @Transactional
    public void deleteUser(Long id) {
        if (!userRepository.existsById(id)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "User not found with id: " + id);
        }

        agencyProfileRepository.findByUserId(id).ifPresent(agencyProfileRepository::delete);
        userRepository.deleteById(id);
    }

    // ─── HELPERS ──────────────────────────────────────────────────────────

    public User save(User user) {
        return userRepository.save(user);
    }

    public Optional<User> findByEmail(String email) {
        if (email == null) {
            return Optional.empty();
        }
        return userRepository.findByEmailIgnoreCase(email.trim());
    }

    private User findOrThrow(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found with id: " + id));
    }

    public UserDTO mapToDTO(User user) {
        AgencyVerificationStatus agencyStatus = null;
        if (user.getRole() == Role.AGENCY && user.getId() != null) {
            agencyStatus = agencyProfileRepository.findByUserId(user.getId())
                    .map(AgencyProfile::getVerificationStatus)
                    .orElse(AgencyVerificationStatus.PENDING);
        }
        return mapToDTO(user, agencyStatus);
    }

    private UserDTO mapToDTO(User user, AgencyVerificationStatus agencyStatus) {
        return UserDTO.builder()
                .id(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .phone(user.getPhone())
                .address(user.getAddress())
                .role(user.getRole())
                .emailVerified(user.isEmailVerified())
                .agencyVerificationStatus(agencyStatus)
                .build();
    }
}
