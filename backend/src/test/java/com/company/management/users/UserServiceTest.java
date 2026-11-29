package com.company.management.users;

import com.company.management.common.exception.BadRequestException;
import com.company.management.common.exception.ConflictException;
import com.company.management.projects.model.Microservice;
import com.company.management.projects.repository.MicroserviceRepository;
import com.company.management.tasks.repository.TaskRepository;
import com.company.management.users.dto.UserDTOs.ChangePasswordDTO;
import com.company.management.users.dto.UserDTOs.UserCreateRequestDTO;
import com.company.management.users.dto.UserDTOs.UserResponseDTO;
import com.company.management.users.dto.UserDTOs.UserUpdateRequestDTO;
import com.company.management.users.model.AuthProvider;
import com.company.management.users.model.User;
import com.company.management.users.repository.UserRepository;
import com.company.management.users.service.UserService;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

class UserServiceTest {

    @TempDir
    Path uploadDir;

    private UserRepository userRepository;
    private TaskRepository taskRepository;
    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder(4);
    private UserService userService;
    private User alice;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        taskRepository = mock(TaskRepository.class);
        userService = new UserService(userRepository, mock(MicroserviceRepository.class), taskRepository,
                passwordEncoder, uploadDir.toString());

        alice = new User();
        alice.setUsername("alice");
        alice.setEmail("alice@example.com");
        alice.setPassword(passwordEncoder.encode("secret1"));
        when(userRepository.findByUsername("alice")).thenReturn(Optional.of(alice));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    void registerRejectsDuplicateEmailWithConflict() {
        when(userRepository.existsByEmailIgnoreCase("Alice@Example.com")).thenReturn(true);

        assertThatThrownBy(() -> userService.registerNewUser(
                new UserCreateRequestDTO("newuser", "Alice@Example.com", "password1")))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void registeredUsersAlwaysGetTheUserRole() {
        UserResponseDTO result = userService.registerNewUser(new UserCreateRequestDTO("newuser", "n@example.com", "password1"));

        assertThat(result.role()).isEqualTo("USER");
    }

    @Test
    void changePasswordWithWrongCurrentPasswordIsABadRequest() {
        assertThatThrownBy(() -> userService.changePassword("alice", new ChangePasswordDTO("wrong", "newpass1")))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void changePasswordStoresANewHash() {
        userService.changePassword("alice", new ChangePasswordDTO("secret1", "newpass1"));

        assertThat(passwordEncoder.matches("newpass1", alice.getPassword())).isTrue();
    }

    @Test
    void updateProfileRejectsTakenUsername() {
        when(userRepository.existsByUsernameIgnoreCaseAndIdNot(eq("bob"), any())).thenReturn(true);

        assertThatThrownBy(() -> userService.updateProfile("alice", new UserUpdateRequestDTO("bob", null)))
                .isInstanceOf(ConflictException.class);
    }

    // --- C-6: trimming, case-insensitive usernames, blank e-mail ---

    @Test
    void registerRejectsUsernameDifferingOnlyInCase() {
        when(userRepository.existsByUsernameIgnoreCase("Admin")).thenReturn(true);

        assertThatThrownBy(() -> userService.registerNewUser(new UserCreateRequestDTO("Admin", "a@example.com", "password1")))
                .isInstanceOf(ConflictException.class)
                .hasMessage("Username is already taken");
    }

    @Test
    void renameRejectsUsernameDifferingOnlyInCase() {
        when(userRepository.existsByUsernameIgnoreCaseAndIdNot(eq("ADMIN"), any())).thenReturn(true);

        assertThatThrownBy(() -> userService.updateProfile("alice", new UserUpdateRequestDTO("ADMIN", null)))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void userMayChangeTheLetterCaseOfTheirOwnName() {
        userService.updateProfile("alice", new UserUpdateRequestDTO("Alice", null));

        assertThat(alice.getUsername()).isEqualTo("Alice");
    }

    @Test
    void blankEmailIsABadRequest() {
        assertThatThrownBy(() -> userService.updateProfile("alice", new UserUpdateRequestDTO(null, "   ")))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("Email cannot be empty");
        assertThat(alice.getEmail()).isEqualTo("alice@example.com");
    }

    @Test
    void requestDtosAreTrimmedBeforeValidation() {
        try (ValidatorFactory factory = Validation.buildDefaultValidatorFactory()) {
            Validator validator = factory.getValidator();

            UserUpdateRequestDTO update = new UserUpdateRequestDTO("  ab  ", "  bob@example.com ");
            assertThat(update.username()).isEqualTo("ab");
            assertThat(update.email()).isEqualTo("bob@example.com");
            assertThat(validator.validate(update)).extracting(v -> v.getPropertyPath().toString()).containsExactly("username");

            UserCreateRequestDTO create = new UserCreateRequestDTO("   ", " x@example.com ", "password1");
            assertThat(validator.validate(create)).extracting(v -> v.getPropertyPath().toString()).contains("username");
            assertThat(create.email()).isEqualTo("x@example.com");
        }
    }

    // --- C-2: Google accounts keep their e-mail ---

    @Test
    void googleAccountCannotChangeItsEmail() {
        alice.setAuthProvider(AuthProvider.GOOGLE);

        assertThatThrownBy(() -> userService.updateProfile("alice", new UserUpdateRequestDTO(null, "other@example.com")))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("The email of a Google account cannot be changed");
        verifyNoInteractions(taskRepository);
    }

    @Test
    void googleAccountMaySendItsUnchangedEmailAlongWithANewUsername() {
        alice.setAuthProvider(AuthProvider.GOOGLE);

        UserResponseDTO result = userService.updateProfile("alice", new UserUpdateRequestDTO("alice2", "ALICE@example.com"));

        assertThat(result.username()).isEqualTo("alice2");
        assertThat(result.email()).isEqualTo("alice@example.com");
        assertThat(result.authProvider()).isEqualTo("GOOGLE");
    }

    @Test
    void responseReportsLocalProviderForRegisteredAndLegacyUsers() {
        assertThat(userService.getUserProfile("alice").authProvider()).isEqualTo("LOCAL"); // legacy row: null column

        UserResponseDTO registered = userService.registerNewUser(new UserCreateRequestDTO("newuser", "n@example.com", "password1"));
        assertThat(registered.authProvider()).isEqualTo("LOCAL");
    }

    // --- C-5: password change revokes older tokens ---

    @Test
    void changePasswordRecordsWhenItHappened() {
        Instant before = Instant.now();

        userService.changePassword("alice", new ChangePasswordDTO("secret1", "newpass1"));

        assertThat(alice.getPasswordChangedAt()).isBetween(before, Instant.now());
    }

    // --- C-7: user directory ---

    @Test
    void adminSeesAllUsers() {
        User bob = user("bob");
        when(userRepository.findAll()).thenReturn(List.of(alice, bob));

        assertThat(userService.getUsersVisibleTo("alice", true)).extracting(UserResponseDTO::username)
                .containsExactly("alice", "bob");
    }

    @Test
    void unassignedUserOnlySeesThemselves() {
        assertThat(userService.getUsersVisibleTo("alice", false)).extracting(UserResponseDTO::username)
                .containsExactly("alice");
        verify(userRepository, never()).findAll();
    }

    @Test
    void assignedUserSeesTheirProjectTeam() {
        Microservice project = new Microservice();
        project.setId(3L);
        project.setName("Apollo");
        alice.setProject(project);
        User bob = user("bob");
        bob.setProject(project);
        when(userRepository.findByProject_Id(3L)).thenReturn(List.of(alice, bob));

        assertThat(userService.getUsersVisibleTo("alice", false)).extracting(UserResponseDTO::username)
                .containsExactly("alice", "bob");
        verify(userRepository, never()).findAll();
    }

    private static User user(String name) {
        User user = new User();
        user.setUsername(name);
        user.setEmail(name + "@example.com");
        user.setPassword("hash");
        return user;
    }

    @Test
    void changingEmailKeepsTasksAttached() {
        userService.updateProfile("alice", new UserUpdateRequestDTO(null, "alice@new.example.com"));

        verify(taskRepository).reassignOwner("alice@example.com", "alice@new.example.com");
        assertThat(alice.getEmail()).isEqualTo("alice@new.example.com");
    }

    @Test
    void avatarUploadRejectsNonImages() {
        MockMultipartFile html = new MockMultipartFile("file", "avatar.png", "image/png",
                "<html><script>alert(1)</script></html>".getBytes(StandardCharsets.UTF_8));

        assertThatThrownBy(() -> userService.uploadAvatar("alice", html))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void avatarUploadStoresPngUnderGeneratedName() throws Exception {
        byte[] png = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0};
        MockMultipartFile file = new MockMultipartFile("file", "../../etc/evil.html", "text/html", png);

        String url = userService.uploadAvatar("alice", file);

        assertThat(url).startsWith("/uploads/avatar-").endsWith(".png");
        try (var files = Files.list(uploadDir)) {
            assertThat(files.count()).isEqualTo(1);
        }
    }

    // --- C-6: the old avatar file is only removed once the transaction has committed ---

    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0};

    @Test
    void oldAvatarIsDeletedOnlyAfterCommit() throws Exception {
        Files.write(uploadDir.resolve("old.png"), PNG);
        alice.setAvatar("/uploads/old.png");

        TransactionSynchronizationManager.initSynchronization();
        try {
            String url = userService.uploadAvatar("alice", new MockMultipartFile("file", "a.png", "image/png", PNG));
            assertThat(Files.exists(uploadDir.resolve("old.png"))).isTrue(); // not committed yet

            TransactionSynchronizationManager.getSynchronizations()
                    .forEach(s -> s.afterCompletion(TransactionSynchronization.STATUS_COMMITTED));

            assertThat(Files.exists(uploadDir.resolve("old.png"))).isFalse();
            assertThat(Files.exists(uploadDir.resolve(url.substring("/uploads/".length())))).isTrue();
        } finally {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test
    void rollbackKeepsTheOldAvatarAndRemovesTheNewFile() throws Exception {
        Files.write(uploadDir.resolve("old.png"), PNG);
        alice.setAvatar("/uploads/old.png");

        TransactionSynchronizationManager.initSynchronization();
        try {
            userService.uploadAvatar("alice", new MockMultipartFile("file", "a.png", "image/png", PNG));

            TransactionSynchronizationManager.getSynchronizations()
                    .forEach(s -> s.afterCompletion(TransactionSynchronization.STATUS_ROLLED_BACK));

            try (var files = Files.list(uploadDir)) {
                assertThat(files.map(p -> p.getFileName().toString())).containsExactly("old.png");
            }
        } finally {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }
}
