import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import {
  ArrowRight,
  CalendarDays,
  Check,
  Circle,
  Maximize2,
  MoveDown,
  MoveUp,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Settings2,
  Sparkles,
  Target,
  Timer,
  X,
} from 'lucide-react';
import { captureKindLabels, type CaptureKind } from '../lib/captures';
import {
  dashboardWidgetIds,
  defaultDashboardLayout,
  readDashboardLayout,
  writeDashboardLayout,
  type DashboardLayout,
  type DashboardWidgetId,
} from '../lib/dashboardLayout';
import type { ModuleId } from '../lib/navigation';
import type { Task } from '../lib/tasks';

interface OverviewPageProps {
  tasks: Task[];
  captures: number;
  today: string;
  canWriteTasks: boolean;
  canWriteCaptures: boolean;
  onCompleteTask: (task: Task) => void;
  onAddTask: (dueDate?: string) => void;
  onQuickTask: (title: string) => boolean;
  onNavigate: (module: ModuleId) => void;
  onCapture: (title: string, kind: CaptureKind) => boolean;
}

function formatToday(date: Date): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(date);
}

function isOverdue(task: Task, today: string): boolean {
  return task.status === 'open' && task.dueDate !== null && task.dueDate < today;
}

export function OverviewPage({
  tasks,
  captures,
  today,
  canWriteTasks,
  canWriteCaptures,
  onCompleteTask,
  onAddTask,
  onQuickTask,
  onNavigate,
  onCapture,
}: OverviewPageProps) {
  const todayTasks = tasks.filter((task) => task.dueDate === today);
  const completedToday = todayTasks.filter((task) => task.status === 'done').length;
  const overdueTasks = tasks.filter((task) => isOverdue(task, today));
  const upcomingTasks = tasks
    .filter((task) => task.status === 'open' && task.dueDate !== null && task.dueDate > today)
    .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''))
    .slice(0, 5);
  const remainingToday = todayTasks.filter((task) => task.status === 'open').length;
  const [dashboardLayout, setDashboardLayout] = useState<DashboardLayout>(defaultDashboardLayout);
  const [layoutReady, setLayoutReady] = useState(false);
  const [layoutLoadFailed, setLayoutLoadFailed] = useState(false);
  const [layoutError, setLayoutError] = useState<string | null>(null);
  const [customizeOpen, setCustomizeOpen] = useState(false);

  useEffect(() => {
    try {
      setDashboardLayout(readDashboardLayout(window.localStorage));
    } catch (error) {
      setLayoutLoadFailed(true);
      setLayoutError(error instanceof Error ? error.message : 'Dashboard preferences could not be loaded.');
    } finally {
      setLayoutReady(true);
    }
  }, []);

  function saveDashboardLayout(nextLayout: DashboardLayout) {
    if (!layoutReady || layoutLoadFailed) return;
    try {
      writeDashboardLayout(window.localStorage, nextLayout);
      setDashboardLayout(nextLayout);
      setLayoutError(null);
    } catch (error) {
      setLayoutError(error instanceof Error ? error.message : 'Dashboard preferences could not be saved.');
    }
  }

  function resetDashboardLayout() {
    try {
      writeDashboardLayout(window.localStorage, defaultDashboardLayout);
      setDashboardLayout(defaultDashboardLayout);
      setLayoutLoadFailed(false);
      setLayoutError(null);
    } catch (error) {
      setLayoutError(error instanceof Error ? error.message : 'Dashboard preferences could not be reset.');
    }
  }

  const widgets: Record<DashboardWidgetId, ReactNode> = {
    execution: (
      <section className="panel mission-panel">
        <PanelHeading
          icon={<Target size={15} />}
          eyebrow="EXECUTION CENTER"
          title="Today's plan"
          action="All tasks"
          onAction={() => onNavigate('tasks')}
        />
        <div className="mission-workspace">
          <div className="mission-task-column">
            {todayTasks.length ? (
              <>
                <div className="mission-summary">
                  <span>{remainingToday} remaining</span>
                  <span>{completedToday} of {todayTasks.length} complete</span>
                  <div className="mini-progress">
                    <span style={{ width: `${Math.round((completedToday / todayTasks.length) * 100)}%` }} />
                  </div>
                </div>
                <ul className="mission-list">
                  {todayTasks.slice(0, 7).map((task) => (
                    <li className={`mission-row ${task.status === 'done' ? 'is-complete' : ''}`} key={task.id}>
                      <button
                        className={`mission-check ${task.status === 'done' ? 'checked' : ''}`}
                        type="button"
                        aria-label={task.status === 'done' ? `Reopen ${task.title}` : `Complete ${task.title}`}
                        disabled={!canWriteTasks}
                        onClick={() => onCompleteTask(task)}
                      >
                        {task.status === 'done' ? <Check size={13} /> : <Circle size={16} />}
                      </button>
                      <span className="mission-title">{task.title}</span>
                      <span className={`priority-label priority-${task.priority}`}>{task.priority}</span>
                      <span className="mission-duration">{task.estimatedMinutes ? `${task.estimatedMinutes}m` : '—'}</span>
                    </li>
                  ))}
                </ul>
                {todayTasks.length > 7 && (
                  <button className="mission-more" type="button" onClick={() => onNavigate('tasks')}>
                    View all {todayTasks.length} planned tasks <ArrowRight size={13} />
                  </button>
                )}
              </>
            ) : (
              <EmptyState
                title="Your plan is open"
                detail="Add a task for today when you are ready to decide what matters."
                action="Plan a task"
                disabled={!canWriteTasks}
                onAction={() => onAddTask(today)}
              />
            )}
          </div>
          <FocusWorkspace tasks={todayTasks} />
        </div>
        {todayTasks.length > 0 && (
          <button className="mission-plan-action" type="button" disabled={!canWriteTasks} onClick={() => onAddTask(today)}>
            <Plus size={13} /> Add to today's plan
          </button>
        )}
      </section>
    ),
    upcoming: (
      <section className="panel schedule-panel">
        <PanelHeading
          icon={<CalendarDays size={15} />}
          eyebrow="PLANNING"
          title="Coming into view"
          action="Open planner"
          onAction={() => onNavigate('planner')}
        />
        {overdueTasks.length > 0 && (
          <div className="overdue-summary">
            <strong>{overdueTasks.length} overdue</strong>
            <span>Review tasks whose due dates have passed.</span>
            <button type="button" onClick={() => onNavigate('tasks')}>Review <ArrowRight size={12} /></button>
          </div>
        )}
        {upcomingTasks.length ? (
          <ol className="upcoming-task-list timeline-list">
            {upcomingTasks.map((task) => (
              <li key={task.id}>
                <span className="upcoming-task-date">{formatShortDate(task.dueDate)}</span>
                <span className="timeline-marker" aria-hidden="true" />
                <span className="upcoming-task-title">{task.title}</span>
              </li>
            ))}
          </ol>
        ) : (
          <EmptyState title="Your timeline is clear" detail="Only tasks with real due dates appear here." />
        )}
        <p className="panel-footnote">Calendar events and time blocks are not connected. This view uses saved task dates only.</p>
      </section>
    ),
    capture: (
      <QuickCaptureCard
        canWriteTasks={canWriteTasks}
        canWriteCaptures={canWriteCaptures}
        onCapture={onCapture}
        onCreateTask={onQuickTask}
        onOpenInbox={() => onNavigate('inbox')}
      />
    ),
    systems: (
      <section className="panel overview-systems-panel">
        <PanelHeading icon={<Target size={15} />} eyebrow="PERSONAL PROGRESS" title="Your progress landscape" />
        <p className="landscape-note">A map of the systems you can build here. No scores or progress are shown until you add real records.</p>
        <div className="progress-landscape">
          <SystemLink title="Goals & Vision" status="No goals yet" onClick={() => onNavigate('goals')} />
          <SystemLink title="Career OS" status="Not configured" onClick={() => onNavigate('career-os')} />
          <SystemLink title="Skills & Learning" status="No records yet" onClick={() => onNavigate('skills')} />
          <SystemLink title="DSA & Interviews" status="No records yet" onClick={() => onNavigate('dsa')} />
          <SystemLink title="Project Studio" status="No projects yet" onClick={() => onNavigate('projects')} />
          <SystemLink title="Freelance HQ" status="Not configured" onClick={() => onNavigate('freelance')} />
          <SystemLink title="Personal" status="Not configured" onClick={() => onNavigate('personal')} />
          <SystemLink title="Finance OS" status="Not configured" onClick={() => onNavigate('finance')} />
        </div>
      </section>
    ),
    intelligence: (
      <section className="panel integration-card">
        <PanelHeading icon={<Sparkles size={15} />} eyebrow="INTELLIGENCE" title="AI & integrations" />
        <div className="intelligence-summary">
          <span><i className="system-status-dot" /> No AI provider or calendar connection</span>
          <p>Connect a provider before asking AI to work with context you select. No insights are generated yet.</p>
        </div>
        <div className="intelligence-actions">
          <button className="subtle-link" type="button" onClick={() => onNavigate('ai-studio')}>Configure AI <ArrowRight size={13} /></button>
          <button className="subtle-link" type="button" onClick={() => onNavigate('integrations')}>Manage integrations <ArrowRight size={13} /></button>
        </div>
      </section>
    ),
  };

  return (
    <section className="overview-page">
      <header className="overview-header">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" /> DM STUDIO <span className="eyebrow-separator">/</span> COMMAND CENTER</div>
          <h1>Your day, in focus.</h1>
          <p className="page-subtitle">A clear view of your commitments, space to think, and the next step you choose.</p>
          <div className="day-signals" role="group" aria-label="Today's workspace summary">
            <span className="day-signal-date"><CalendarDays size={13} />{formatToday(new Date())}</span>
            <span><strong>{remainingToday}</strong> open</span>
            <span><strong>{completedToday}</strong> complete</span>
            <span className={overdueTasks.length ? 'day-signal-warning' : ''}><strong>{overdueTasks.length}</strong> overdue</span>
            <button type="button" onClick={() => onNavigate('inbox')}><strong>{captures}</strong> in inbox</button>
          </div>
        </div>
        <div className="overview-header-actions">
          <button
            className="button button-secondary"
            type="button"
            disabled={!layoutReady || layoutLoadFailed}
            onClick={() => setCustomizeOpen(true)}
          >
            <Settings2 size={14} /> Customize
          </button>
          <button className="button button-primary" type="button" disabled={!canWriteTasks} onClick={() => onAddTask()}>
            <Plus size={15} /> New task
          </button>
        </div>
      </header>

      {layoutError && (
        <div className="storage-alert" role="alert">
          <span>{layoutError}</span>
          {layoutLoadFailed && (
            <button className="button button-secondary" type="button" onClick={resetDashboardLayout}>
              Reset dashboard preferences
            </button>
          )}
        </div>
      )}

      <div className="dashboard-grid">
        {dashboardLayout.order
          .filter((id) => !dashboardLayout.hidden.includes(id))
          .map((id) => (
            <div
              className={`dashboard-widget dashboard-widget-${id}${dashboardLayout.wide.includes(id) ? ' is-wide' : ''}`}
              key={id}
            >
              {widgets[id]}
            </div>
          ))}
        {dashboardLayout.hidden.length === dashboardWidgetIds.length && (
          <div className="panel dashboard-hidden-empty">
            <strong>All dashboard widgets are hidden</strong>
            <span>Customize your dashboard to show the sections you need.</span>
            <button className="inline-action" type="button" onClick={() => setCustomizeOpen(true)}>
              <Settings2 size={13} /> Customize dashboard
            </button>
          </div>
        )}
      </div>

      {customizeOpen && (
        <DashboardCustomizeDialog
          layout={dashboardLayout}
          onChange={saveDashboardLayout}
          onClose={() => setCustomizeOpen(false)}
        />
      )}
    </section>
  );
}

