/**
 * Page titles and descriptions, shared by each page and its loading skeleton so the two always
 * match and the header does not change when the page replaces its skeleton.
 */
export const PAGE_COPY = {
  projects: {
    title: "Projects",
    description: "Every service the team runs, with its status, stack and people.",
  },
  team: {
    title: "Team",
    adminDescription: "Add people, assign them to projects and change their roles.",
    memberDescription: "The people on your project.",
  },
  admin: {
    title: "Admin panel",
    description: "Accounts, system health, maintenance mode and restarts.",
  },
  status: {
    title: "System status",
  },
  settings: {
    title: "Account settings",
    description: "Manage your profile, password and preferences.",
  },
} as const;
