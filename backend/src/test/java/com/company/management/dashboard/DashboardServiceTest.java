package com.company.management.dashboard;

import com.company.management.dashboard.dto.DashboardDTOs.DashboardData;
import com.company.management.dashboard.service.DashboardService;
import com.company.management.projects.model.Microservice;
import com.company.management.projects.repository.MicroserviceRepository;
import com.company.management.projects.repository.TeamCount;
import com.company.management.tasks.model.Task;
import com.company.management.tasks.repository.TaskRepository;
import com.company.management.users.model.User;
import com.company.management.users.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;
import java.util.stream.LongStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

class DashboardServiceTest {

    private UserRepository userRepository;
    private MicroserviceRepository microserviceRepository;
    private TaskRepository taskRepository;
    private DashboardService dashboardService;

    private Microservice billing;
    private User alice;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        microserviceRepository = mock(MicroserviceRepository.class);
        taskRepository = mock(TaskRepository.class);
        dashboardService = new DashboardService(userRepository, microserviceRepository, taskRepository);

        billing = new Microservice();
        billing.setId(10L);
        billing.setName("Billing");
        billing.setStatus("ACTIVE");

        alice = new User();
        alice.setUsername("alice");
        alice.setEmail("alice@example.com");
        when(userRepository.findByUsername("alice")).thenReturn(Optional.of(alice));

        when(microserviceRepository.findTop5ByOrderByUpdatedAtDesc()).thenReturn(List.of(billing));
        when(microserviceRepository.countByStatusIgnoreCase("ACTIVE")).thenReturn(4L);
        when(microserviceRepository.countTeamMembersByProject())
                .thenReturn(List.of(new TeamCount(10L, 3L), new TeamCount(11L, 7L)));
    }

    @Test
    void returnsAllTasksNewestFirst() {
        List<Task> tasks = LongStream.iterate(15, i -> i >= 1, i -> i - 1).mapToObj(DashboardServiceTest::task).toList();
        when(taskRepository.findByOwnerEmailIgnoreCaseOrderByIdDesc("alice@example.com")).thenReturn(tasks);

        DashboardData data = dashboardService.getDashboardSummary("alice");

        assertThat(data.todayTasks()).hasSize(15);
        assertThat(data.todayTasks().get(0).id()).isEqualTo("15");
        assertThat(data.todayTasks().get(14).id()).isEqualTo("1");
        assertThat(data.stats().completedTasks()).isEqualTo(7);
    }

    @Test
    void teamMembersCountsOnlyTheUsersOwnProject() {
        alice.setProject(billing);
        when(taskRepository.findByOwnerEmailIgnoreCaseOrderByIdDesc("alice@example.com")).thenReturn(List.of());

        DashboardData data = dashboardService.getDashboardSummary("alice");

        assertThat(data.stats().teamMembers()).isEqualTo(3);
        assertThat(data.stats().activeProjects()).isEqualTo(4);
        assertThat(data.recentProjects()).singleElement().satisfies(p -> assertThat(p.teamCount()).isEqualTo(3));
        verify(userRepository, never()).count();
    }

    @Test
    void teamMembersIsZeroWithoutProject() {
        when(taskRepository.findByOwnerEmailIgnoreCaseOrderByIdDesc("alice@example.com")).thenReturn(List.of());

        DashboardData data = dashboardService.getDashboardSummary("alice");

        assertThat(data.stats().teamMembers()).isZero();
    }

    private static Task task(long id) {
        Task task = new Task();
        task.setId(id);
        task.setTitle("Task " + id);
        task.setProjectName("Billing");
        task.setIsCompleted(id % 2 == 0);
        return task;
    }
}
