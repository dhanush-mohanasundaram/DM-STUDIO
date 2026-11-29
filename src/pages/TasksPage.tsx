import { useMemo, useState, type FormEvent } from 'react';
import { CalendarDays, Circle, Plus, Search, Trash2, X, Check } from 'lucide-react';
import type { Task, TaskPriority } from '../lib/tasks';

type TaskFilter = 'all' | 'open' | 'today' | 'done';

const filters: Array<{ id: TaskFilter; label: string }> = [
  { id: 'all', label: 'All tasks' },
  { id: 'open', label: 'To do' },
  { id: 'today', label: 'Due today' },
  { id: 'done', label: 'Completed' },
];

const priorityOptions: Array<{ value: TaskPriority; label: string }> = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

interface TasksPageProps {
  tasks: Task[];
  today: string;
  storageReady: boolean;
  storageLoadFailed: boolean;
  storageError: string | null;
  canWriteTasks: boolean;
  onCreateTask: (task: Omit<Task, 'id' | 'createdAt' | 'status'>) => boolean;
  onToggleTask: (task: Task) => void;
  onDeleteTask: (task: Task) => void;
  onDismissError: () => void;
}

export function TasksPage({
  tasks,
  today,
  storageReady,
  storageLoadFailed,
  storageError,
  canWriteTasks,
  onCreateTask,
  onToggleTask,
  onDeleteTask,
  onDismissError,
}: TasksPageProps) {
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [query, setQuery] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const visibleTasks = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return tasks
      .filter((task) => {
        if (filter === 'open' && task.status !== 'open') return false;
        if (filter === 'done' && task.status !== 'done') return false;
        if (filter === 'today' && (task.status !== 'open' || task.dueDate !== today)) return false;
        return normalizedQuery.length === 0 || task.title.toLocaleLowerCase().includes(normalizedQuery);
      })
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === 'open' ? -1 : 1;
        if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
        if (a.dueDate) return -1;
        if (b.dueDate) return 1;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [filter, query, tasks, today]);

  function submitTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const title = String(data.get('title') ?? '').trim();
    if (!title) return;
    const rawPriority = String(data.get('priority') ?? 'medium');
    const priority = priorityOptions.find((option) => option.value === rawPriority)?.value ?? 'medium';
    const rawEstimate = Number(data.get('estimatedMinutes'));
    const estimatedMinutes = Number.isFinite(rawEstimate) && rawEstimate > 0 ? rawEstimate : null;
    const created = onCreateTask({
      title,
      priority,
      dueDate: String(data.get('dueDate') ?? '') || null,
      category: String(data.get('category') ?? 'Personal'),
      estimatedMinutes,
    });
    if (created) {
      form.reset();
      setIsAdding(false);
    }
  }

  const openCount = tasks.filter((task) => task.status === 'open').length;
  return (
    <section className="tasks-page">
      {storageError && (
        <div className="storage-alert" role="alert">
          <span>{storageError}</span>
          {!storageLoadFailed && <button type="button" onClick={onDismissError} aria-label="Dismiss error"><X size={15} /></button>}
        </div>
      )}
      <header className="page-header">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" /> PERSONAL OS</div>
          <h1>Tasks</h1>
          <p className="page-subtitle">A clear list of what you’ve committed to move forward.</p>
        </div>
        <button className="button button-primary" type="button" disabled={!canWriteTasks} onClick={() => setIsAdding((value) => !value)}>
          {isAdding ? <X size={15} /> : <Plus size={15} />}{isAdding ? 'Cancel' : 'New task'}
        </button>
      </header>

      {isAdding && (
        <form className="add-task-form surface-card" onSubmit={submitTask}>
          <label className="sr-only" htmlFor="task-title">Task name</label>
          <input id="task-title" name="title" autoFocus maxLength={160} placeholder="What needs to get done?" required />
          <label className="sr-only" htmlFor="task-date">Due date</label>
          <input id="task-date" name="dueDate" type="date" />
          <label className="sr-only" htmlFor="task-priority">Priority</label>
          <select id="task-priority" name="priority" defaultValue="medium">
            {priorityOptions.map((option) => <option key={option.value} value={option.value}>{option.label} priority</option>)}
          </select>
          <label className="sr-only" htmlFor="task-category">Category</label>
          <select id="task-category" name="category" defaultValue="Personal">
            {['Personal', 'Career', 'Build', 'Learning'].map((category) => <option key={category}>{category}</option>)}
          </select>
          <label className="sr-only" htmlFor="task-estimate">Estimated minutes</label>
          <input id="task-estimate" name="estimatedMinutes" type="number" min="5" max="600" step="5" placeholder="Minutes" />
          <button className="button button-primary button-small" type="submit" disabled={!canWriteTasks}><Plus size={14} /> Add task</button>
        </form>
      )}

      <div className="task-toolbar">
        <div className="filter-tabs" role="group" aria-label="Filter tasks">
          {filters.map((item) => (
            <button key={item.id} className={`filter-tab ${filter === item.id ? 'selected' : ''}`} onClick={() => setFilter(item.id)} type="button" aria-pressed={filter === item.id}>
              {item.label}{item.id === 'open' && openCount > 0 && <span className="filter-count">{openCount}</span>}
            </button>
          ))}
        </div>
        <label className="task-search">
          <Search size={15} />
          <input id="task-search" aria-label="Search tasks" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a task…" />
          {query && <button type="button" aria-label="Clear search" onClick={() => setQuery('')}><X size={14} /></button>}
        </label>
      </div>

      <section className="surface-card task-list-card">
        {!storageReady ? (
          <div className="empty-state"><span className="loading-dot" /> Loading your workspace…</div>
        ) : storageLoadFailed ? (
          <div className="empty-state task-empty"><strong>Couldn’t load your tasks.</strong><span>Editing is disabled to protect saved data.</span></div>
        ) : visibleTasks.length === 0 ? (
          <div className="empty-state task-empty">
            <span className="empty-icon"><Circle size={20} /></span>
            <strong>{query ? 'No matching tasks.' : 'Nothing here yet.'}</strong>
            <span>{query ? 'Try another search.' : 'Add a task whenever you’re ready.'}</span>
            {!query && <button className="button button-secondary button-small" type="button" disabled={!canWriteTasks} onClick={() => setIsAdding(true)}><Plus size={14} /> Add a task</button>}
          </div>
        ) : (
          <ul className="task-list">
            {visibleTasks.map((task) => (
              <li className={`task-row ${task.status === 'done' ? 'task-complete' : ''}`} key={task.id}>
                <button type="button" className={`task-check ${task.status === 'done' ? 'checked' : ''}`} aria-label={task.status === 'done' ? `Reopen ${task.title}` : `Complete ${task.title}`} onClick={() => onToggleTask(task)}>
                  {task.status === 'done' ? <Check size={12} /> : <Circle size={17} />}
                </button>
                <span className="task-title">{task.title}</span>
                <span className="task-category">{task.category ?? 'Personal'}</span>
                <span className={`priority-dot priority-${task.priority}`} role="img" aria-label={`${task.priority} priority`} />
                <span className="task-estimate">{task.estimatedMinutes ? `${task.estimatedMinutes} min` : '—'}</span>
                <span className="task-date"><CalendarDays size={13} />{formatDueDate(task.dueDate)}</span>
                <button type="button" className="task-delete" aria-label={`Delete ${task.title}`} onClick={() => onDeleteTask(task)}><Trash2 size={14} /></button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="local-note"><span className="local-dot" /> Saved locally on this device. Task views and recurrence are planned.</p>
    </section>
  );
}

function formatDueDate(date: string | null): string {
  if (!date) return 'No due date';
  const today = new Date();
  const todayText = localDateString(today);
  if (date === todayText) return 'Today';
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  if (date === localDateString(tomorrow)) return 'Tomorrow';
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(`${date}T00:00:00`));
}

function localDateString(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
