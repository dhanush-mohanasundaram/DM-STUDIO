import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  Archive,
  Award,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  CircleHelp,
  Code2,
  FileUser,
  FolderKanban,
  GraduationCap,
  Heart,
  Inbox,
  LayoutDashboard,
  ListTodo,
  NotebookPen,
  Settings2,
  Sparkles,
  Target,
  Timer,
  TrendingUp,
  UserRound,
  UsersRound,
} from 'lucide-react';

export type ModuleId =
  | 'overview'
  | 'my-day'
  | 'inbox'
  | 'tasks'
  | 'goals'
  | 'planner'
  | 'habits'
  | 'personal'
  | 'wellbeing'
  | 'career-os'
  | 'roadmap'
  | 'skills'
  | 'dsa'
  | 'interviews'
  | 'jobs'
  | 'internships'
  | 'resume'
  | 'projects'
  | 'software-projects'
  | 'ai-projects'
  | 'research'
  | 'freelance'
  | 'business'
  | 'knowledge'
  | 'notes'
  | 'resources'
  | 'ideas'
  | 'bookmarks'
  | 'ai-studio'
  | 'agents'
  | 'automation'
  | 'analytics'
  | 'portfolio'
  | 'content-studio'
  | 'achievements'
  | 'finance'
  | 'income'
  | 'expenses'
  | 'budgets'
  | 'freelance-revenue'
  | 'settings'
  | 'integrations'
  | 'profile';

export interface NavigationItem {
  id: ModuleId;
  label: string;
  icon: LucideIcon;
}

export interface NavigationGroup {
  label: string;
  items: NavigationItem[];
}

export const navigationGroups: NavigationGroup[] = [
  {
    label: 'COMMAND',
    items: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'my-day', label: 'My Day', icon: Timer },
      { id: 'inbox', label: 'Inbox / Capture', icon: Inbox },
    ],
  },
  {
    label: 'LIFE',
    items: [
      { id: 'tasks', label: 'Tasks', icon: ListTodo },
      { id: 'goals', label: 'Goals & Vision', icon: Target },
      { id: 'planner', label: 'Planner / Calendar', icon: CalendarDays },
      { id: 'habits', label: 'Habits & Routines', icon: Heart },
      { id: 'personal', label: 'Personal Management', icon: UserRound },
      { id: 'wellbeing', label: 'Health & Wellbeing', icon: Heart },
    ],
  },
  {
    label: 'CAREER',
    items: [
      { id: 'career-os', label: 'Career OS', icon: BriefcaseBusiness },
      { id: 'roadmap', label: 'Career Roadmap', icon: BookOpen },
      { id: 'skills', label: 'Skills & Learning', icon: Award },
      { id: 'dsa', label: 'DSA & Interview Prep', icon: Code2 },
      { id: 'interviews', label: 'Interview Preparation', icon: CircleHelp },
      { id: 'jobs', label: 'Job Applications', icon: FileUser },
      { id: 'internships', label: 'Internship Applications', icon: GraduationCap },
      { id: 'resume', label: 'Resume & Profile', icon: UserRound },
    ],
  },
  {
    label: 'BUILD',
    items: [
      { id: 'projects', label: 'Project Studio', icon: FolderKanban },
      { id: 'software-projects', label: 'Software Projects', icon: Code2 },
      { id: 'ai-projects', label: 'AI / ML Projects', icon: Sparkles },
      { id: 'research', label: 'Research', icon: NotebookPen },
      { id: 'freelance', label: 'Freelance HQ', icon: UsersRound },
      { id: 'business', label: 'Business & Ventures', icon: BriefcaseBusiness },
    ],
  },
  {
    label: 'KNOWLEDGE',
    items: [
      { id: 'knowledge', label: 'Knowledge Hub', icon: NotebookPen },
      { id: 'notes', label: 'Notes', icon: BookOpen },
      { id: 'resources', label: 'Resources', icon: Archive },
      { id: 'ideas', label: 'Ideas', icon: Sparkles },
      { id: 'bookmarks', label: 'Bookmarks', icon: Archive },
    ],
  },
  {
    label: 'INTELLIGENCE',
    items: [
      { id: 'ai-studio', label: 'AI Studio', icon: Sparkles },
      { id: 'agents', label: 'AI Agents', icon: CircleHelp },
      { id: 'automation', label: 'Automation', icon: Activity },
      { id: 'analytics', label: 'Analytics & Insights', icon: Activity },
    ],
  },
  {
    label: 'PERSONAL BRAND',
    items: [
      { id: 'portfolio', label: 'Portfolio', icon: Archive },
      { id: 'content-studio', label: 'Content Studio', icon: NotebookPen },
      { id: 'achievements', label: 'Achievements', icon: Award },
    ],
  },
  {
    label: 'FINANCE',
    items: [
      { id: 'finance', label: 'Personal Finance', icon: TrendingUp },
      { id: 'income', label: 'Income', icon: TrendingUp },
      { id: 'expenses', label: 'Expenses', icon: CircleHelp },
      { id: 'budgets', label: 'Budgets', icon: CalendarDays },
      { id: 'freelance-revenue', label: 'Freelance Revenue', icon: UsersRound },
    ],
  },
];

export const systemNavigationItems: NavigationItem[] = [
  { id: 'settings', label: 'Settings', icon: Settings2 },
  { id: 'integrations', label: 'Integrations', icon: Activity },
  { id: 'profile', label: 'Profile', icon: UserRound },
];

export const navigationItemById = Object.fromEntries(
  [...navigationGroups.flatMap((group) => group.items), ...systemNavigationItems].map(
    (item) => {
      const group = navigationGroups.find((candidate) =>
        candidate.items.some(({ id }) => id === item.id),
      )?.label ?? 'SYSTEM';
      return [item.id, { ...item, group }];
    },
  ),
) as Record<ModuleId, NavigationItem & { group: string }>;
