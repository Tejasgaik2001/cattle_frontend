import type { HealthBreedingTask } from '@/types';
import { healthBreedingApi } from '@/lib/api/health-breeding';

const STORAGE_KEY = 'mycowfarm_dismissed_notifications';
export const NOTIFICATIONS_UPDATED_EVENT = 'notifications:updated';

export function getTaskDismissKey(task: Pick<HealthBreedingTask, 'id'>): string {
    return task.id;
}

export function getDismissedTaskKeys(): string[] {
    if (typeof window === 'undefined') return [];
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        return Array.isArray(saved) ? saved : [];
    } catch {
        return [];
    }
}

export function markTaskAsRead(task: Pick<HealthBreedingTask, 'id'>): string[] {
    const key = getTaskDismissKey(task);
    const current = getDismissedTaskKeys();
    const updated = current.includes(key) ? current : [...current, key];
    if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        window.dispatchEvent(new Event(NOTIFICATIONS_UPDATED_EVENT));
    }
    healthBreedingApi.dismissTasks([key]).catch(() => {
        // Fallback to localStorage if offline
    });
    return updated;
}

export function markAllTasksAsRead(tasks: Array<Pick<HealthBreedingTask, 'id'>>): string[] {
    const current = getDismissedTaskKeys();
    const newKeys = tasks.map(getTaskDismissKey);
    const updated = Array.from(new Set([...current, ...newKeys]));
    if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        window.dispatchEvent(new Event(NOTIFICATIONS_UPDATED_EVENT));
    }
    if (newKeys.length > 0) {
        healthBreedingApi.dismissTasks(newKeys).catch(() => {
            // Fallback to localStorage if offline
        });
    }
    return updated;
}

export function restoreAllDismissedTasks(): string[] {
    if (typeof window !== 'undefined') {
        localStorage.removeItem(STORAGE_KEY);
        window.dispatchEvent(new Event(NOTIFICATIONS_UPDATED_EVENT));
    }
    healthBreedingApi.restoreTasks().catch(() => {
        // Ignore if offline
    });
    return [];
}
