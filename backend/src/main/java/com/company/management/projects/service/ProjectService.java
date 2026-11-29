package com.company.management.projects.service;

import com.company.management.common.exception.ConflictException;
import com.company.management.common.exception.ResourceNotFoundException;
import com.company.management.projects.dto.ProjectDTOs.CreateProjectDTO;
import com.company.management.projects.dto.ProjectDTOs.ProjectDetailsDTO;
import com.company.management.projects.dto.ProjectDTOs.ProjectMemberDTO;
import com.company.management.projects.dto.ProjectDTOs.ProjectSummaryDTO;
import com.company.management.projects.dto.ProjectDTOs.UpdateProjectDTO;
import com.company.management.projects.model.Microservice;
import com.company.management.projects.repository.MicroserviceRepository;
import com.company.management.projects.repository.TeamCount;
import com.company.management.tasks.repository.TaskRepository;
import com.company.management.users.model.ProjectRole;
import com.company.management.users.model.User;
import com.company.management.users.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

@Service
public class ProjectService {

    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");
    private static final String DEFAULT_VERSION = "v1.0.0";

    private final MicroserviceRepository microserviceRepository;
    private final UserRepository userRepository;
    private final TaskRepository taskRepository;

    public ProjectService(MicroserviceRepository microserviceRepository,
                          UserRepository userRepository,
                          TaskRepository taskRepository) {
        this.microserviceRepository = microserviceRepository;
        this.userRepository = userRepository;
        this.taskRepository = taskRepository;
    }

    /** Two queries in total: the projects (with tech stack) and one grouped team count. */
    @Transactional(readOnly = true)
    public List<ProjectSummaryDTO> getAllProjects() {
        Map<Long, Integer> teamCounts = TeamCount.byProject(microserviceRepository.countTeamMembersByProject());
        return microserviceRepository.findAllByOrderByUpdatedAtDesc().stream()
                .map(entity -> toSummary(entity, teamCounts.getOrDefault(entity.getId(), 0)))
                .toList();
    }

    @Transactional(readOnly = true)
    public ProjectDetailsDTO getProjectDetails(Long id) {
        return toDetails(findProject(id));
    }

    /**
     * Creates a project and assigns the chosen members to it. Members who already belong to another
     * project are refused rather than silently moved; they have to be unassigned on the Team page first.
     */
    @Transactional
    public ProjectDetailsDTO createProject(CreateProjectDTO dto) {
        ensurePortIsFree(dto.port(), null);
        List<User> members = dto.teamMembers() == null || dto.teamMembers().isEmpty()
                ? List.of()
                : userRepository.findByUsernameIn(dto.teamMembers());
        List<String> alreadyAssigned = members.stream()
                .filter(member -> member.getProject() != null)
                .map(member -> member.getUsername() + " (" + member.getProject().getName() + ")")
                .toList();
        if (!alreadyAssigned.isEmpty()) {
            throw new ConflictException("Already on another project: " + String.join(", ", alreadyAssigned)
                    + ". Remove them from that project on the Team page first.");
        }

        Microservice project = new Microservice();
        project.setName(dto.name().trim());
        project.setVersion(versionOrDefault(dto.version()));
        project.setPort(dto.port());
        project.setDescription(blankToNull(dto.description()));
        project.setRepoUrl(blankToNull(dto.repoUrl()));
        project.setLiveUrl(blankToNull(dto.liveUrl()));
        project.setStatus("ACTIVE");
        project.setUptime("0 days");
        project.setUpdatedAt(LocalDateTime.now());
        project.setTechStack(cleanTechStack(dto.techStack()));
        Microservice saved = microserviceRepository.save(project);

        if (!members.isEmpty()) {
            for (User member : members) {
                member.setProject(saved);
                if (member.getProjectRole() == null) member.setProjectRole(ProjectRole.DEVELOPER);
            }
            userRepository.saveAll(members);
            saved.getTeamMembers().addAll(members);
        }
        return toDetails(saved);
    }

