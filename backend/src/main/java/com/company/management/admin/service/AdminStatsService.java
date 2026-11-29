package com.company.management.admin.service;

import com.company.management.admin.dto.AdminDTOs.AdminStatsDTO;
import com.company.management.admin.dto.AdminDTOs.SystemEventDTO;
import com.company.management.common.exception.ErrorCounter;
import com.company.management.projects.repository.MicroserviceRepository;
import com.company.management.users.model.User;
import com.company.management.users.repository.UserRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.lang.management.ManagementFactory;
import java.lang.management.OperatingSystemMXBean;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
public class AdminStatsService {

    static final int RECENT_EVENTS = 10;

    private static final DateTimeFormatter EVENT_TIME = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    private final UserRepository userRepository;
    private final MicroserviceRepository microserviceRepository;
    private final ActivityTracker activityTracker;
    private final ErrorCounter errorCounter;

    public AdminStatsService(UserRepository userRepository,
                             MicroserviceRepository microserviceRepository,
                             ActivityTracker activityTracker,
                             ErrorCounter errorCounter) {
        this.userRepository = userRepository;
        this.microserviceRepository = microserviceRepository;
        this.activityTracker = activityTracker;
        this.errorCounter = errorCounter;
    }

    @Transactional(readOnly = true)
    public AdminStatsDTO getStats() {
        long totalUsers = userRepository.count();
        long newUsersToday = userRepository.countByCreatedAtAfter(LocalDate.now().atStartOfDay());

        // The newest registrations, newest first (id breaks ties between identical timestamps).
        PageRequest newest = PageRequest.of(0, RECENT_EVENTS,
                Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id")));
        List<SystemEventDTO> events = userRepository.findAll(newest).getContent().stream()
                .map(this::toRegistrationEvent)
                .toList();

        return new AdminStatsDTO(
                totalUsers,
                newUsersToday,
                currentLoad(),
                errorCounter.get(),
                activityTracker.countActiveUsers(),
                events,
                microserviceRepository.countByStatusIgnoreCase("ACTIVE"),
                microserviceRepository.count()
        );
    }

    private SystemEventDTO toRegistrationEvent(User user) {
        return new SystemEventDTO(
                user.getId(),
                "User registered",
                user.getUsername(),
                user.getCreatedAt() != null ? user.getCreatedAt().format(EVENT_TIME) : "-"
        );
    }

    /** System load average relative to the number of CPUs, e.g. "35%"; "N/A" where the OS does not report it. */
    private String currentLoad() {
        OperatingSystemMXBean os = ManagementFactory.getOperatingSystemMXBean();
        double load = os.getSystemLoadAverage();
        if (load < 0) return "N/A";
        int percent = (int) Math.round(load / os.getAvailableProcessors() * 100);
        return percent + "%";
    }
}
