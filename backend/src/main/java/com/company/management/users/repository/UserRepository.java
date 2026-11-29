package com.company.management.users.repository;

import com.company.management.users.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsername(String username);
    Optional<User> findByEmailIgnoreCase(String email);
    /** "First" so that legacy rows differing only in letter case cannot make the lookup fail. */
    Optional<User> findFirstByUsernameIgnoreCaseOrderByIdAsc(String username);
    List<User> findByUsernameIn(List<String> usernames);
    List<User> findTop5ByOrderByCreatedAtDesc();
    List<User> findByProject_Id(Long projectId);

    boolean existsByUsername(String username);
    boolean existsByUsernameIgnoreCase(String username);
    boolean existsByUsernameIgnoreCaseAndIdNot(String username, Long id);
    boolean existsByEmailIgnoreCase(String email);

    long countByCreatedAtAfter(LocalDateTime since);
}
