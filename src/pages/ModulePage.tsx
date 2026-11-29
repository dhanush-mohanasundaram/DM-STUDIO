import { useEffect, useState, type MouseEvent, type ReactNode } from 'react';
import { isTauri } from '@tauri-apps/api/core';
import { openUrl } from '@tauri-apps/plugin-opener';
import {
  ArrowUpRight,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Github,
  Globe2,
  Linkedin,
  Plus,
  Sparkles,
  Timer,
} from 'lucide-react';
import { navigationItemById, type ModuleId } from '../lib/navigation';
import { captureKindLabels, type Capture, type CaptureKind } from '../lib/captures';
import type { Task } from '../lib/tasks';

type ModuleWithoutOverview = Exclude<ModuleId, 'overview' | 'tasks'>;

interface ModulePageProps {
  moduleId: ModuleWithoutOverview;
  tasks: Task[];
  captures: Capture[];
  today: string;
  canWriteCaptures: boolean;
  onAddTask: (dueDate?: string) => void;
  onToggleTask: (task: Task) => void;
  onDeleteCapture: (capture: Capture) => void;
  onPromoteCapture: (capture: Capture) => void;
  onQuickCapture: (kind: CaptureKind) => void;
  onNavigate: (module: ModuleId) => void;
}

const moduleDescriptions: Partial<Record<ModuleId, string>> = {
  personal: 'A private space for personal details, plans, and the routines you choose to track.',
  wellbeing: 'A private space for health and wellbeing information you choose to track.',
  'career-os': 'Set up career direction, preparation, applications, and professional growth.',
  roadmap: 'Build a learning roadmap from your own skills, goals, and study plans.',
  skills: 'Track skills, proficiency, learning, and evidence from your work.',
  dsa: 'Organize your problem practice, topics, attempts, and revision.',
  interviews: 'Prepare for interviews and keep your own questions, sessions, and feedback.',
  jobs: 'Track opportunities and application stages that you add.',
  internships: 'Track internship opportunities and follow-ups that you add.',
  resume: 'Manage your own resume versions and professional profile.',
  projects: 'Organize projects, milestones, tasks, requirements, and delivery.',
  'software-projects': 'Plan software projects and connect engineering work over time.',
  'ai-projects': 'Organize AI and machine-learning projects and research.',
  research: 'Collect research questions, sources, notes, and findings.',
  freelance: 'Manage your own leads, clients, proposals, and delivery.',
  business: 'Explore ventures and keep your business plans and decisions together.',
  knowledge: 'Connect notes, resources, research, and ideas to your work.',
  notes: 'Write notes and connect them to projects, goals, and learning.',
  resources: 'Save resources you want to revisit or use in your work.',
  ideas: 'Collect ideas and turn the ones you choose into next steps.',
  bookmarks: 'Keep useful links close to the work they support.',
  'ai-studio': 'Configure a provider before using AI with context you explicitly select.',
  agents: 'Design assistants and review their actions before connecting providers.',
  automation: 'Plan workflows and integrations; no automations run from this workspace yet.',
  analytics: 'Understand activity using records you actually create.',
  portfolio: 'Build a public-facing profile from work and achievements you choose.',
  'content-studio': 'Plan content and drafts for your professional presence.',
  achievements: 'Record accomplishments and milestones you want to remember.',
  finance: 'Track personal finances with private, user-entered records.',
  income: 'Record income when you choose to configure finance tracking.',
  expenses: 'Record expenses when you choose to configure finance tracking.',
  budgets: 'Set budgets from your own account and spending data.',
  'freelance-revenue': 'Track freelance revenue from your own clients and invoices.',
  settings: 'Manage application preferences and workspace data controls.',
  integrations: 'Connect services deliberately; no external integrations are active.',
  profile: 'Set up your workspace profile when you are ready.',
};

function localDateString(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function formatDay(date: string): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date(`${date}T00:00:00`));
}

