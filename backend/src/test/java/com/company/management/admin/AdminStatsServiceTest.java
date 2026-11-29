package com.company.management.admin;

import com.company.management.admin.dto.AdminDTOs.AdminStatsDTO;
import com.company.management.admin.service.ActivityTracker;
import com.company.management.admin.service.AdminStatsService;
import com.company.management.common.exception.ErrorCounter;
import com.company.management.projects.repository.MicroserviceRepository;
import com.company.management.users.model.User;
import com.company.management.users.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class AdminStatsServiceTest {

    @Test
    void reportsProjectCountsAndTenNewestRegistrations() {
        UserRepository userRepository = mock(UserRepository.class);
        MicroserviceRepository microserviceRepository = mock(MicroserviceRepository.class);
        AdminStatsService service = new AdminStatsService(userRepository, microserviceRepository,
                new ActivityTracker(), new ErrorCounter());

        User newest = new User();
        newest.setUsername("zoe");
        when(userRepository.count()).thenReturn(42L);
        when(userRepository.findAll(any(Pageable.class))).thenReturn(new PageImpl<>(List.of(newest)));
        when(microserviceRepository.countByStatusIgnoreCase("ACTIVE")).thenReturn(3L);
        when(microserviceRepository.count()).thenReturn(5L);

        AdminStatsDTO stats = service.getStats();

        assertThat(stats.totalUsers()).isEqualTo(42);
        assertThat(stats.activeProjects()).isEqualTo(3);
        assertThat(stats.totalProjects()).isEqualTo(5);
        assertThat(stats.systemEvents()).singleElement().satisfies(e -> {
            assertThat(e.user()).isEqualTo("zoe");
            assertThat(e.action()).isEqualTo("User registered");
        });

        ArgumentCaptor<Pageable> page = ArgumentCaptor.forClass(Pageable.class);
        verify(userRepository).findAll(page.capture());
        assertThat(page.getValue().getPageNumber()).isZero();
        assertThat(page.getValue().getPageSize()).isEqualTo(10);
        assertThat(page.getValue().getSort().getOrderFor("createdAt").getDirection()).isEqualTo(Sort.Direction.DESC);
    }
}
