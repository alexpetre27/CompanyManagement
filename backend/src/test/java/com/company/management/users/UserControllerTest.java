package com.company.management.users;

import com.company.management.users.controller.UserController;
import com.company.management.users.service.UserService;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import java.util.List;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

class UserControllerTest {

    private final UserService userService = mock(UserService.class);
    private final UserController controller = new UserController(userService);

    @Test
    void directoryIsUnfilteredForAdmins() {
        controller.getAllUsers(new UsernamePasswordAuthenticationToken("boss", null,
                List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))));

        verify(userService).getUsersVisibleTo("boss", true);
    }

    @Test
    void directoryIsFilteredForRegularUsers() {
        controller.getAllUsers(new UsernamePasswordAuthenticationToken("alice", null,
                List.of(new SimpleGrantedAuthority("ROLE_USER"))));

        verify(userService).getUsersVisibleTo("alice", false);
    }
}
