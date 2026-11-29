package com.company.management.dashboard.service;

import com.company.management.common.exception.ResourceNotFoundException;
import com.company.management.dashboard.dto.DashboardDTOs.DashboardData;
import com.company.management.dashboard.dto.DashboardDTOs.ProjectSummaryDTO;
import com.company.management.dashboard.dto.DashboardDTOs.StatsDTO;
import com.company.management.dashboard.dto.DashboardDTOs.TaskSummaryDTO;
import com.company.management.dashboard.dto.DashboardDTOs.UserSummaryDTO;
import com.company.management.projects.model.Microservice;
import com.company.management.projects.repository.MicroserviceRepository;
import com.company.management.projects.repository.TeamCount;
import com.company.management.tasks.model.Task;
import com.company.management.tasks.repository.TaskRepository;
import com.company.management.users.model.User;
import com.company.management.users.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
public class DashboardService {

    private final UserRepository userRepository;
    private final MicroserviceRepository microserviceRepository;
    private final TaskRepository taskRepository;

    public DashboardService(UserRepository userRepository,
                            MicroserviceRepository microserviceRepository,
                            TaskRepository taskRepository) {
        this.userRepository = userRepository;
        this.microserviceRepository = microserviceRepository;
        this.taskRepository = taskRepository;
    }

    @Transactional(readOnly = true)
    public DashboardData getDashboardSummary(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found"));

        List<Microservice> recentServices = microserviceRepository.findTop5ByOrderByUpdatedAtDesc();
        Map<Long, Integer> teamCounts = TeamCount.byProject(microserviceRepository.countTeamMembersByProject());
        List<Task> userTasks = taskRepository.findByOwnerEmailIgnoreCaseOrderByIdDesc(user.getEmail());

        int activeProjectsCount = (int) microserviceRepository.countByStatusIgnoreCase("ACTIVE");
        int completedTasks = (int) userTasks.stream().filter(Task::getIsCompleted).count();
        int productivity = userTasks.isEmpty() ? 0 : completedTasks * 100 / userTasks.size();

        StatsDTO stats = new StatsDTO(
                activeProjectsCount,
                teamSize(user, teamCounts),
                completedTasks,
                productivity
        );

        List<ProjectSummaryDTO> projects = recentServices.stream()
                .map(ms -> new ProjectSummaryDTO(
                        ms.getId().toString(),
                        ms.getName(),
                        ms.getVersion() != null ? ms.getVersion() : "v1.0",
                        relativeTime(ms.getUpdatedAt()),
                        ms.getStatus(),
                        teamCounts.getOrDefault(ms.getId(), 0)))
                .toList();

        // All of the user's tasks, newest first (the UI scrolls long lists).
        List<TaskSummaryDTO> tasks = userTasks.stream()
                .map(t -> new TaskSummaryDTO(
                        t.getId().toString(),
                        t.getTitle(),
                        t.getProjectName(),
                        t.getIsCompleted(),
                        t.getDifficulty() != null ? t.getDifficulty().name() : null))
                .toList();

        UserSummaryDTO userDTO = new UserSummaryDTO(
                formatDisplayName(user.getUsername()),
                user.getEmail(),
                user.getAvatar()
        );

        return new DashboardData(userDTO, stats, projects, tasks);
    }

    /** Users assigned to the same project as {@code user}, including the user; 0 when unassigned. */
    private static int teamSize(User user, Map<Long, Integer> teamCounts) {
        Microservice project = user.getProject();
        if (project == null || project.getId() == null) return 0;
        return teamCounts.getOrDefault(project.getId(), 0);
    }

    static String relativeTime(LocalDateTime time) {
        if (time == null) return "never updated";
        Duration ago = Duration.between(time, LocalDateTime.now());
        if (ago.isNegative() || ago.toMinutes() < 1) return "just now";
        if (ago.toHours() < 1) return plural(ago.toMinutes(), "minute") + " ago";
        if (ago.toDays() < 1) return plural(ago.toHours(), "hour") + " ago";
        if (ago.toDays() < 30) return plural(ago.toDays(), "day") + " ago";
        return plural(ago.toDays() / 30, "month") + " ago";
    }

    private static String plural(long value, String unit) {
        return value + " " + unit + (value == 1 ? "" : "s");
    }

    private static String formatDisplayName(String username) {
        if (username == null || username.isEmpty()) return "User";
        return username.substring(0, 1).toUpperCase() + username.substring(1);
    }
}
