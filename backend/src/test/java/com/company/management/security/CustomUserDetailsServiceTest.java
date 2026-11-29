package com.company.management.security;

import com.company.management.users.model.User;
import com.company.management.users.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.CredentialsExpiredException;
import org.springframework.security.core.userdetails.UsernameNotFoundException;

import java.time.Instant;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

class CustomUserDetailsServiceTest {

    private final UserRepository userRepository = mock(UserRepository.class);
    private final CustomUserDetailsService service = new CustomUserDetailsService(userRepository);

    private static User user() {
        User user = new User();
        user.setUsername("alice");
        user.setEmail("alice@example.com");
        user.setPassword("hash");
        user.setRole("ADMIN");
        return user;
    }

    @Test
    void emailLoginIsCaseInsensitive() {
        when(userRepository.findByEmailIgnoreCase("Alice@Example.com")).thenReturn(Optional.of(user()));

        var details = service.loadUserByUsername("  Alice@Example.com ");

        assertThat(details.getUsername()).isEqualTo("alice");
        assertThat(details.getAuthorities()).extracting("authority").containsExactly("ROLE_ADMIN");
    }

    @Test
    void usernameLoginUsesUsernameLookup() {
        when(userRepository.findByUsername("alice")).thenReturn(Optional.of(user()));

        assertThat(service.loadUserByUsername("alice").getUsername()).isEqualTo("alice");
        verify(userRepository, never()).findByEmailIgnoreCase(any());
    }

    @Test
    void unknownUserGivesGenericError() {
        when(userRepository.findByUsername("ghost")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.loadUserByUsername("ghost"))
                .isInstanceOf(UsernameNotFoundException.class)
                .hasMessage("Invalid credentials");
    }

    // --- C-5: tokens issued before a password change are revoked ---

    @Test
    void tokenIssuedBeforePasswordChangeIsRejected() {
        User user = user();
        user.setPasswordChangedAt(Instant.parse("2026-01-01T10:00:05.300Z"));
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));

        assertThatThrownBy(() -> service.loadUserForToken(1L, Instant.parse("2026-01-01T10:00:04Z")))
                .isInstanceOf(CredentialsExpiredException.class);
    }

    @Test
    void tokenIssuedInTheSameSecondOrLaterIsAccepted() {
        User user = user();
        // iat has whole-second precision: a login right after the change gets iat 10:00:05.
        user.setPasswordChangedAt(Instant.parse("2026-01-01T10:00:05.300Z"));
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));

        assertThat(service.loadUserForToken(1L, Instant.parse("2026-01-01T10:00:05Z")).getUsername()).isEqualTo("alice");
        assertThat(service.loadUserForToken(1L, Instant.parse("2026-01-01T11:00:00Z")).getUsername()).isEqualTo("alice");
    }

    @Test
    void usersWhoNeverChangedTheirPasswordKeepTheirTokens() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(user()));

        assertThat(service.loadUserForToken(1L, Instant.parse("2020-01-01T00:00:00Z")).getUsername()).isEqualTo("alice");
    }

    @Test
    void tokenForDeletedUserIsRejected() {
        when(userRepository.findById(9L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.loadUserForToken(9L, Instant.now()))
                .isInstanceOf(UsernameNotFoundException.class);
    }
}
