package com.company.management.users.model;

import com.company.management.projects.model.Microservice;
import jakarta.persistence.*;

import java.time.Instant;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String username;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String password;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    /** System role used for authorization: "USER" or "ADMIN". */
    @Column(nullable = false)
    private String role;

    @Column(nullable = true, length = 1000)
    private String avatar;

    @Column(name = "notifications_enabled")
    private Boolean notificationsEnabled = true;

    @Column(name = "theme_preference")
    private String themePreference = "LIGHT";

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "microservice_id")
    private Microservice project;

    /** Role inside the assigned project (Developer/Manager/Designer); independent of {@link #role}. */
    @Enumerated(EnumType.STRING)
    @Column(name = "project_role")
    private ProjectRole projectRole;

    /** Null in rows created before this column existed; read through {@link #getAuthProvider()}. */
    @Enumerated(EnumType.STRING)
    @Column(name = "auth_provider", length = 20)
    private AuthProvider authProvider;

    /** Tokens issued before this instant are rejected. Null = not changed since the column was added. */
    @Column(name = "password_changed_at")
    private Instant passwordChangedAt;

    public User() {
        this.createdAt = LocalDateTime.now();
        this.role = "USER";
    }

    public Long getId() { return id; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public String getAvatar() { return avatar; }
    public void setAvatar(String avatar) { this.avatar = avatar; }
    public Boolean getNotificationsEnabled() { return notificationsEnabled; }
    public void setNotificationsEnabled(Boolean n) { this.notificationsEnabled = n; }
    public String getThemePreference() { return themePreference; }
    public void setThemePreference(String t) { this.themePreference = t; }
    public Microservice getProject() { return project; }
    public void setProject(Microservice project) { this.project = project; }
    public ProjectRole getProjectRole() { return projectRole; }
    public void setProjectRole(ProjectRole projectRole) { this.projectRole = projectRole; }
    public AuthProvider getAuthProvider() { return authProvider != null ? authProvider : AuthProvider.LOCAL; }
    public void setAuthProvider(AuthProvider authProvider) { this.authProvider = authProvider; }
    public boolean isGoogleAccount() { return getAuthProvider() == AuthProvider.GOOGLE; }
    public Instant getPasswordChangedAt() { return passwordChangedAt; }
    public void setPasswordChangedAt(Instant passwordChangedAt) { this.passwordChangedAt = passwordChangedAt; }
}
