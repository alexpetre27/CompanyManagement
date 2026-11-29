export interface ProjectMember {
  id: string;
  name: string;
  role: string;
  avatar?: string;
}

export type ProjectStatus = "ACTIVE" | "COMPLETED" | "ON_HOLD" | string;

/** Statuses accepted by PUT /projects/{id}. */
export const PROJECT_STATUSES = ["ACTIVE", "ON_HOLD", "COMPLETED"] as const;
export type EditableProjectStatus = (typeof PROJECT_STATUSES)[number];

export interface Project {
  id: number;
  name: string;
  description: string | null;
  status: ProjectStatus;
  version: string;
  updatedAt: string;
  teamCount: number;
  port?: number | null;
  uptime?: string | null;
  techStack?: string[];
  team?: ProjectMember[];
  repoUrl?: string | null;
  liveUrl?: string | null;
}

export interface ProjectCardProps {
  project: Project;
}

export interface ProjectsToolbarProps {
  searchTerm: string;
  setSearchTerm: (value: string) => void;
  filterStatus: string;
  setFilterStatus: (value: string) => void;
  viewMode: "grid" | "list";
  setViewMode: (mode: "grid" | "list") => void;
}

export interface CreateProjectPayload {
  name: string;
  version: string;
  port: number;
  description: string;
  repoUrl: string;
  liveUrl: string;
  techStack: string[];
  teamMembers: string[];
}

/** Body of PUT /projects/{id} (UpdateProjectDTO). Does not change team members. */
export interface UpdateProjectPayload {
  name: string;
  version: string;
  /** null = no port. */
  port: number | null;
  description: string;
  repoUrl: string;
  liveUrl: string;
  techStack: string[];
  status: EditableProjectStatus;
}