export function ModulePage(props: ModulePageProps) {
  if (props.moduleId === 'my-day') return <MyDayPage {...props} />;
  if (props.moduleId === 'inbox') return <InboxPage {...props} />;
  if (props.moduleId === 'planner') return <PlannerPage {...props} />;
  if (props.moduleId === 'goals') return <GoalsPage {...props} />;
  if (props.moduleId === 'habits') return <HabitsPage {...props} />;
  if (props.moduleId === 'settings') return <SettingsPage />;
  if (props.moduleId === 'analytics') return <AnalyticsPage {...props} />;
  if (props.moduleId === 'portfolio') return <PortfolioPage />;
  return <ModuleEmptyPage {...props} />;
}

function PageHeader({
  moduleId,
  action,
  onAction,
}: {
  moduleId: ModuleWithoutOverview;
  action?: string;
  onAction?: () => void;
}) {
  const item = navigationItemById[moduleId];
  return (
    <header className="page-header">
      <div>
        <div className="eyebrow"><span className="eyebrow-dot" /> {item.group}</div>
        <h1>{item.label}</h1>
        <p className="page-subtitle">{moduleDescriptions[moduleId] ?? `A workspace for your ${item.label.toLowerCase()} records.`}</p>
      </div>
      {action && onAction && (
        <button className="button button-primary" type="button" onClick={onAction}>
          <Plus size={15} /> {action}
        </button>
      )}
    </header>
  );
}

