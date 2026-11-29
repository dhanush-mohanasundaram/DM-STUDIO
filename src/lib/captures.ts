export type CaptureKind = 'idea' | 'note' | 'goal' | 'project' | 'resource' | 'reminder' | 'expense';

export const captureKindLabels: Record<CaptureKind, string> = {
  idea: 'Idea',
  note: 'Note',
  goal: 'Goal idea',
  project: 'Project idea',
  resource: 'Resource',
  reminder: 'Reminder note',
  expense: 'Expense note',
};

export interface Capture {
  id: string;
  kind: CaptureKind;
  title: string;
  createdAt: string;
}

const STORAGE_KEY = 'dm-studio.captures.v1';
const captureKinds: CaptureKind[] = ['idea', 'note', 'goal', 'project', 'resource', 'reminder', 'expense'];

function isCapture(value: unknown): value is Capture {
  if (typeof value !== 'object' || value === null) return false;
  const capture = value as Record<string, unknown>;
  return (
    typeof capture.id === 'string' &&
    typeof capture.title === 'string' &&
    typeof capture.createdAt === 'string' &&
    captureKinds.includes(capture.kind as CaptureKind)
  );
}

export function readCaptures(storage: Pick<Storage, 'getItem'>): Capture[] {
  const serialized = storage.getItem(STORAGE_KEY);
  if (serialized === null) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(serialized);
  } catch {
    throw new Error('Saved captures are unreadable. Your data was not changed.');
  }

  if (!Array.isArray(parsed) || !parsed.every(isCapture)) {
    throw new Error('Saved captures are invalid. Your data was not changed.');
  }
  return parsed;
}

export function writeCaptures(
  storage: Pick<Storage, 'setItem'>,
  captures: Capture[],
): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(captures));
}