    /** Two projects cannot claim the same port. {@code exceptId} is the project being edited, or null. */
    private void ensurePortIsFree(Integer port, Long exceptId) {
        if (port == null) return;
        Optional<Microservice> holder = exceptId == null
                ? microserviceRepository.findFirstByPort(port)
                : microserviceRepository.findFirstByPortAndIdNot(port, exceptId);
        holder.ifPresent(other -> {
            throw new ConflictException("Port " + port + " is already used by " + other.getName() + ".");
        });
    }

    /**
     * Replaces the editable fields of a project; team membership is left alone.
     * A rename is propagated to the denormalized project name of its tasks.
     */
    @Transactional
    public ProjectDetailsDTO updateProject(Long id, UpdateProjectDTO dto) {
        Microservice project = findProject(id);
        String oldName = project.getName();
        String newName = dto.name().trim();
        // Only a changed port is checked, so a project that predates the rule can still be edited.
        if (!Objects.equals(dto.port(), project.getPort())) {
            ensurePortIsFree(dto.port(), id);
        }

        project.setName(newName);
        project.setVersion(versionOrDefault(dto.version()));
        project.setPort(dto.port());
        project.setDescription(blankToNull(dto.description()));
        project.setRepoUrl(blankToNull(dto.repoUrl()));
        project.setLiveUrl(blankToNull(dto.liveUrl()));
        project.setStatus(dto.status().trim().toUpperCase(Locale.ROOT));
        project.setUpdatedAt(LocalDateTime.now());
        project.getTechStack().clear();
        project.getTechStack().addAll(cleanTechStack(dto.techStack()));
        Microservice saved = microserviceRepository.save(project);

        if (!newName.equals(oldName)) {
            taskRepository.renameProject(id, oldName, newName);
        }
        return toDetails(saved);
    }

    /** Deletes a project; its members are unassigned (project and project role cleared), never deleted. */
    @Transactional
    public void deleteProject(Long id) {
        Microservice project = findProject(id);
        microserviceRepository.unassignMembers(id);
        microserviceRepository.delete(project);
    }

    private Microservice findProject(Long id) {
        return microserviceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found with id: " + id));
    }

    private ProjectSummaryDTO toSummary(Microservice entity, int teamCount) {
        return new ProjectSummaryDTO(
                entity.getId(),
                entity.getName(),
                entity.getDescription(),
                normalizeStatus(entity.getStatus()),
                entity.getVersion(),
                entity.getPort(),
                entity.getUptime(),
                formatDate(entity.getUpdatedAt()),
                teamCount,
                List.copyOf(entity.getTechStack()),
                entity.getRepoUrl(),
                entity.getLiveUrl()
        );
    }

    private ProjectDetailsDTO toDetails(Microservice entity) {
        List<ProjectMemberDTO> members = entity.getTeamMembers().stream()
                .map(user -> new ProjectMemberDTO(
                        String.valueOf(user.getId()),
                        user.getUsername(),
                        user.getProjectRole() != null ? capitalize(user.getProjectRole().name()) : "Developer",
                        user.getAvatar()))
                .toList();

        return new ProjectDetailsDTO(
                entity.getId(),
                entity.getName(),
                entity.getDescription(),
                normalizeStatus(entity.getStatus()),
                entity.getVersion(),
                entity.getPort(),
                formatDate(entity.getUpdatedAt()),
                members.size(),
                List.copyOf(entity.getTechStack()),
                members,
                entity.getRepoUrl(),
                entity.getLiveUrl()
        );
    }

    private static List<String> cleanTechStack(List<String> techStack) {
        if (techStack == null) return new ArrayList<>();
        return new ArrayList<>(techStack.stream().map(String::trim).distinct().toList());
    }

    private static String versionOrDefault(String version) {
        String cleaned = blankToNull(version);
        return cleaned != null ? cleaned : DEFAULT_VERSION;
    }

    private static String normalizeStatus(String status) {
        return status != null ? status.toUpperCase(Locale.ROOT) : "ACTIVE";
    }

    private static String formatDate(LocalDateTime dateTime) {
        return dateTime != null ? dateTime.format(DATE_FORMATTER) : "N/A";
    }

    private static String capitalize(String value) {
        return value.charAt(0) + value.substring(1).toLowerCase(Locale.ROOT);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
