import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import {
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  Command,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import dmMonogram from './assets/dm-monogram.png';
import { ModulePage } from './pages/ModulePage';
import { OverviewPage } from './pages/OverviewPage';
import { TasksPage } from './pages/TasksPage';
import { navigationGroups, navigationItemById, systemNavigationItems, type ModuleId } from './lib/navigation';
import { captureKindLabels, readCaptures, writeCaptures, type Capture, type CaptureKind } from './lib/captures';
import { readTasks, writeTasks, type Task, type TaskPriority } from './lib/tasks';
import {
  isNativeDesktop,
  listNativeCaptures,
  listNativeTasks,
  saveNativeCaptures,
  saveNativeTasks,
} from './lib/nativeDb';

type QuickAddKind = 'task' | CaptureKind;
type NewTaskFields = Omit<Task, 'id' | 'createdAt' | 'status'>;

const priorities: TaskPriority[] = ['low', 'medium', 'high'];
const captureKinds: CaptureKind[] = ['idea', 'note', 'goal', 'project', 'resource', 'reminder', 'expense'];

interface PaletteItem {
  id: string;
  title: string;
  detail: string;
  module?: ModuleId;
  quickAddKind?: QuickAddKind;
}

const quickActions: PaletteItem[] = [
  { id: 'create-task', title: 'Create a task', detail: 'Quick action · Task', quickAddKind: 'task' },
  { id: 'capture-idea', title: 'Capture an idea', detail: 'Quick action · Idea', quickAddKind: 'idea' },
  { id: 'create-note', title: 'Capture a note', detail: 'Quick action · Note', quickAddKind: 'note' },
  { id: 'capture-goal', title: 'Capture a goal idea', detail: 'Quick action · Goal', quickAddKind: 'goal' },
  { id: 'capture-project', title: 'Capture a project idea', detail: 'Quick action · Project', quickAddKind: 'project' },
  { id: 'capture-resource', title: 'Save a resource', detail: 'Quick action · Resource', quickAddKind: 'resource' },
  { id: 'capture-reminder', title: 'Capture a reminder', detail: 'Quick action · Reminder', quickAddKind: 'reminder' },
  { id: 'capture-expense', title: 'Capture an expense note', detail: 'Inbox note only · No transaction recorded', quickAddKind: 'expense' },
];

function localDateString(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [captures, setCaptures] = useState<Capture[]>([]);
  const [activeModule, setActiveModule] = useState<ModuleId>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<string[]>(['COMMAND', 'LIFE']);
  const [storageReady, setStorageReady] = useState(false);
  const [storageLoadFailed, setStorageLoadFailed] = useState(false);
  const [captureLoadFailed, setCaptureLoadFailed] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddKind, setQuickAddKind] = useState<QuickAddKind>('task');
  const [quickAddDueDate, setQuickAddDueDate] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCommandIndex, setSelectedCommandIndex] = useState(0);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const searchFocusPending = useRef(false);
  const globalSearchRef = useRef<HTMLInputElement>(null);
  const canWriteTasks = storageReady && !storageLoadFailed;
  const canWriteCaptures = storageReady && !captureLoadFailed;
  const today = localDateString(new Date());
  const activeItem = navigationItemById[activeModule];

  useEffect(() => {
    async function loadData() {
      if (isNativeDesktop()) {
        try {
          const [nativeTasks, nativeCaptures] = await Promise.all([
            listNativeTasks(),
            listNativeCaptures(),
          ]);
          let browserTasks: Task[] = [];
          let browserCaptures: Capture[] = [];
          try {
            browserTasks = readTasks(window.localStorage);
          } catch {
            // Native data is authoritative; unreadable browser cache is left untouched.
          }
          try {
            browserCaptures = readCaptures(window.localStorage);
          } catch {
            // Native data is authoritative; unreadable browser cache is left untouched.
          }

          const tasksToUse = nativeTasks.length > 0 ? nativeTasks : browserTasks;
          const capturesToUse = nativeCaptures.length > 0 ? nativeCaptures : browserCaptures;
          setTasks(tasksToUse);
          setCaptures(capturesToUse);
          if (nativeTasks.length === 0 && browserTasks.length > 0) await saveNativeTasks(browserTasks);
          if (nativeCaptures.length === 0 && browserCaptures.length > 0) await saveNativeCaptures(browserCaptures);
        } catch (error) {
          setStorageLoadFailed(true);
          setCaptureLoadFailed(true);
          const message = error instanceof Error ? error.message : 'Could not open the local desktop database.';
          setStorageError(message);
          setCaptureError(message);
        }
      } else {
        try {
          setTasks(readTasks(window.localStorage));
        } catch (error) {
          setStorageLoadFailed(true);
          setStorageError(error instanceof Error ? error.message : 'Could not load saved tasks.');
        }

        try {
          setCaptures(readCaptures(window.localStorage));
        } catch (error) {
          setCaptureLoadFailed(true);
          setCaptureError(error instanceof Error ? error.message : 'Could not load saved captures.');
        }
      }
      setStorageReady(true);
    }
    void loadData();
  }, []);

  useEffect(() => {
    if (searchOpen && searchFocusPending.current) {
      searchFocusPending.current = false;
      globalSearchRef.current?.focus();
    }
  }, [searchOpen]);

  useEffect(() => {
    setSelectedCommandIndex(0);
  }, [searchQuery]);

  useEffect(() => {
    if (!toast) return;
    const timerId = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timerId);
  }, [toast]);

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchFocusPending.current = true;
        setSearchOpen(true);
        setQuickAddOpen(false);
      }
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'a') {
        event.preventDefault();
        openQuickAdd('task');
      }
      if (event.key === 'Escape') {
        setSearchOpen(false);
        setQuickAddOpen(false);
        setNotificationsOpen(false);
        setProfileOpen(false);
      }
    }
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  const openTasks = tasks.filter((task) => task.status === 'open').length;
  const searchResults = useMemo<PaletteItem[]>(() => {
    const term = searchQuery.trim().toLocaleLowerCase();
    const navigationResults = [
      ...navigationGroups.flatMap((group) => group.items),
      ...systemNavigationItems,
    ].map((item) => ({
      id: `navigate-${item.id}`,
      title: item.label,
      detail: `Go to ${navigationItemById[item.id].group}`,
      module: item.id,
    }));
    const taskResults = tasks
      .filter((task) => task.title.toLocaleLowerCase().includes(term))
      .map((task) => ({ id: `task-${task.id}`, title: task.title, detail: 'Saved task', module: 'tasks' as ModuleId }));
    const captureResults = captures
      .filter((capture) => capture.title.toLocaleLowerCase().includes(term))
      .map((capture) => ({ id: `capture-${capture.id}`, title: capture.title, detail: `Inbox · ${capture.kind}`, module: 'inbox' as ModuleId }));
    const commands = [...quickActions, ...taskResults, ...captureResults, ...navigationResults];
    if (!term) {
      const commonNavigation = navigationResults.filter((item) =>
        ['overview', 'my-day', 'inbox', 'tasks'].some((id) => item.id === `navigate-${id}`),
      );
      return [...quickActions.slice(0, 4), ...commonNavigation];
    }
    return commands
      .filter((item) => `${item.title} ${item.detail}`.toLocaleLowerCase().includes(term))
      .slice(0, 12);
  }, [captures, searchQuery, tasks]);

  function openQuickAdd(kind: QuickAddKind = 'task', dueDate = '') {
    setQuickAddKind(kind);
    setQuickAddDueDate(dueDate);
    setQuickAddOpen(true);
    setSearchOpen(false);
    setNotificationsOpen(false);
    setProfileOpen(false);
  }

  function commitTasks(nextTasks: Task[]): boolean {
    if (!canWriteTasks) return false;
    try {
      setTasks(nextTasks);
      setStorageError(null);
      if (isNativeDesktop()) {
        void saveNativeTasks(nextTasks).catch((error) => {
          setStorageError(error instanceof Error ? error.message : 'Could not save your task changes.');
        });
      } else {
        writeTasks(window.localStorage, nextTasks);
      }
      return true;
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : 'Could not save your task changes.');
      return false;
    }
  }

  function createTask(fields: NewTaskFields): boolean {
    const priority = priorities.includes(fields.priority) ? fields.priority : 'medium';
    const task: Task = {
      ...fields,
      priority,
      id: crypto.randomUUID(),
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    const saved = commitTasks([task, ...tasks]);
    if (saved) setToast('Task added to your workspace.');
    return saved;
  }

  function toggleTask(task: Task) {
    commitTasks(tasks.map((item) => item.id === task.id
      ? { ...item, status: item.status === 'done' ? 'open' : 'done' }
      : item));
  }

  function deleteTask(task: Task) {
    if (commitTasks(tasks.filter((item) => item.id !== task.id))) {
      setToast('Task deleted.');
    }
  }

  function commitCaptures(nextCaptures: Capture[]): boolean {
    if (!canWriteCaptures) return false;
    try {
      setCaptures(nextCaptures);
      setCaptureError(null);
      if (isNativeDesktop()) {
        void saveNativeCaptures(nextCaptures).catch((error) => {
          setCaptureError(error instanceof Error ? error.message : 'Could not save your capture.');
        });
      } else {
        writeCaptures(window.localStorage, nextCaptures);
      }
      return true;
    } catch (error) {
      setCaptureError(error instanceof Error ? error.message : 'Could not save your capture.');
      return false;
    }
  }

  function addCapture(title: string, kind: CaptureKind): boolean {
    const capture: Capture = {
      id: crypto.randomUUID(),
      kind,
      title,
      createdAt: new Date().toISOString(),
    };
    const saved = commitCaptures([capture, ...captures]);
    if (saved) setToast(`${captureKindLabels[kind]} saved to your inbox.`);
    return saved;
  }

  function deleteCapture(capture: Capture) {
    if (commitCaptures(captures.filter((item) => item.id !== capture.id))) {
      setToast('Capture removed.');
    }
  }

  function promoteCapture(capture: Capture) {
    if (createTask({
      title: capture.title,
      priority: 'medium',
      dueDate: null,
      category: capture.kind,
      estimatedMinutes: null,
    })) {
      commitCaptures(captures.filter((item) => item.id !== capture.id));
    }
  }

  function submitQuickAdd(fields: NewTaskFields | { title: string; kind: CaptureKind }) {
    if ('kind' in fields) {
      if (addCapture(fields.title, fields.kind)) setQuickAddOpen(false);
      return;
    }
    if (createTask(fields)) setQuickAddOpen(false);
  }

  function navigate(module: ModuleId) {
    setActiveModule(module);
    const group = navigationItemById[module].group;
    if (group !== 'SYSTEM') {
      setExpandedGroups((current) => current.includes(group) ? current : [...current, group]);
    }
    setSearchOpen(false);
    setNotificationsOpen(false);
    setProfileOpen(false);
  }

  function selectSearchResult(module: ModuleId) {
    navigate(module);
    setSearchQuery('');
  }

  function selectCommand(item: PaletteItem) {
    setSearchOpen(false);
    setSearchQuery('');
    if (item.quickAddKind) {
      openQuickAdd(item.quickAddKind);
    } else if (item.module) {
      selectSearchResult(item.module);
    }
  }

  function toggleGroup(label: string) {
    setExpandedGroups((current) =>
      current.includes(label)
        ? current.filter((group) => group !== label)
        : [...current, label],
    );
  }

  return (
    <div className={`app-shell ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      <aside className="sidebar">
        <div className="sidebar-brand-row">
          {!sidebarCollapsed && (
            <button className="brand" type="button" onClick={() => navigate('overview')} aria-label="DM Studio overview">
              <img src={dmMonogram} alt="" className="brand-monogram" />
              <span className="brand-name">DM <span>STUDIO</span></span>
            </button>
          )}
          {sidebarCollapsed && (
            <button className="brand brand-compact" type="button" onClick={() => navigate('overview')} aria-label="DM Studio overview">
              <img src={dmMonogram} alt="" className="brand-monogram" />
            </button>
          )}
          <button
            className="quiet-icon-button sidebar-collapse-button"
            type="button"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() => setSidebarCollapsed((value) => !value)}
          >
            {sidebarCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
        </div>

        {!sidebarCollapsed && (
          <div className="workspace-switcher">
            <span className="workspace-avatar">DM</span>
            <span className="workspace-copy"><strong>My workspace</strong><small>Personal space</small></span>
            <ChevronDown size={14} />
          </div>
        )}

        <nav className="sidebar-navigation" aria-label="Main navigation">
          {navigationGroups.map((group) => {
            const expanded = expandedGroups.includes(group.label);
            return (
              <div className="nav-group" key={group.label}>
                <button
                  className="nav-group-toggle"
                  type="button"
                  aria-expanded={expanded}
                  aria-label={`${expanded ? 'Collapse' : 'Expand'} ${group.label} navigation`}
                  title={sidebarCollapsed ? group.label : undefined}
                  onClick={() => toggleGroup(group.label)}
                >
                  <span>{group.label}</span>
                  {expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                </button>
                {expanded && group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      className={`nav-item ${activeModule === item.id ? 'active' : ''}`}
                      key={item.id}
                      type="button"
                      title={sidebarCollapsed ? item.label : undefined}
                      aria-current={activeModule === item.id ? 'page' : undefined}
                      onClick={() => navigate(item.id)}
                    >
                      <Icon size={17} strokeWidth={1.8} />
                      {!sidebarCollapsed && <span>{item.label}</span>}
                      {!sidebarCollapsed && item.id === 'tasks' && openTasks > 0 && <span className="nav-count">{openTasks}</span>}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>

        <nav className="sidebar-system-navigation" aria-label="Workspace settings">
          {systemNavigationItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                className={`nav-item ${activeModule === item.id ? 'active' : ''}`}
                key={item.id}
                type="button"
                title={sidebarCollapsed ? item.label : undefined}
                aria-current={activeModule === item.id ? 'page' : undefined}
                onClick={() => navigate(item.id)}
              >
                <Icon size={17} strokeWidth={1.8} />
                {!sidebarCollapsed && <span>{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {!sidebarCollapsed && (
          <div className="sidebar-account">
            <div className="sidebar-data-status"><span /> Local data · this device</div>
            <button className="profile-row" type="button" onClick={() => navigate('profile')}>
              <span className="profile-avatar">DM</span>
              <span className="profile-copy"><strong>Profile</strong><small>Not configured</small></span>
              <ChevronRight size={14} />
            </button>
          </div>
        )}
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div className="topbar-leading">
            <button className="mobile-menu-button quiet-icon-button" type="button" aria-label="Toggle sidebar" onClick={() => setSidebarCollapsed((value) => !value)}><Menu size={17} /></button>
            <div className="breadcrumbs">
              <span>{activeItem.group}</span><span className="crumb-slash">/</span><strong>{activeItem.label}</strong>
            </div>
          </div>
          <div className="topbar-actions">
            <button className="search-trigger" type="button" aria-label="Open command palette" onClick={() => { searchFocusPending.current = true; setSearchOpen(true); setQuickAddOpen(false); }}>
              <Search size={15} /><span>Search workspace</span><kbd><Command size={10} /> K</kbd>
            </button>
            <button className="topbar-add button button-primary" type="button" onClick={() => openQuickAdd('task')}><Plus size={15} /><span>Quick add</span></button>
            <button className="quiet-icon-button topbar-icon" type="button" aria-label="Open AI Studio" title="AI Studio · not connected" onClick={() => navigate('ai-studio')}><Sparkles size={16} /></button>
            <div className="popover-anchor">
              <button className={`quiet-icon-button topbar-icon ${notificationsOpen ? 'pressed' : ''}`} type="button" aria-label="Notifications" aria-expanded={notificationsOpen} onClick={() => { setNotificationsOpen((value) => !value); setProfileOpen(false); }}>
                <Bell size={17} />
              </button>
              {notificationsOpen && <div className="popover notification-popover"><strong>Notifications are not configured</strong><span>Nothing is being monitored or sent yet.</span></div>}
            </div>
            <span className="topbar-divider" />
            <span className="topbar-date">{new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date())}</span>
            <div className="popover-anchor profile-anchor">
              <button className="topbar-profile" type="button" aria-label="Profile menu" aria-expanded={profileOpen} onClick={() => { setProfileOpen((value) => !value); setNotificationsOpen(false); }}>
                <span className="profile-avatar">DM</span><ChevronDown size={13} />
              </button>
              {profileOpen && (
                <div className="popover profile-popover">
                  <strong>Profile not configured</strong><span>Your workspace data stays on this device.</span>
                  <button type="button" onClick={() => navigate('profile')}>Open profile <ArrowGlyph /></button>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="page-content">
          {captureError && <div className="storage-alert" role="alert"><span>{captureError}</span>{!captureLoadFailed && <button type="button" onClick={() => setCaptureError(null)} aria-label="Dismiss error"><X size={15} /></button>}</div>}
          {activeModule !== 'tasks' && storageError && <div className="storage-alert" role="alert"><span>{storageError}</span></div>}
          {activeModule === 'overview' ? (
            <OverviewPage
              tasks={tasks}
              captures={captures.length}
              today={today}
              canWriteTasks={canWriteTasks}
              canWriteCaptures={canWriteCaptures}
              onCompleteTask={toggleTask}
              onAddTask={(dueDate) => openQuickAdd('task', dueDate)}
              onQuickTask={(title) => createTask({
                title,
                priority: 'medium',
                dueDate: null,
                category: 'Personal',
                estimatedMinutes: null,
              })}
              onNavigate={navigate}
              onCapture={addCapture}
            />
          ) : activeModule === 'tasks' ? (
            <TasksPage
              tasks={tasks}
              today={today}
              storageReady={storageReady}
              storageLoadFailed={storageLoadFailed}
              storageError={storageError}
              canWriteTasks={canWriteTasks}
              onCreateTask={createTask}
              onToggleTask={toggleTask}
              onDeleteTask={deleteTask}
              onDismissError={() => setStorageError(null)}
            />
          ) : (
            <ModulePage
              moduleId={activeModule}
              tasks={tasks}
              captures={captures}
              today={today}
              canWriteCaptures={canWriteCaptures}
              onAddTask={(dueDate) => openQuickAdd('task', dueDate)}
              onToggleTask={toggleTask}
              onDeleteCapture={deleteCapture}
              onPromoteCapture={promoteCapture}
              onQuickCapture={(kind) => openQuickAdd(kind)}
              onNavigate={navigate}
            />
          )}
        </div>
      </main>

      {quickAddOpen && (
        <QuickAddDialog
          initialKind={quickAddKind}
          initialDueDate={quickAddDueDate}
          canWriteTasks={canWriteTasks}
          canWriteCaptures={canWriteCaptures}
          onClose={() => setQuickAddOpen(false)}
          onSubmit={submitQuickAdd}
        />
      )}
      {searchOpen && (
        <div className="dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setSearchOpen(false); }}>
          <section className="search-dialog" role="dialog" aria-modal="true" aria-labelledby="global-search-heading">
            <h2 className="sr-only" id="global-search-heading">Command palette</h2>
            <label className="global-search-input">
              <Search size={18} />
              <input
                ref={globalSearchRef}
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowDown') {
                    event.preventDefault();
                    setSelectedCommandIndex((index) => Math.min(index + 1, searchResults.length - 1));
                  } else if (event.key === 'ArrowUp') {
                    event.preventDefault();
                    setSelectedCommandIndex((index) => Math.max(index - 1, 0));
                  } else if (event.key === 'Enter' && searchResults[selectedCommandIndex]) {
                    event.preventDefault();
                    selectCommand(searchResults[selectedCommandIndex]);
                  }
                }}
                placeholder="Search pages, tasks, captures, or actions…"
                aria-label="Search commands and workspace"
                aria-controls="command-results"
              />
              <kbd>ESC</kbd>
            </label>
            <p className="search-hint">{searchQuery.trim() ? 'Use ↑ and ↓ to select, then Enter to run.' : 'Quick actions and common destinations · ↑ ↓ to navigate'}</p>
            {searchResults.length ? (
              <ul className="search-results" id="command-results" role="listbox" aria-label="Command results">
                {searchResults.map((result, index) => (
                  <li key={result.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={selectedCommandIndex === index}
                      className={selectedCommandIndex === index ? 'command-selected' : ''}
                      onMouseEnter={() => setSelectedCommandIndex(index)}
                      onClick={() => selectCommand(result)}
                    >
                      <span className="search-result-icon"><Search size={14} /></span>
                      <span><strong>{result.title}</strong><small>{result.detail}</small></span>
                      {result.quickAddKind ? <kbd>↵</kbd> : <ArrowGlyph />}
                    </button>
                  </li>
                ))}
              </ul>
            ) : <p className="search-no-results">No matching commands, pages, tasks, or captures.</p>}
          </section>
        </div>
      )}
      {toast && <div className="toast-message" role="status"><Check size={15} />{toast}</div>}
    </div>
  );
}

function QuickAddDialog({
  initialKind,
  initialDueDate,
  canWriteTasks,
  canWriteCaptures,
  onClose,
  onSubmit,
}: {
  initialKind: QuickAddKind;
  initialDueDate: string;
  canWriteTasks: boolean;
  canWriteCaptures: boolean;
  onClose: () => void;
  onSubmit: (fields: NewTaskFields | { title: string; kind: CaptureKind }) => void;
}) {
  const [kind, setKind] = useState<QuickAddKind>(initialKind);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const title = String(data.get('title') ?? '').trim();
    if (!title) return;
    if (kind === 'task') {
      const rawPriority = String(data.get('priority') ?? 'medium');
      const priority = priorities.find((item) => item === rawPriority) ?? 'medium';
      const estimate = Number(data.get('estimatedMinutes'));
      onSubmit({
        title,
        priority,
        dueDate: String(data.get('dueDate') ?? '') || null,
        category: String(data.get('category') ?? 'Personal'),
        estimatedMinutes: Number.isFinite(estimate) && estimate > 0 ? estimate : null,
      });
    } else {
      onSubmit({ title, kind });
    }
  }

  return (
    <div className="dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="quick-add-dialog" role="dialog" aria-modal="true" aria-labelledby="quick-add-heading">
        <div className="dialog-header">
          <div><span className="panel-eyebrow">QUICK CAPTURE</span><h2 id="quick-add-heading">Add to your workspace</h2></div>
          <button className="quiet-icon-button" type="button" onClick={onClose} aria-label="Close dialog"><X size={17} /></button>
        </div>
        <form onSubmit={submit}>
          <label className="form-label" htmlFor="quick-add-kind">Capture as</label>
          <select id="quick-add-kind" value={kind} onChange={(event) => setKind(event.target.value as QuickAddKind)}>
            <option value="task" disabled={!canWriteTasks}>Task{!canWriteTasks ? ' · storage unavailable' : ''}</option>
            {captureKinds.map((captureKind) => <option value={captureKind} key={captureKind} disabled={!canWriteCaptures}>{captureKindLabels[captureKind]}{!canWriteCaptures ? ' · storage unavailable' : ''}</option>)}
          </select>
          <label className="form-label" htmlFor="quick-add-title">{kind === 'task' ? 'Task name' : 'Capture title'}</label>
          <input id="quick-add-title" name="title" autoFocus maxLength={180} placeholder={kind === 'task' ? 'What needs to get done?' : 'Add a short title…'} required />
          {(kind === 'expense' || kind === 'reminder') && (
            <p className="capture-kind-disclosure">
              {kind === 'expense'
                ? 'This saves an Inbox note only; it does not create a transaction or change a balance.'
                : 'This saves an Inbox note only; reminders are not scheduled or sent.'}
            </p>
          )}
          {kind === 'task' && (
            <div className="quick-add-fields">
              <div><label className="form-label" htmlFor="quick-add-due">Due date</label><input id="quick-add-due" name="dueDate" type="date" defaultValue={initialDueDate} /></div>
              <div><label className="form-label" htmlFor="quick-add-priority">Priority</label><select id="quick-add-priority" name="priority" defaultValue="medium"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></div>
              <div><label className="form-label" htmlFor="quick-add-category">Category</label><select id="quick-add-category" name="category" defaultValue="Personal">{['Personal', 'Career', 'Build', 'Learning'].map((category) => <option key={category}>{category}</option>)}</select></div>
              <div><label className="form-label" htmlFor="quick-add-estimate">Estimate (min)</label><input id="quick-add-estimate" name="estimatedMinutes" type="number" min="5" max="600" step="5" placeholder="Optional" /></div>
            </div>
          )}
          <div className="dialog-actions">
            <button className="button button-secondary" type="button" onClick={onClose}>Cancel</button>
            <button className="button button-primary" type="submit" disabled={kind === 'task' ? !canWriteTasks : !canWriteCaptures}>{kind === 'task' ? 'Add task' : 'Save capture'}</button>
          </div>
        </form>
      </section>
    </div>
  );
}

function ArrowGlyph() {
  return <span aria-hidden="true" className="arrow-glyph">↗</span>;
}

export default App;
