package com.company.management.projects;

import com.company.management.common.exception.ConflictException;
import com.company.management.common.exception.ResourceNotFoundException;
import com.company.management.projects.dto.ProjectDTOs.CreateProjectDTO;
import com.company.management.projects.dto.ProjectDTOs.ProjectDetailsDTO;
import com.company.management.projects.dto.ProjectDTOs.ProjectSummaryDTO;
import com.company.management.projects.dto.ProjectDTOs.UpdateProjectDTO;
import com.company.management.projects.model.Microservice;
import com.company.management.projects.repository.MicroserviceRepository;
import com.company.management.projects.repository.TeamCount;
import com.company.management.projects.service.ProjectService;
import com.company.management.tasks.repository.TaskRepository;
import com.company.management.users.model.ProjectRole;
import com.company.management.users.model.User;
import com.company.management.users.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InOrder;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

class ProjectServiceTest {

    private MicroserviceRepository microserviceRepository;
    private UserRepository userRepository;
    private TaskRepository taskRepository;
    private ProjectService projectService;

    private Microservice billing;

    @BeforeEach
    void setUp() {
        microserviceRepository = mock(MicroserviceRepository.class);
        userRepository = mock(UserRepository.class);
        taskRepository = mock(TaskRepository.class);
        projectService = new ProjectService(microserviceRepository, userRepository, taskRepository);

        billing = project(10L, "Billing", "ACTIVE");
        billing.setTechStack(new ArrayList<>(List.of("Java")));
        User member = new User();
        member.setUsername("alice");
        member.setProject(billing);
        member.setProjectRole(ProjectRole.MANAGER);
        billing.getTeamMembers().add(member);

        when(microserviceRepository.findById(10L)).thenReturn(Optional.of(billing));
        when(microserviceRepository.findById(99L)).thenReturn(Optional.empty());
        when(microserviceRepository.save(any(Microservice.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    void updateReplacesFieldsAndKeepsTeam() {
        UpdateProjectDTO dto = new UpdateProjectDTO("  Billing  ", " ", 9000, "New description",
                "https://git.example.com/billing", "", List.of(" Kotlin ", "Kotlin", "Postgres"), "ON_HOLD");

        ProjectDetailsDTO result = projectService.updateProject(10L, dto);

        assertThat(result.name()).isEqualTo("Billing");
        assertThat(result.version()).isEqualTo("v1.0.0");
        assertThat(result.port()).isEqualTo(9000);
        assertThat(result.description()).isEqualTo("New description");
        assertThat(result.repoUrl()).isEqualTo("https://git.example.com/billing");
        assertThat(result.liveUrl()).isNull();
        assertThat(result.techStack()).containsExactly("Kotlin", "Postgres");
        assertThat(result.status()).isEqualTo("ON_HOLD");
        assertThat(result.teamCount()).isEqualTo(1);
        assertThat(result.team()).extracting("name").containsExactly("alice");
        // Same name: no task rename needed.
        verify(taskRepository, never()).renameProject(anyLong(), anyString(), anyString());
    }

    @Test
    void renamingProjectRenamesItsTasks() {
        UpdateProjectDTO dto = new UpdateProjectDTO("Invoicing", "v2.0.0", null, null, null, null, null, "COMPLETED");

        ProjectDetailsDTO result = projectService.updateProject(10L, dto);

        assertThat(result.name()).isEqualTo("Invoicing");
        assertThat(result.version()).isEqualTo("v2.0.0");
        assertThat(result.techStack()).isEmpty();
        verify(taskRepository).renameProject(10L, "Billing", "Invoicing");
    }

    @Test
    void updatingMissingProjectIsNotFound() {
        UpdateProjectDTO dto = new UpdateProjectDTO("X", null, null, null, null, null, null, "ACTIVE");

        assertThatThrownBy(() -> projectService.updateProject(99L, dto))
                .isInstanceOf(ResourceNotFoundException.class);
        verify(microserviceRepository, never()).save(any());
    }

    @Test
    void deleteUnassignsMembersBeforeDeletingProject() {
        projectService.deleteProject(10L);

        InOrder order = inOrder(microserviceRepository);
        order.verify(microserviceRepository).unassignMembers(10L);
        order.verify(microserviceRepository).delete(billing);
        verify(userRepository, never()).delete(any());
        verify(userRepository, never()).deleteAll(any());
    }

    @Test
    void deletingMissingProjectIsNotFound() {
        assertThatThrownBy(() -> projectService.deleteProject(99L))
                .isInstanceOf(ResourceNotFoundException.class);
        verify(microserviceRepository, never()).unassignMembers(anyLong());
        verify(microserviceRepository, never()).delete(any());
    }

    @Test
    void createRefusesMembersWhoAreAlreadyOnAnotherProject() {
        User alice = billing.getTeamMembers().get(0); // assigned to Billing
        User bob = new User();
        bob.setUsername("bob");
        when(userRepository.findByUsernameIn(List.of("alice", "bob"))).thenReturn(List.of(alice, bob));
        CreateProjectDTO dto = new CreateProjectDTO("Search", null, 9200, null, null, null, null, List.of("alice", "bob"));

        assertThatThrownBy(() -> projectService.createProject(dto))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("alice (Billing)");
        assertThat(alice.getProject()).isSameAs(billing);
        verify(microserviceRepository, never()).save(any());
        verify(userRepository, never()).saveAll(any());
    }

    @Test
    void createAssignsUnassignedMembers() {
        User bob = new User();
        bob.setUsername("bob");
        when(userRepository.findByUsernameIn(List.of("bob"))).thenReturn(List.of(bob));
        CreateProjectDTO dto = new CreateProjectDTO("Search", null, 9200, null, null, null, null, List.of("bob"));

        ProjectDetailsDTO result = projectService.createProject(dto);

        assertThat(result.team()).extracting("name").containsExactly("bob");
        assertThat(bob.getProjectRole()).isEqualTo(ProjectRole.DEVELOPER);
    }

    @Test
    void createRefusesAPortThatAnotherProjectUses() {
        when(microserviceRepository.findFirstByPort(8080)).thenReturn(Optional.of(billing));
        CreateProjectDTO dto = new CreateProjectDTO("Search", null, 8080, null, null, null, null, null);

        assertThatThrownBy(() -> projectService.createProject(dto))
                .isInstanceOf(ConflictException.class)
                .hasMessage("Port 8080 is already used by Billing.");
        verify(microserviceRepository, never()).save(any());
    }

    @Test
    void updateRefusesAPortThatAnotherProjectUses() {
        Microservice search = project(11L, "Search", "ACTIVE");
        when(microserviceRepository.findFirstByPortAndIdNot(9200, 10L)).thenReturn(Optional.of(search));
        UpdateProjectDTO dto = new UpdateProjectDTO("Billing", null, 9200, null, null, null, null, "ACTIVE");

        assertThatThrownBy(() -> projectService.updateProject(10L, dto))
                .isInstanceOf(ConflictException.class)
                .hasMessage("Port 9200 is already used by Search.");
    }

    @Test
    void updateKeepingTheSamePortIsNotChecked() {
        billing.setPort(8080);
        UpdateProjectDTO dto = new UpdateProjectDTO("Billing", null, 8080, null, null, null, null, "ACTIVE");

        assertThat(projectService.updateProject(10L, dto).port()).isEqualTo(8080);
        verify(microserviceRepository, never()).findFirstByPortAndIdNot(any(), any());
    }

    @Test
    void projectListUsesOneGroupedTeamCountQuery() {
        Microservice empty = project(11L, "Empty", "COMPLETED");
        when(microserviceRepository.findAllByOrderByUpdatedAtDesc()).thenReturn(List.of(billing, empty));
        when(microserviceRepository.countTeamMembersByProject()).thenReturn(List.of(new TeamCount(10L, 3L)));

        List<ProjectSummaryDTO> result = projectService.getAllProjects();

        assertThat(result).extracting(ProjectSummaryDTO::teamCount).containsExactly(3, 0);
        verify(microserviceRepository, times(1)).countTeamMembersByProject();
    }

    private static Microservice project(Long id, String name, String status) {
        Microservice project = new Microservice();
        project.setId(id);
        project.setName(name);
        project.setStatus(status);
        return project;
    }
}
