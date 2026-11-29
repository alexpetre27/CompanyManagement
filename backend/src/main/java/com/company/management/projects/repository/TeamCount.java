package com.company.management.projects.repository;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** Number of users assigned to one project (result row of a grouped count query). */
public record TeamCount(Long projectId, Long members) {

    /** Project id -> team size; projects without members are absent. */
    public static Map<Long, Integer> byProject(List<TeamCount> counts) {
        return counts.stream().collect(Collectors.toMap(TeamCount::projectId, tc -> tc.members().intValue()));
    }
}
