package com.company.management.auth;

import com.company.management.auth.dto.AuthDTOs.LoginRequestDTO;
import com.company.management.auth.dto.AuthDTOs.LoginResponseDTO;
import com.company.management.auth.dto.AuthDTOs.SocialLoginRequestDTO;
import com.company.management.auth.service.AuthService;
import com.company.management.auth.service.LoginAttemptService;
import com.company.management.common.exception.ConflictException;
import com.company.management.common.exception.TooManyRequestsException;
import com.company.management.security.JwtUtil;
import com.company.management.users.model.AuthProvider;
import com.company.management.users.model.User;
import com.company.management.users.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class AuthServiceTest {

    private final AuthenticationManager authenticationManager = mock(AuthenticationManager.class);
    private final UserRepository userRepository = mock(UserRepository.class);
    private final JwtUtil jwtUtil = new JwtUtil("test-secret-that-is-long-enough-for-hs256!!", 60_000);
    private AuthService authService;
    private User alice;

    @BeforeEach
    void setUp() {
        authService = new AuthService(authenticationManager, jwtUtil, userRepository,
                new BCryptPasswordEncoder(4), new LoginAttemptService());
        alice = new User();
        ReflectionTestUtils.setField(alice, "id", 7L);
        alice.setUsername("alice");
        alice.setEmail("alice@example.com");
        alice.setPassword("hash");
        when(userRepository.findByUsername("alice")).thenReturn(Optional.of(alice));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    private void passwordIsWrong() {
        reset(authenticationManager);
        when(authenticationManager.authenticate(any())).thenThrow(new BadCredentialsException("bad"));
    }

    private void passwordIsCorrect() {
        reset(authenticationManager);
        when(authenticationManager.authenticate(any()))
                .thenReturn(new UsernamePasswordAuthenticationToken("alice", null, List.of()));
    }

    private void failLogin(String identifier, int times) {
        passwordIsWrong();
        for (int i = 0; i < times; i++) {
            assertThatThrownBy(() -> authService.login(new LoginRequestDTO(identifier, "wrong")))
                    .isInstanceOf(BadCredentialsException.class);
        }
    }

    // --- C-4: login rate limiting ---

    @Test
    void sixthAttemptAfterFiveFailuresIsRateLimitedWithoutCheckingThePassword() {
        failLogin("alice", 5);
        passwordIsCorrect();

        // The same identifier in another letter case / with spaces is the same identifier.
        assertThatThrownBy(() -> authService.login(new LoginRequestDTO("  ALICE ", "right")))
                .isInstanceOf(TooManyRequestsException.class)
                .hasMessage("Too many failed login attempts. Try again in a few minutes.")
                .satisfies(ex -> assertThat(((TooManyRequestsException) ex).getRetryAfterSeconds()).isPositive());
        verify(authenticationManager, never()).authenticate(any());
    }

    @Test
    void usernameAndEmailOfOneAccountShareOneFailureBudget() {
        when(userRepository.findFirstByUsernameIgnoreCaseOrderByIdAsc("alice")).thenReturn(Optional.of(alice));
        when(userRepository.findByEmailIgnoreCase("alice@example.com")).thenReturn(Optional.of(alice));
        failLogin("alice", 3);
        failLogin("alice@example.com", 2);
        passwordIsCorrect();

        assertThatThrownBy(() -> authService.login(new LoginRequestDTO("alice", "right")))
                .isInstanceOf(TooManyRequestsException.class);
    }

    @Test
    void failuresFromAnotherClientDoNotBlockTheUsersOwnClient() {
        passwordIsWrong();
        for (int i = 0; i < 5; i++) {
            assertThatThrownBy(() -> authService.login(new LoginRequestDTO("alice", "wrong"), "198.51.100.9"))
                    .isInstanceOf(BadCredentialsException.class);
        }
        passwordIsCorrect();

        assertThat(authService.login(new LoginRequestDTO("alice", "right"), "203.0.113.7").username()).isEqualTo("alice");
    }

    @Test
    void otherIdentifiersAreNotAffected() {
        failLogin("mallory", 5);
        passwordIsCorrect();

        assertThat(authService.login(new LoginRequestDTO("alice", "right")).username()).isEqualTo("alice");
    }

    @Test
    void successfulLoginClearsTheFailureCount() {
        failLogin("alice", 4);
        passwordIsCorrect();
        authService.login(new LoginRequestDTO("alice", "right"));

        failLogin("alice", 4); // would be the 5th..8th failure without the reset
        passwordIsCorrect();
        assertThat(authService.login(new LoginRequestDTO("alice", "right")).username()).isEqualTo("alice");
    }

    // --- C-2: social login only enters accounts created by Google sign-in ---

    @Test
    void socialLoginIntoExistingPasswordAccountIsAConflict() {
        alice.setAuthProvider(AuthProvider.LOCAL);
        when(userRepository.findByEmailIgnoreCase("alice@example.com")).thenReturn(Optional.of(alice));

        assertThatThrownBy(() -> authService.socialLogin(new SocialLoginRequestDTO("Alice@Example.com", "Alice", null)))
                .isInstanceOf(ConflictException.class)
                .hasMessage("An account with this email already exists. Sign in with your username and password.");
        verify(userRepository, never()).save(any());
    }

    @Test
    void legacyAccountWithoutProviderIsTreatedAsPasswordAccount() {
        when(userRepository.findByEmailIgnoreCase("alice@example.com")).thenReturn(Optional.of(alice));

        assertThat(alice.getAuthProvider()).isEqualTo(AuthProvider.LOCAL);
        assertThatThrownBy(() -> authService.socialLogin(new SocialLoginRequestDTO("alice@example.com", null, null)))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void socialLoginIntoGoogleAccountSucceeds() {
        alice.setAuthProvider(AuthProvider.GOOGLE);
        when(userRepository.findByEmailIgnoreCase("alice@example.com")).thenReturn(Optional.of(alice));

        LoginResponseDTO response = authService.socialLogin(
                new SocialLoginRequestDTO("alice@example.com", null, "https://img.example.com/a.png"));

        assertThat(response.username()).isEqualTo("alice");
        assertThat(jwtUtil.extractUserId(response.token())).isEqualTo(7L);
        assertThat(alice.getAvatar()).isEqualTo("https://img.example.com/a.png");
    }

    @Test
    void socialLoginCreatesGoogleAccountWithCaseInsensitiveUniqueUsername() {
        when(userRepository.findByEmailIgnoreCase("new@example.com")).thenReturn(Optional.empty());
        when(userRepository.existsByUsernameIgnoreCase("new_person")).thenReturn(true);

        authService.socialLogin(new SocialLoginRequestDTO("  New@Example.com ", "New Person", null));

        ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(saved.capture());
        assertThat(saved.getValue().getAuthProvider()).isEqualTo(AuthProvider.GOOGLE);
        assertThat(saved.getValue().getEmail()).isEqualTo("new@example.com");
        assertThat(saved.getValue().getUsername()).isEqualTo("new_person_1");
    }
}