const widgetLabels: Record<DashboardWidgetId, string> = {
  execution: "Today's plan",
  upcoming: 'Planning timeline',
  capture: 'Quick capture',
  systems: 'Progress landscape',
  intelligence: 'AI & integrations',
};

function DashboardCustomizeDialog({
  layout,
  onChange,
  onClose,
}: {
  layout: DashboardLayout;
  onChange: (layout: DashboardLayout) => void;
  onClose: () => void;
}) {
  function moveWidget(id: DashboardWidgetId, offset: -1 | 1) {
    const index = layout.order.indexOf(id);
    const targetIndex = index + offset;
    if (targetIndex < 0 || targetIndex >= layout.order.length) return;
    const order = [...layout.order];
    const current = order[index];
    const target = order[targetIndex];
    if (current === undefined || target === undefined) return;
    order[index] = target;
    order[targetIndex] = current;
    onChange({ ...layout, order });
  }

  function toggleList(id: DashboardWidgetId, list: 'hidden' | 'wide') {
    const values = layout[list];
    const updated = values.includes(id) ? values.filter((value) => value !== id) : [...values, id];
    onChange({ ...layout, [list]: updated });
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div className="dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="quick-add-dialog dashboard-customize-dialog" role="dialog" aria-modal="true" aria-labelledby="dashboard-customize-heading">
        <div className="dialog-header">
          <div>
            <span className="panel-eyebrow">OVERVIEW</span>
            <h2 id="dashboard-customize-heading">Customize dashboard</h2>
          </div>
          <button className="quiet-icon-button" type="button" onClick={onClose} aria-label="Close dashboard customization"><X size={17} /></button>
        </div>
        <p className="dashboard-customize-description">Changes save automatically on this device.</p>
        <ol className="dashboard-widget-list">
          {layout.order.map((id, index) => {
            const hidden = layout.hidden.includes(id);
            const wide = layout.wide.includes(id);
            const label = widgetLabels[id];
            return (
              <li key={id}>
                <span className="dashboard-widget-name">
                  <strong>{label}</strong>
                  <small>{hidden ? 'Hidden' : 'Visible'} · {wide ? 'Wide' : 'Default width'}</small>
                </span>
                <div className="dashboard-widget-controls">
                  <button
                    className="quiet-icon-button"
                    type="button"
                    aria-label={hidden ? `Show ${label}` : `Hide ${label}`}
                    onClick={() => toggleList(id, 'hidden')}
                  >
                    {hidden ? <Plus size={14} /> : <X size={14} />}
                  </button>
                  <button className="quiet-icon-button" type="button" aria-label={`Move ${label} up`} disabled={index === 0} onClick={() => moveWidget(id, -1)}>
                    <MoveUp size={14} />
                  </button>
                  <button className="quiet-icon-button" type="button" aria-label={`Move ${label} down`} disabled={index === layout.order.length - 1} onClick={() => moveWidget(id, 1)}>
                    <MoveDown size={14} />
                  </button>
                  <button
                    className={`widget-width-button${wide ? ' is-selected' : ''}`}
                    type="button"
                    aria-label={wide ? `Use default width for ${label}` : `Make ${label} wide`}
                    aria-pressed={wide}
                    onClick={() => toggleList(id, 'wide')}
                  >
                    {wide ? 'Wide' : 'Default'}
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
        <div className="dashboard-customize-footer">
          <button className="button button-secondary" type="button" onClick={() => onChange(defaultDashboardLayout)}>
            Reset to default
          </button>
          <button className="button button-primary" type="button" onClick={onClose}>Done</button>
        </div>
      </section>
    </div>
  );
}

function formatShortDate(date: string | null): string {
  if (!date) return 'No date';
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(`${date}T00:00:00`));
}

function PanelHeading({
  icon,
  eyebrow,
  title,
  action,
  onAction,
}: {
  icon: ReactNode;
  eyebrow: string;
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="panel-heading">
      <span className="panel-heading-icon">{icon}</span>
      <div className="panel-heading-copy">
        <span className="panel-eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
      </div>
      {action && onAction && <button className="panel-action" type="button" onClick={onAction} aria-label={action}>{action}<ArrowRight size={13} /></button>}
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
    <div className="panel-empty">
      <span className="panel-empty-icon"><Check size={16} /></span>
      <strong>{title}</strong>
      <span>{detail}</span>
      {action && onAction && <button className="inline-action" type="button" disabled={disabled} onClick={onAction}><Plus size={13} /> {action}</button>}
    </div>
  );
}

function SystemLink({ title, status, onClick }: { title: string; status: string; onClick: () => void }) {
  return (
    <button className="system-link" type="button" onClick={onClick}>
      <span className="system-link-content">
        <strong>{title}</strong>
        <small><i className="system-status-dot" />{status}</small>
      </span>
      <ArrowRight size={14} />
    </button>
  );
}

const focusDurations = [15, 25, 45, 60] as const;

function FocusWorkspace({ tasks }: { tasks: Task[] }) {
  const [durationMinutes, setDurationMinutes] = useState<number>(25);
  const [secondsRemaining, setSecondsRemaining] = useState(25 * 60);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [focusModeOpen, setFocusModeOpen] = useState(false);
  const availableTasks = tasks.filter((task) => task.status === 'open');
  const selectedTask = availableTasks.find((task) => task.id === selectedTaskId);
  const progress = (durationMinutes * 60 - secondsRemaining) / (durationMinutes * 60);
  const timerText = `${Math.floor(secondsRemaining / 60).toString().padStart(2, '0')}:${(secondsRemaining % 60).toString().padStart(2, '0')}`;
  const ringStyle = {
    background: `conic-gradient(var(--accent) ${Math.round(progress * 360)}deg, var(--border) ${Math.round(progress * 360)}deg)`,
  };

  useEffect(() => {
    if (!running || deadline === null) return;
    const updateRemaining = () => {
      setSecondsRemaining(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    };
    updateRemaining();
    const timerId = window.setInterval(updateRemaining, 1000);
    return () => window.clearInterval(timerId);
  }, [deadline, running]);

  useEffect(() => {
    if (running && secondsRemaining === 0) {
      setRunning(false);
      setDeadline(null);
      setCompleted(true);
    }
  }, [running, secondsRemaining]);

  useEffect(() => {
    if (!focusModeOpen) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setFocusModeOpen(false);
    }
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [focusModeOpen]);

  function startOrResume() {
    const remaining = secondsRemaining === 0 ? durationMinutes * 60 : secondsRemaining;
    setSecondsRemaining(remaining);
    setDeadline(Date.now() + remaining * 1000);
    setHasStarted(true);
    setCompleted(false);
    setRunning(true);
  }

  function pause() {
    if (deadline !== null) {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setSecondsRemaining(remaining);
      if (remaining === 0) setCompleted(true);
    }
    setDeadline(null);
    setRunning(false);
  }

  function reset() {
    setRunning(false);
    setDeadline(null);
    setHasStarted(false);
    setCompleted(false);
    setSecondsRemaining(durationMinutes * 60);
  }

  function updateDuration(value: string) {
    const nextDuration = Number(value);
    if (!focusDurations.some((duration) => duration === nextDuration)) return;
    setDurationMinutes(nextDuration);
    if (!running) {
      setSecondsRemaining(nextDuration * 60);
      setHasStarted(false);
      setCompleted(false);
    }
  }

  const timerLabel = running
    ? 'Pause session'
    : secondsRemaining === 0
      ? 'Start another session'
      : hasStarted
        ? 'Resume session'
        : 'Start focus';
  const timerAction = running
    ? <button className="button button-secondary" type="button" onClick={pause}><Pause size={14} /> {timerLabel}</button>
    : <button className="button button-primary" type="button" onClick={startOrResume}><Play size={14} /> {timerLabel}</button>;

  return (
    <>
      <aside className="focus-workspace" aria-label="Focus workspace">
        <div className="focus-workspace-heading">
          <span className="panel-eyebrow">FOCUS WORKSPACE</span>
          <button className="quiet-icon-button" type="button" aria-label="Open focus mode" onClick={() => setFocusModeOpen(true)}>
            <Maximize2 size={14} />
          </button>
        </div>
        <div className="focus-orbit" style={ringStyle}>
          <div className="focus-orbit-core">
            <Timer size={15} />
            <strong>{timerText}</strong>
            <span>{completed ? 'SESSION COMPLETE' : running ? 'IN SESSION' : `${durationMinutes} MINUTES`}</span>
          </div>
        </div>
        <label className="focus-task-label" htmlFor="focus-task">Focus on</label>
        <select
          id="focus-task"
          value={selectedTask?.id ?? ''}
          disabled={running || availableTasks.length === 0}
          onChange={(event) => setSelectedTaskId(event.target.value)}
        >
          <option value="">{availableTasks.length ? 'Choose a task (optional)' : 'No open task due today'}</option>
          {availableTasks.map((task) => <option value={task.id} key={task.id}>{task.title}</option>)}
        </select>
        <label className="focus-task-label" htmlFor="focus-duration">Session length</label>
        <select id="focus-duration" value={durationMinutes} disabled={running} onChange={(event) => updateDuration(event.target.value)}>
          {focusDurations.map((duration) => <option value={duration} key={duration}>{duration} minutes</option>)}
        </select>
        <div className="focus-workspace-actions">
          {timerAction}
          <button className="quiet-icon-button" type="button" aria-label="Reset focus session" disabled={secondsRemaining === durationMinutes * 60 && !running} onClick={reset}>
            <RotateCcw size={14} />
          </button>
        </div>
        <p className="focus-session-note" aria-live="polite">
          {completed
            ? 'Session complete. Take a break or begin another session.'
            : selectedTask
              ? `Session linked to ${selectedTask.title}.`
              : 'Choose a task or use this time for open-ended work.'}
        </p>
        <span className="focus-session-disclosure">This timer is not saved to session history.</span>
      </aside>

      {focusModeOpen && (
        <div className="dialog-backdrop focus-mode-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setFocusModeOpen(false); }}>
          <section className="focus-mode-dialog" role="dialog" aria-modal="true" aria-labelledby="focus-mode-heading">
            <button className="quiet-icon-button focus-mode-close" type="button" aria-label="Exit focus mode" onClick={() => setFocusModeOpen(false)}><X size={17} /></button>
            <span className="panel-eyebrow">DM STUDIO · FOCUS</span>
            <h2 id="focus-mode-heading">{selectedTask ? selectedTask.title : 'A little room for deep work'}</h2>
            <div className="focus-orbit focus-orbit-large" style={ringStyle}>
              <div className="focus-orbit-core">
                <Timer size={18} />
                <strong>{timerText}</strong>
                <span>{completed ? 'SESSION COMPLETE' : running ? 'IN SESSION' : `${durationMinutes} MINUTES`}</span>
              </div>
            </div>
            <p className="focus-mode-message" aria-live="polite">
              {completed ? 'Your timer finished. Pause, reflect, or start another session.' : 'Protect this time for one thing at a time.'}
            </p>
            <div className="focus-workspace-actions focus-mode-actions">
              {timerAction}
              <button className="button button-secondary" type="button" onClick={reset}><RotateCcw size={14} /> Reset</button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

function QuickCaptureCard({
  onCapture,
  onCreateTask,
  onOpenInbox,
  canWriteTasks,
  canWriteCaptures,
}: {
  onCapture: (title: string, kind: CaptureKind) => boolean;
  onCreateTask: (title: string) => boolean;
  onOpenInbox: () => void;
  canWriteTasks: boolean;
  canWriteCaptures: boolean;
}) {
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<'task' | CaptureKind>('idea');
  const kinds: Array<'task' | CaptureKind> = ['task', 'idea', 'note', 'goal', 'project', 'resource', 'reminder', 'expense'];

  function submitCapture(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    const saved = kind === 'task' ? onCreateTask(trimmed) : onCapture(trimmed, kind);
    if (saved) setTitle('');
  }

  return (
    <section className="panel capture-panel">
      <PanelHeading icon={<Plus size={15} />} eyebrow="QUICK CAPTURE" title="Capture something" action="Open inbox" onAction={onOpenInbox} />
      <form className="capture-form" onSubmit={submitCapture}>
        <label className="sr-only" htmlFor="overview-capture">Capture title</label>
        <input id="overview-capture" value={title} onChange={(event) => setTitle(event.target.value)} placeholder={kind === 'task' ? 'Task to add to your list…' : 'Write a thought or reminder…'} maxLength={180} disabled={kind === 'task' ? !canWriteTasks : !canWriteCaptures} />
        <div className="capture-controls">
          <label className="sr-only" htmlFor="capture-kind">Capture type</label>
          <select id="capture-kind" value={kind} onChange={(event) => setKind(event.target.value as 'task' | CaptureKind)} disabled={!canWriteTasks && !canWriteCaptures}>
            {kinds.map((captureKind) => <option value={captureKind} key={captureKind}>{captureKind === 'task' ? 'Task' : captureKindLabels[captureKind]}</option>)}
          </select>
          <button className="button button-primary button-small" type="submit" disabled={!title.trim() || (kind === 'task' ? !canWriteTasks : !canWriteCaptures)}><Plus size={13} /> {kind === 'task' ? 'Add task' : 'Save to inbox'}</button>
        </div>
      </form>
      <p className="capture-footnote">Tasks are added to your task list; other items are saved to the local inbox.</p>
    </section>
  );
}