function MyDayPage({ tasks, today, onAddTask, onToggleTask }: ModulePageProps) {
  const [seconds, setSeconds] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [reflection, setReflection] = useState('');
  const todaysTasks = tasks.filter((task) => task.dueDate === today);

  useEffect(() => {
    if (!running) return;
    const timerId = window.setInterval(() => {
      setSeconds((value) => Math.max(0, value - 1));
    }, 1000);
    return () => window.clearInterval(timerId);
  }, [running]);

  useEffect(() => {
    if (seconds === 0) setRunning(false);
  }, [seconds]);

  const minutes = Math.floor(seconds / 60).toString().padStart(2, '0');
  const remainingSeconds = (seconds % 60).toString().padStart(2, '0');

  return (
    <section className="module-page">
      <PageHeader moduleId="my-day" action="Plan today" onAction={() => onAddTask(today)} />
      <div className="my-day-grid">
        <section className="panel my-day-mission">
          <PanelHeading title="Today's priorities" detail={`${todaysTasks.length} tasks due today`} />
          {todaysTasks.length ? (
            <ul className="module-task-list">
              {todaysTasks.map((task) => (
                <li className={task.status === 'done' ? 'is-complete' : ''} key={task.id}>
                  <button type="button" className={`mission-check ${task.status === 'done' ? 'checked' : ''}`} onClick={() => onToggleTask(task)} aria-label={`${task.status === 'done' ? 'Reopen' : 'Complete'} ${task.title}`}>
                    {task.status === 'done' ? <Check size={13} /> : <span />}
                  </button>
                  <span>{task.title}</span>
                  <small>{task.priority}</small>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="No tasks planned for today" detail="Add a task with today's date to shape your plan." action="Plan today" onAction={() => onAddTask(today)} />}
        </section>

        <section className="panel focus-timer-panel">
          <span className="panel-eyebrow">FOCUS TIMER</span>
          <h2>Make space for deep work</h2>
          <div className="timer-display"><Timer size={18} />{minutes}:{remainingSeconds}</div>
          <div className="timer-actions">
            <button className="button button-primary" type="button" onClick={() => setRunning((value) => !value)}>{running ? 'Pause session' : seconds === 0 ? 'Start another' : 'Start focus'}</button>
            <button className="button button-secondary" type="button" onClick={() => { setRunning(false); setSeconds(25 * 60); }}>Reset</button>
          </div>
          <p className="panel-footnote">The timer is not saved or included in analytics yet.</p>
        </section>

        <section className="panel day-reflection-panel">
          <span className="panel-eyebrow">DAILY REVIEW</span>
          <h2>Make a note for later</h2>
          <textarea aria-label="Daily reflection" value={reflection} onChange={(event) => setReflection(event.target.value)} placeholder="What moved forward today? What should you carry into tomorrow?" rows={4} />
          <span className="panel-footnote">This reflection is only kept while this page is open.</span>
        </section>
      </div>
    </section>
  );
}

function InboxPage({ captures, onDeleteCapture, onPromoteCapture, onQuickCapture, canWriteCaptures }: ModulePageProps) {
  return (
    <section className="module-page">
      <PageHeader moduleId="inbox" action="Quick capture" onAction={() => onQuickCapture('idea')} />
      <section className="panel inbox-panel">
        <PanelHeading title="Captured items" detail="Saved on this device" />
        {captures.length ? (
          <ul className="capture-list">
            {captures.map((capture) => (
              <li key={capture.id}>
                <div className="capture-kind-icon">{capture.kind.slice(0, 1).toUpperCase()}</div>
                <div className="capture-record">
                  <strong>{capture.title}</strong>
                  <span>{captureKindLabels[capture.kind]} · {new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(capture.createdAt))}</span>
                </div>
                <button className="subtle-link" type="button" disabled={!canWriteCaptures} onClick={() => onPromoteCapture(capture)}>Make a task <ArrowRight size={13} /></button>
                <button className="quiet-icon-button" type="button" aria-label={`Delete ${capture.title}`} disabled={!canWriteCaptures} onClick={() => onDeleteCapture(capture)}>×</button>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="Your inbox is empty" detail="Capture an idea, note, task, or reminder whenever it comes to mind." action="Capture an idea" onAction={() => onQuickCapture('idea')} />
        )}
      </section>
      <p className="module-footnote">Captures are stored locally. Structured records for goals, projects, resources, and expenses are not implemented yet.</p>
    </section>
  );
}

function PlannerPage({ tasks, today, onAddTask, onToggleTask }: ModulePageProps) {
  const [activeView, setActiveView] = useState<'Day' | 'Week' | 'Month'>('Day');
  const [selectedDate, setSelectedDate] = useState(today);
  const selectedTasks = tasks
    .filter((task) => task.dueDate === selectedDate)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const selectedWeekDays = getCurrentWeek(selectedDate);
  const monthDate = new Date(`${selectedDate}T00:00:00`);
  const monthTasks = tasks.filter((task) => task.dueDate?.startsWith(`${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, '0')}`));

  return (
    <section className="module-page">
      <PageHeader moduleId="planner" action="Add task to date" onAction={() => onAddTask(selectedDate)} />
      <section className="panel planner-panel">
        <div className="planner-toolbar">
          <div className="planner-month-nav">
            <button type="button" className="quiet-icon-button" aria-label="Previous planner period" onClick={() => setSelectedDate(shiftDate(selectedDate, activeView, -1))}><ChevronLeft size={15} /></button>
            <div><h2>{new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(monthDate)}</h2><p>Only saved task dates are shown. Calendar integrations are not connected.</p></div>
            <button type="button" className="quiet-icon-button" aria-label="Next planner period" onClick={() => setSelectedDate(shiftDate(selectedDate, activeView, 1))}><ChevronRight size={15} /></button>
          </div>
          <div className="segmented-control" role="group" aria-label="Planner view">
            {(['Day', 'Week', 'Month'] as const).map((view) => <button key={view} type="button" className={activeView === view ? 'selected' : ''} aria-pressed={activeView === view} onClick={() => setActiveView(view)}>{view}</button>)}
          </div>
        </div>
        {activeView === 'Month' ? (
          <MonthGrid
            selectedDate={selectedDate}
            today={today}
            tasks={monthTasks}
            onSelect={setSelectedDate}
          />
        ) : activeView === 'Week' ? (
          <WeekGrid days={selectedWeekDays} selectedDate={selectedDate} tasks={tasks} onSelect={setSelectedDate} />
        ) : (
          <div className="planner-day-heading"><strong>{formatDay(selectedDate)}</strong><button className="subtle-link" type="button" onClick={() => setSelectedDate(today)}>Today</button></div>
        )}
        {activeView !== 'Month' && (
          <PlannerTaskList tasks={selectedTasks} onAddTask={() => onAddTask(selectedDate)} onToggleTask={onToggleTask} />
        )}
        {activeView === 'Month' && (
          <PlannerTaskList tasks={selectedTasks} onAddTask={() => onAddTask(selectedDate)} onToggleTask={onToggleTask} />
        )}
      </section>
    </section>
  );
}

function getCurrentWeek(today: string): string[] {
  const date = new Date(`${today}T00:00:00`);
  const offset = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - offset);
  return Array.from({ length: 7 }, (_, index) => {
    const current = new Date(date);
    current.setDate(date.getDate() + index);
    return localDateString(current);
  });
}

function shiftDate(value: string, view: 'Day' | 'Week' | 'Month', direction: -1 | 1): string {
  const date = new Date(`${value}T00:00:00`);
  if (view === 'Day') date.setDate(date.getDate() + direction);
  else if (view === 'Week') date.setDate(date.getDate() + direction * 7);
  else {
    const day = date.getDate();
    date.setDate(1);
    date.setMonth(date.getMonth() + direction);
    const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    date.setDate(Math.min(day, lastDay));
  }
  return localDateString(date);
}

function WeekGrid({ days, selectedDate, tasks, onSelect }: {
  days: string[];
  selectedDate: string;
  tasks: Task[];
  onSelect: (date: string) => void;
}) {
  return (
    <div className="week-grid">
      {days.map((day) => {
        const dayTasks = tasks.filter((task) => task.dueDate === day);
        const date = new Date(`${day}T00:00:00`);
        return (
          <button type="button" className={`week-day ${selectedDate === day ? 'selected' : ''}`} key={day} onClick={() => onSelect(day)}>
            <strong>{new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(date)}</strong>
            <span>{date.getDate()} {day === selectedDate ? '· Selected' : ''}</span>
            {dayTasks.length > 0 && <i>{dayTasks.length} {dayTasks.length === 1 ? 'task' : 'tasks'}</i>}
          </button>
        );
      })}
    </div>
  );
}

function MonthGrid({ selectedDate, today, tasks, onSelect }: {
  selectedDate: string;
  today: string;
  tasks: Task[];
  onSelect: (date: string) => void;
}) {
  const date = new Date(`${selectedDate}T00:00:00`);
  const firstDay = new Date(date.getFullYear(), date.getMonth(), 1);
  const daysInMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const offset = (firstDay.getDay() + 6) % 7;
  return (
    <div className="month-grid">
      {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, index) => <strong key={`${day}-${index}`}>{day}</strong>)}
      {Array.from({ length: offset }, (_, index) => <span className="month-blank" key={`blank-${index}`} />)}
      {Array.from({ length: daysInMonth }, (_, index) => {
        const day = index + 1;
        const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const count = tasks.filter((task) => task.dueDate === value).length;
        return (
          <button
            type="button"
            className={`${value === today ? 'month-today' : ''} ${value === selectedDate ? 'month-selected' : ''}`}
            aria-label={`${formatDay(value)}${count ? `, ${count} tasks` : ''}`}
            aria-pressed={value === selectedDate}
            key={day}
            onClick={() => onSelect(value)}
          >
            {day}{count > 0 && <small>{count}</small>}
          </button>
        );
      })}
    </div>
  );
}

function PlannerTaskList({ tasks, onAddTask, onToggleTask }: {
  tasks: Task[];
  onAddTask: () => void;
  onToggleTask: (task: Task) => void;
}) {
  return tasks.length ? (
    <ul className="planner-task-list">
      {tasks.map((task) => (
        <li key={task.id} className={task.status === 'done' ? 'is-complete' : ''}>
          <button type="button" className={`mission-check ${task.status === 'done' ? 'checked' : ''}`} aria-label={`${task.status === 'done' ? 'Reopen' : 'Complete'} ${task.title}`} onClick={() => onToggleTask(task)}>
            {task.status === 'done' ? <Check size={13} /> : <span />}
          </button>
          <span>{task.title}</span>
          <small>{task.priority}</small>
        </li>
      ))}
    </ul>
  ) : (
    <EmptyState title="No tasks on this date" detail="Choose a date and add a task to build your plan." action="Add task to this date" onAction={onAddTask} />
  );
}

function GoalsPage({ onQuickCapture, canWriteCaptures }: ModulePageProps) {
  return (
    <section className="module-page">
      <PageHeader moduleId="goals" action="Capture a goal" onAction={() => onQuickCapture('goal')} />
      <section className="panel empty-module-panel">
        <EmptyState
          title="No goals yet"
          detail="Capture a goal idea to your Inbox. Goal hierarchies, milestones, and progress tracking are not set up yet."
          action="Capture a goal idea"
          disabled={!canWriteCaptures}
          onAction={() => onQuickCapture('goal')}
        />
      </section>
    </section>
  );
}

function HabitsPage({ onQuickCapture, canWriteCaptures }: ModulePageProps) {
  return (
    <section className="module-page">
      <PageHeader moduleId="habits" action="Capture a routine idea" onAction={() => onQuickCapture('note')} />
      <section className="panel empty-module-panel">
        <EmptyState
          title="No routines configured"
          detail="Habit records and streaks are not set up yet. Capture a routine idea if you want to revisit it."
          action="Capture a routine idea"
          disabled={!canWriteCaptures}
          onAction={() => onQuickCapture('note')}
        />
      </section>
    </section>
  );
}

function AnalyticsPage({ tasks, today }: ModulePageProps) {
  const completed = tasks.filter((task) => task.status === 'done').length;
  const open = tasks.filter((task) => task.status === 'open').length;
  const overdue = tasks.filter((task) => task.status === 'open' && task.dueDate !== null && task.dueDate < today).length;
  return (
    <section className="module-page">
      <PageHeader moduleId="analytics" />
      <div className="module-kpi-grid">
        <MetricCard label="Tasks completed" value={String(completed)} note="From your saved task list" />
        <MetricCard label="Open tasks" value={String(open)} note="From your saved task list" />
        <MetricCard label="Overdue tasks" value={String(overdue)} note="Open tasks with past due dates" />
        <MetricCard label="Focus time" value="Not tracked" note="No focus sessions are saved" />
      </div>
      <section className="panel analytics-panel">
        <PanelHeading title="Task completion" detail="Calculated from saved tasks" />
        {tasks.length ? (
          <div className="analytics-bar"><span style={{ width: `${Math.round((completed / tasks.length) * 100)}%` }} /><strong>{Math.round((completed / tasks.length) * 100)}% complete</strong></div>
        ) : (
          <EmptyState title="No task activity yet" detail="Task analytics will appear after you add your own tasks." />
        )}
        <p className="panel-footnote">Other analytics will appear only when their source data is available.</p>
      </section>
    </section>
  );
}

function SettingsPage() {
  return (
    <section className="module-page">
      <PageHeader moduleId="settings" />
      <div className="settings-grid">
        <SettingsCard title="Appearance" description="The workspace is currently set to the light theme." value="Light theme" />
        <SettingsCard title="Profile" description="No personal profile has been configured." value="Not configured" />
        <SettingsCard title="Data management" description="Tasks and quick captures are stored in browser local storage." value="Local prototype" />
        <SettingsCard title="AI providers" description="No provider credentials are configured. AI features do not make network calls." value="Not connected" />
      </div>
      <p className="module-footnote">Profile editing, exports, notifications, and provider credentials are not available yet.</p>
    </section>
  );
}

function PortfolioPage() {
  const [openError, setOpenError] = useState<string | null>(null);

  async function openExternalProfile(event: MouseEvent<HTMLAnchorElement>, url: string) {
    if (!isTauri()) return;
    event.preventDefault();
    try {
      await openUrl(url);
      setOpenError(null);
    } catch (error) {
      setOpenError(error instanceof Error ? error.message : 'Could not open the external profile.');
    }
  }

  return (
    <section className="module-page">
      <PageHeader moduleId="portfolio" />
      {openError && <p className="storage-alert" role="alert">{openError}</p>}
      <div className="portfolio-links" aria-label="Public profile links">
        <a
          className="portfolio-link-card portfolio-link-featured"
          href="https://dhanush-mohanasundaram.github.io/MY-WEBISTE-2.0/"
          target="_blank"
          rel="noopener noreferrer"
          onClick={(event) => openExternalProfile(event, 'https://dhanush-mohanasundaram.github.io/MY-WEBISTE-2.0/')}
        >
          <span className="portfolio-link-icon"><Globe2 size={19} /></span>
          <span className="portfolio-link-copy">
            <small>PERSONAL WEBSITE</small>
            <strong>Visit my portfolio</strong>
            <span>dhanush-mohanasundaram.github.io/MY-WEBISTE-2.0</span>
          </span>
          <span className="portfolio-link-action">Open portfolio <ArrowUpRight size={15} /></span>
        </a>
        <a
          className="portfolio-link-card"
          href="https://www.linkedin.com/in/dhanush-dhanush7/"
          target="_blank"
          rel="noopener noreferrer"
          onClick={(event) => openExternalProfile(event, 'https://www.linkedin.com/in/dhanush-dhanush7/')}
        >
          <span className="portfolio-link-icon"><Linkedin size={18} /></span>
          <span className="portfolio-link-copy">
            <small>PROFESSIONAL NETWORK</small>
            <strong>LinkedIn</strong>
            <span>linkedin.com/in/dhanush-dhanush7</span>
          </span>
          <ArrowUpRight className="portfolio-link-arrow" size={16} />
        </a>
        <a
          className="portfolio-link-card"
          href="https://github.com/dhanush-mohanasundaram"
          target="_blank"
          rel="noopener noreferrer"
          onClick={(event) => openExternalProfile(event, 'https://github.com/dhanush-mohanasundaram')}
        >
          <span className="portfolio-link-icon"><Github size={18} /></span>
          <span className="portfolio-link-copy">
            <small>CODE & PROJECTS</small>
            <strong>GitHub</strong>
            <span>github.com/dhanush-mohanasundaram</span>
          </span>
          <ArrowUpRight className="portfolio-link-arrow" size={16} />
        </a>
      </div>
      <p className="module-footnote">These links open in a new tab on the web or in your system browser on desktop. DM Studio does not connect to or sync data from these accounts.</p>
    </section>
  );
}

function ModuleEmptyPage({ moduleId, canWriteCaptures, onQuickCapture, onNavigate }: ModulePageProps) {
  const item = navigationItemById[moduleId];
  const isAiModule = moduleId === 'ai-studio' || moduleId === 'agents';
  return (
    <section className="module-page">
      <PageHeader moduleId={moduleId} />
      {isAiModule && (
        <div className="integration-notice">
          <Sparkles size={16} />
          <span><strong>AI is not configured.</strong> This workspace makes no model calls. Connect a provider before using AI with selected context.</span>
        </div>
      )}
      <section className="panel empty-module-panel">
        <EmptyState
          title={moduleId === 'integrations' ? 'No integrations connected' : 'No data yet'}
          detail={`${moduleDescriptions[moduleId] ?? `Add your own ${item.label.toLowerCase()} records here.`} Nothing has been prefilled.`}
          action={isAiModule ? 'View integrations' : 'Capture a note'}
          disabled={!isAiModule && !canWriteCaptures}
          onAction={isAiModule ? () => onNavigate('integrations') : () => onQuickCapture('note')}
        />
      </section>
      {moduleId.startsWith('finance') || moduleId === 'income' || moduleId === 'expenses' || moduleId === 'budgets' || moduleId === 'freelance-revenue' ? (
        <p className="module-footnote">Financial information is user-controlled. Capturing a note does not create a transaction or alter a balance.</p>
      ) : (
        <p className="module-footnote">This module is a structural starting point. Records and specialized workflows are not implemented yet.</p>
      )}
    </section>
  );
}

function PanelHeading({ title, detail, icon }: { title: string; detail: string; icon?: ReactNode }) {
  return (
    <div className="module-panel-heading">
      <div className="module-panel-title">{icon && <span className="panel-heading-icon">{icon}</span>}<h2>{title}</h2></div>
      <span>{detail}</span>
    </div>
  );
}

function EmptyState({ title, detail, action, onAction, disabled = false }: {
  title: string;
  detail: string;
  action?: string;
  onAction?: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="module-empty-state">
      <span className="panel-empty-icon"><CheckCircle2 size={16} /></span>
      <strong>{title}</strong>
      <span>{detail}</span>
      {action && onAction && <button className="inline-action" type="button" disabled={disabled} onClick={onAction}><Plus size={13} />{action}</button>}
    </div>
  );
}

function MetricCard({ label, value, note }: { label: string; value: string; note: string }) {
  return <article className="module-metric-card"><span>{label}</span><strong>{value}</strong><small>{note}</small></article>;
}

function SettingsCard({ title, description, value }: { title: string; description: string; value: string }) {
  return <section className="panel settings-card"><span className="panel-eyebrow">{title.toUpperCase()}</span><strong>{value}</strong><p>{description}</p></section>;
}
