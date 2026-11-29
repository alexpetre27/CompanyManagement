package com.company.management.auth.controller;

import com.company.management.auth.dto.AuthDTOs.LoginRequestDTO;
import com.company.management.auth.dto.AuthDTOs.LoginResponseDTO;
import com.company.management.auth.dto.AuthDTOs.SocialLoginRequestDTO;
import com.company.management.auth.service.AuthService;
import com.company.management.users.dto.UserDTOs.UserCreateRequestDTO;
import com.company.management.users.dto.UserDTOs.UserResponseDTO;
import com.company.management.users.service.UserService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    static final String INTERNAL_SECRET_HEADER = "X-Internal-Secret";
    /** The end user's address, forwarded by the Next.js server; only trusted with the internal secret. */
    static final String CLIENT_IP_HEADER = "X-Client-IP";
    private static final Pattern IP_ADDRESS = Pattern.compile("^[0-9A-Fa-f:.]{2,45}$");

    private final AuthService authService;
    private final UserService userService;
    private final byte[] internalApiSecret;

    public AuthController(AuthService authService,
                          UserService userService,
                          @Value("${app.internal-api-secret:}") String internalApiSecret) {
        this.authService = authService;
        this.userService = userService;
        this.internalApiSecret = internalApiSecret.getBytes(StandardCharsets.UTF_8);
    }

    /**
     * Every browser login arrives from the Next.js server, so the TCP peer is always the same. That server
     * forwards the browser's address in {@value #CLIENT_IP_HEADER} together with the shared secret; without
     * a valid secret the header is ignored and the call is rate-limited as a direct API call.
     */
    @PostMapping("/login")
    public ResponseEntity<LoginResponseDTO> login(
            @Valid @RequestBody LoginRequestDTO dto,
            @RequestHeader(value = INTERNAL_SECRET_HEADER, required = false) String providedSecret,
            @RequestHeader(value = CLIENT_IP_HEADER, required = false) String clientIp) {
        String source = isTrustedCaller(providedSecret) && clientIp != null && IP_ADDRESS.matcher(clientIp.trim()).matches()
                ? clientIp.trim()
                : null;
        return ResponseEntity.ok(authService.login(dto, source));
    }

    @PostMapping("/register")
    public ResponseEntity<UserResponseDTO> register(@Valid @RequestBody UserCreateRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(userService.registerNewUser(dto));
    }

    /**
     * Exchanges an identity already verified by the Next.js server (Google OAuth) for a backend token.
     * The caller must present the shared INTERNAL_API_SECRET; otherwise anyone could log in as
     * any user just by knowing their e-mail address.
     */
    @PostMapping("/social")
    public ResponseEntity<LoginResponseDTO> socialLogin(
            @RequestHeader(value = INTERNAL_SECRET_HEADER, required = false) String providedSecret,
            @Valid @RequestBody SocialLoginRequestDTO dto) {
        if (!isTrustedCaller(providedSecret)) {
            throw new AccessDeniedException("Social login is only available to the trusted frontend server");
        }
        return ResponseEntity.ok(authService.socialLogin(dto));
    }

    private boolean isTrustedCaller(String providedSecret) {
        if (internalApiSecret.length == 0 || providedSecret == null) {
            return false;
        }
        return MessageDigest.isEqual(internalApiSecret, providedSecret.getBytes(StandardCharsets.UTF_8));
    }
}
