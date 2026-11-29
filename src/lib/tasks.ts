export type TaskStatus = 'open' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';

export interface Task {
  id: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  createdAt: string;
  category?: string;
  estimatedMinutes?: number | null;
}

const STORAGE_KEY = 'dm-studio.tasks.v1';

function isTask(value: unknown): value is Task {
  if (typeof value !== 'object' || value === null) return false;

  const task = value as Record<string, unknown>;
  return (
    typeof task.id === 'string' &&
    typeof task.title === 'string' &&
    (task.status === 'open' || task.status === 'done') &&
    (task.priority === 'low' ||
      task.priority === 'medium' ||
      task.priority === 'high') &&
    (task.dueDate === null || typeof task.dueDate === 'string') &&
    typeof task.createdAt === 'string' &&
    (task.category === undefined || typeof task.category === 'string') &&
    (task.estimatedMinutes === undefined ||
      task.estimatedMinutes === null ||
      (typeof task.estimatedMinutes === 'number' && task.estimatedMinutes > 0))
  );
}

export function readTasks(storage: Pick<Storage, 'getItem'>): Task[] {
  const serialized = storage.getItem(STORAGE_KEY);
  if (serialized === null) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(serialized);
  } catch {
    throw new Error('Saved tasks are unreadable. Your data was not changed.');
  }
  if (!Array.isArray(parsed) || !parsed.every(isTask)) {
    throw new Error('Saved tasks are invalid. Your data was not changed.');
  }

  return parsed;
}

export function writeTasks(
  storage: Pick<Storage, 'setItem'>,
  tasks: Task[],
): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}
