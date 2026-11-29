package com.company.management.auth.service;

import com.company.management.auth.dto.AuthDTOs.LoginRequestDTO;
import com.company.management.auth.dto.AuthDTOs.LoginResponseDTO;
import com.company.management.auth.dto.AuthDTOs.SocialLoginRequestDTO;
import com.company.management.common.exception.ConflictException;
import com.company.management.common.exception.TooManyRequestsException;
import com.company.management.security.JwtUtil;
import com.company.management.users.model.AuthProvider;
import com.company.management.users.model.User;
import com.company.management.users.repository.UserRepository;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.InternalAuthenticationServiceException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.Locale;
import java.util.Optional;

@Service
public class AuthService {

    public static final String TOO_MANY_ATTEMPTS_MESSAGE =
            "Too many failed login attempts. Try again in a few minutes.";
    public static final String LOCAL_ACCOUNT_EXISTS_MESSAGE =
            "An account with this email already exists. Sign in with your username and password.";

    private static final SecureRandom RANDOM = new SecureRandom();

    private final AuthenticationManager authenticationManager;
    private final JwtUtil jwtUtil;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final LoginAttemptService loginAttemptService;

    public AuthService(AuthenticationManager authenticationManager,
                       JwtUtil jwtUtil,
                       UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       LoginAttemptService loginAttemptService) {
        this.authenticationManager = authenticationManager;
        this.jwtUtil = jwtUtil;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.loginAttemptService = loginAttemptService;
    }

    /** Login from a caller whose client address is unknown (direct API use, tests). */
    public LoginResponseDTO login(LoginRequestDTO dto) {
        return login(dto, null);
    }

    /**
     * @param clientSource the end user's address as forwarded by the trusted frontend server, or null.
     *                     Failures are limited per account and source, and per account overall
     *                     (see {@link LoginAttemptService}).
     */
    public LoginResponseDTO login(LoginRequestDTO dto, String clientSource) {
        String identifier = dto.identifier();
        String account = accountKey(identifier);
        long retryAfter = loginAttemptService.secondsUntilUnblocked(account, clientSource);
        if (retryAfter > 0) {
            throw new TooManyRequestsException(TOO_MANY_ATTEMPTS_MESSAGE, retryAfter);
        }

        Authentication authentication;
        try {
            authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(identifier, dto.password()));
        } catch (AuthenticationException ex) {
            // A failing user lookup (e.g. database down) is not a wrong password.
            if (!(ex instanceof InternalAuthenticationServiceException)) {
                loginAttemptService.recordFailure(account, clientSource);
            }
            throw ex;
        }
        loginAttemptService.recordSuccess(account, clientSource);

        User user = userRepository.findByUsername(authentication.getName())
                .orElseThrow(() -> new BadCredentialsException("Invalid credentials"));
        return toResponse(user);
    }

    /**
     * The rate-limit key for a login identifier: the user's id when it names an existing account, so that
     * the username and the e-mail address of one account share a single failure budget. Unknown
     * identifiers are keyed by their normalized text.
     */
    private String accountKey(String identifier) {
        String value = identifier == null ? "" : identifier.trim();
        Optional<User> user;
        try {
            user = value.contains("@")
                    ? userRepository.findByEmailIgnoreCase(value)
                    : userRepository.findFirstByUsernameIgnoreCaseOrderByIdAsc(value);
        } catch (RuntimeException ex) {
            // Database trouble: fall back to the identifier; authentication will report the outage.
            user = Optional.empty();
        }
        return user.map(u -> "user:" + u.getId())
                .orElseGet(() -> "name:" + value.toLowerCase(Locale.ROOT));
    }

    /**
     * Caller (AuthController) has already verified that the request comes from the trusted frontend.
     * Only accounts that were created by Google sign-in may be entered this way: otherwise anyone who
     * registers a Google account for someone else's address (or pre-registers a password account for a
     * victim's address) could take over or share the account.
     */
    @Transactional
    public LoginResponseDTO socialLogin(SocialLoginRequestDTO dto) {
        String email = dto.email().trim().toLowerCase(Locale.ROOT);
        User user = userRepository.findByEmailIgnoreCase(email)
                .map(existing -> {
                    if (!existing.isGoogleAccount()) {
                        throw new ConflictException(LOCAL_ACCOUNT_EXISTS_MESSAGE);
                    }
                    if (dto.avatar() != null && !dto.avatar().equals(existing.getAvatar())) {
                        existing.setAvatar(dto.avatar());
                    }
                    return existing;
                })
                .orElseGet(() -> createSocialUser(email, dto));

        return toResponse(userRepository.save(user));
    }

    private User createSocialUser(String email, SocialLoginRequestDTO dto) {
        User user = new User();
        user.setEmail(email);
        user.setUsername(uniqueUsername(dto.username() != null && !dto.username().isBlank()
                ? dto.username()
                : email.substring(0, email.indexOf('@'))));
        user.setAvatar(dto.avatar());
        user.setRole("USER");
        user.setAuthProvider(AuthProvider.GOOGLE);
        // Social accounts never log in with a password; store an unguessable random one.
        byte[] randomPassword = new byte[32];
        RANDOM.nextBytes(randomPassword);
        user.setPassword(passwordEncoder.encode(Base64.getEncoder().encodeToString(randomPassword)));
        return user;
    }

    /** Google display names may contain spaces or collide with existing usernames (in any letter case). */
    private String uniqueUsername(String desired) {
        String base = desired.trim().toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9._-]+", "_");
        if (base.length() < 3) base = "user_" + base;
        if (base.length() > 40) base = base.substring(0, 40);
        String candidate = base;
        int suffix = 1;
        while (userRepository.existsByUsernameIgnoreCase(candidate)) {
            candidate = base + "_" + suffix++;
        }
        return candidate;
    }

    private LoginResponseDTO toResponse(User user) {
        return new LoginResponseDTO(
                jwtUtil.generateToken(user.getId()),
                jwtUtil.getExpirationMs(),
                user.getUsername(),
                user.getEmail(),
                user.getRole(),
                user.getAvatar()
        );
    }
}
