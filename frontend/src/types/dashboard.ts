import { AlertCircle, CheckCircle2, Flame } from "lucide-react";
import type { Project } from "./project";

export type DifficultyLevel = "LOW" | "MEDIUM" | "HIGH";

export interface Task {
  id: string;
  title: string;
  projectName: string;
  isCompleted: boolean;
  difficulty?: DifficultyLevel | null;
}

export interface DashboardUser {
  name: string;
  email: string;
  image: string | null;
}

export interface DashboardStats {
  activeProjects: number;
  teamMembers: number;
  completedTasks: number;
  productivity: number;
}

export interface DashboardProject {
  id: string;
  name: string;
  version: string;
  updatedAt: string;
  status: string;
  teamCount: number;
}

export interface DashboardData {
  user: DashboardUser;
  stats: DashboardStats;
  recentProjects: DashboardProject[];
  todayTasks: Task[];
}

export interface SystemEvent {
  id: number;
  action: string;
  user: string;
  time: string;
}

export interface AdminStats {
  totalUsers: number;
  newUsersToday: number;
  serverLoad: string;
  errorCount: number;
  activeSessions: number;
  /** Projects with status ACTIVE. */
  activeProjects: number;
  totalProjects: number;
  /** Latest registrations (up to 10), newest first. */
  systemEvents: SystemEvent[];
}

export interface CreateTaskDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  projects: Project[];
}

export interface DifficultySelectorProps {
  value: DifficultyLevel;
  onChange: (level: DifficultyLevel) => void;
}

export interface TasksCardProps {
  tasks: Task[];
  projects: Project[];
}

export interface Log {
  time: string;
  type: "INFO" | "ERROR" | "SUCCESS";
  msg: string;
}

export const themeConfig = {
  LOW: {
    bg: "bg-emerald-50/30",
    border: "border-emerald-100",
    accent: "text-emerald-600",
    ring: "focus:ring-emerald-100",
    button: "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200",
    icon: CheckCircle2,
    gradient: "from-emerald-50/50 to-white",
  },
  MEDIUM: {
    bg: "bg-amber-50/30",
    border: "border-amber-100",
    accent: "text-amber-600",
    ring: "focus:ring-amber-100",
    // amber-700: white text on amber-500 is unreadable (about 2:1 contrast).
    button: "bg-amber-700 hover:bg-amber-800 shadow-amber-200",
    icon: AlertCircle,
    gradient: "from-amber-50/50 to-white",
  },
  HIGH: {
    bg: "bg-rose-50/30",
    border: "border-rose-100",
    accent: "text-rose-600",
    ring: "focus:ring-rose-100",
    button: "bg-rose-600 hover:bg-rose-700 shadow-rose-200",
    icon: Flame,
    gradient: "from-rose-50/50 to-white",
  },
};
