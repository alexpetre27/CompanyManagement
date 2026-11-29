package com.company.management.security;

import com.company.management.admin.service.ActivityTracker;
import com.company.management.users.model.User;
import com.company.management.users.repository.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import java.time.Instant;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class JwtAuthenticationFilterTest {

    private final JwtUtil jwtUtil = new JwtUtil("test-secret-that-is-long-enough-for-hs256!!", 60_000);
    private final UserRepository userRepository = mock(UserRepository.class);
    private final JwtAuthenticationFilter filter = new JwtAuthenticationFilter(
            jwtUtil, new CustomUserDetailsService(userRepository), new ActivityTracker());

    @AfterEach
    void clearContext() {
        SecurityContextHolder.clearContext();
    }

    private Authentication authenticate(String token) throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/users/me");
        request.addHeader("Authorization", "Bearer " + token);
        AtomicReference<Authentication> seen = new AtomicReference<>();
        filter.doFilter(request, new MockHttpServletResponse(), new MockFilterChain() {
            @Override
            public void doFilter(jakarta.servlet.ServletRequest req, jakarta.servlet.ServletResponse res) {
                seen.set(SecurityContextHolder.getContext().getAuthentication());
            }
        });
        SecurityContextHolder.clearContext();
        return seen.get();
    }

    private User alice() {
        User user = new User();
        user.setUsername("alice");
        user.setEmail("alice@example.com");
        user.setPassword("hash");
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        return user;
    }

    @Test
    void validTokenAuthenticates() throws Exception {
        alice();

        assertThat(authenticate(jwtUtil.generateToken(1L)).getName()).isEqualTo("alice");
    }

    @Test
    void tokenIssuedBeforePasswordChangeNoLongerAuthenticates() throws Exception {
        User alice = alice();
        String oldToken = jwtUtil.generateToken(1L);

        alice.setPasswordChangedAt(Instant.now().plusSeconds(2)); // the change happens after the token was issued

        assertThat(authenticate(oldToken)).isNull();
    }
}
