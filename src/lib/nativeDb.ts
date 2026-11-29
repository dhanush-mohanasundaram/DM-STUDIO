import { invoke } from '@tauri-apps/api/core';
import type { Capture } from './captures';
import type { Task } from './tasks';

export function isNativeDesktop(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export async function listNativeTasks(): Promise<Task[]> {
  return invoke<Task[]>('db_list_tasks');
}

export async function saveNativeTasks(tasks: Task[]): Promise<void> {
  await invoke('db_save_tasks', { tasks });
}

export async function listNativeCaptures(): Promise<Capture[]> {
  return invoke<Capture[]>('db_list_captures');
}

export async function saveNativeCaptures(captures: Capture[]): Promise<void> {
  await invoke('db_save_captures', { captures });
}
