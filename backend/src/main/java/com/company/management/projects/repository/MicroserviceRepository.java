package com.company.management.projects.repository;

import com.company.management.projects.model.Microservice;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MicroserviceRepository extends JpaRepository<Microservice, Long> {

    /** All projects, most recently updated first, with the tech stack fetched in the same query. */
    @EntityGraph(attributePaths = "techStack")
    List<Microservice> findAllByOrderByUpdatedAtDesc();

    /** The five most recently updated projects, with the tech stack fetched in the same query. */
    @EntityGraph(attributePaths = "techStack")
    List<Microservice> findTop5ByOrderByUpdatedAtDesc();

    long countByStatusIgnoreCase(String status);

    /** A project already listening on this port, if any (ports must be unique across projects). */
    Optional<Microservice> findFirstByPort(Integer port);

    /** Same, ignoring the project that is being edited. */
    Optional<Microservice> findFirstByPortAndIdNot(Integer port, Long id);

    /** Team size of every project that has at least one member, in a single query. */
    @Query("select new com.company.management.projects.repository.TeamCount(u.project.id, count(u)) "
            + "from User u where u.project is not null group by u.project.id")
    List<TeamCount> countTeamMembersByProject();

    @Query("select count(u) from User u where u.project.id = :projectId")
    long countTeamMembers(@Param("projectId") Long projectId);

    /** Unassigns every member of the project (users themselves are never deleted). */
    @Modifying(flushAutomatically = true)
    @Query("update User u set u.project = null, u.projectRole = null where u.project.id = :projectId")
    int unassignMembers(@Param("projectId") Long projectId);
}
