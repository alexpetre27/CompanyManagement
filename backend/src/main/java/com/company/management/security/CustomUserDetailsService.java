package com.company.management.security;

import com.company.management.users.model.User;
import com.company.management.users.repository.UserRepository;
import org.springframework.security.authentication.CredentialsExpiredException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    public CustomUserDetailsService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    /**
     * Used by the login flow: accepts either a username or an e-mail address.
     * E-mails are matched case-insensitively, consistent with registration's uniqueness check.
     */
    @Override
    public UserDetails loadUserByUsername(String identifier) throws UsernameNotFoundException {
        String value = identifier == null ? "" : identifier.trim();
        User user = (value.contains("@")
                ? userRepository.findByEmailIgnoreCase(value)
                : userRepository.findByUsername(value))
                .orElseThrow(() -> new UsernameNotFoundException("Invalid credentials"));
        return toUserDetails(user);
    }

    /**
     * Used by the JWT filter, whose tokens carry the user id. Tokens issued before the user's last
     * password change are refused, so changing the password signs out every other session.
     */
    public UserDetails loadUserForToken(Long id, Instant issuedAt) throws AuthenticationException {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new UsernameNotFoundException("User no longer exists"));
        if (issuedBeforePasswordChange(issuedAt, user.getPasswordChangedAt())) {
            throw new CredentialsExpiredException("Token was issued before the last password change");
        }
        return toUserDetails(user);
    }

    /**
     * JWT "iat" only has whole-second precision, so the change time is compared at that precision too:
     * a token issued in the same second as the change (the user signing in again right away) stays valid.
     */
    static boolean issuedBeforePasswordChange(Instant issuedAt, Instant passwordChangedAt) {
        if (passwordChangedAt == null) return false; // never changed (or legacy row)
        if (issuedAt == null) return true;
        return issuedAt.getEpochSecond() < passwordChangedAt.getEpochSecond();
    }

    private UserDetails toUserDetails(User user) {
        return org.springframework.security.core.userdetails.User.builder()
                .username(user.getUsername())
                .password(user.getPassword())
                .authorities(List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().toUpperCase())))
                .build();
    }
}
