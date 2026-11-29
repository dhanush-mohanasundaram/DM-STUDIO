import { beforeEach, describe, expect, it } from 'vitest';
import { readTasks, writeTasks, type Task } from './tasks';

const task: Task = {
  id: 'task-1',
  title: 'Review project brief',
  status: 'open',
  priority: 'high',
  dueDate: '2026-11-28',
  createdAt: '2026-11-28T08:00:00.000Z',
};

describe('task persistence', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('starts with an empty workspace when no tasks have been saved', () => {
    expect(readTasks(window.localStorage)).toEqual([]);
  });

  it('round-trips saved tasks', () => {
    writeTasks(window.localStorage, [task]);
    expect(readTasks(window.localStorage)).toEqual([task]);
  });

  it('rejects malformed saved data instead of silently replacing it', () => {
    window.localStorage.setItem('dm-studio.tasks.v1', JSON.stringify([{ id: 'broken' }]));
    expect(() => readTasks(window.localStorage)).toThrow('Saved tasks are invalid');
  });
});
