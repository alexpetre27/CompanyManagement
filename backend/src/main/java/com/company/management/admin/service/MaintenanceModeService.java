package com.company.management.admin.service;

import com.company.management.admin.model.SystemSetting;
import com.company.management.admin.repository.SystemSettingRepository;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * Maintenance mode ("lockdown") flag, persisted in {@code system_settings} so it survives restarts.
 * {@link MaintenanceModeFilter} reads it on every API request, so the value is cached in memory:
 * it is loaded once at startup and written through to the database on every toggle.
 */
@Service
public class MaintenanceModeService {

    static final String SETTING_KEY = "maintenance_mode";

    private static final Logger log = LoggerFactory.getLogger(MaintenanceModeService.class);

    private final SystemSettingRepository settingRepository;
    private volatile boolean enabled;

    public MaintenanceModeService(SystemSettingRepository settingRepository) {
        this.settingRepository = settingRepository;
    }

    @PostConstruct
    void loadFromDatabase() {
        enabled = settingRepository.findById(SETTING_KEY)
                .map(setting -> Boolean.parseBoolean(setting.getValue()))
                .orElse(false);
        if (enabled) {
            log.warn("Maintenance mode is enabled (restored from the database)");
        }
    }

    public boolean isEnabled() {
        return enabled;
    }

    /**
     * Flips the flag and returns the new state. The database is written first, so if that fails
     * the in-memory value stays unchanged and the error propagates to the caller.
     */
    public synchronized boolean toggle() {
        boolean next = !enabled;
        SystemSetting setting = settingRepository.findById(SETTING_KEY)
                .orElseGet(() -> new SystemSetting(SETTING_KEY, null));
        setting.setValue(Boolean.toString(next));
        settingRepository.save(setting);
        enabled = next;
        return next;
    }
}
