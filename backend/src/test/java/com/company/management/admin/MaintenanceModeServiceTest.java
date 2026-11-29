package com.company.management.admin;

import com.company.management.admin.model.SystemSetting;
import com.company.management.admin.repository.SystemSettingRepository;
import com.company.management.admin.service.MaintenanceModeService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.lang.reflect.Method;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

class MaintenanceModeServiceTest {

    private SystemSettingRepository repository;
    private MaintenanceModeService service;

    @BeforeEach
    void setUp() {
        repository = mock(SystemSettingRepository.class);
        when(repository.findById(anyString())).thenReturn(Optional.empty());
        when(repository.save(any(SystemSetting.class))).thenAnswer(inv -> inv.getArgument(0));
        service = new MaintenanceModeService(repository);
    }

    @Test
    void restoresEnabledStateFromDatabase() throws Exception {
        when(repository.findById(anyString())).thenReturn(Optional.of(new SystemSetting("maintenance_mode", "true")));

        load();

        assertThat(service.isEnabled()).isTrue();
    }

    @Test
    void defaultsToDisabledWhenNothingStored() throws Exception {
        load();

        assertThat(service.isEnabled()).isFalse();
    }

    @Test
    void toggleWritesThroughAndReadsComeFromMemory() throws Exception {
        load();

        assertThat(service.toggle()).isTrue();

        ArgumentCaptor<SystemSetting> saved = ArgumentCaptor.forClass(SystemSetting.class);
        verify(repository).save(saved.capture());
        assertThat(saved.getValue().getKey()).isEqualTo("maintenance_mode");
        assertThat(saved.getValue().getValue()).isEqualTo("true");

        clearInvocations(repository);
        for (int i = 0; i < 100; i++) assertThat(service.isEnabled()).isTrue();
        verifyNoInteractions(repository);

        assertThat(service.toggle()).isFalse();
        assertThat(service.isEnabled()).isFalse();
    }

    @Test
    void failedWriteKeepsPreviousState() throws Exception {
        load();
        when(repository.save(any(SystemSetting.class))).thenThrow(new RuntimeException("db down"));

        assertThatThrownBy(service::toggle).hasMessage("db down");
        assertThat(service.isEnabled()).isFalse();
    }

    /** Runs the package-private @PostConstruct hook, as Spring would. */
    private void load() throws Exception {
        Method method = MaintenanceModeService.class.getDeclaredMethod("loadFromDatabase");
        method.setAccessible(true);
        method.invoke(service);
    }
}
