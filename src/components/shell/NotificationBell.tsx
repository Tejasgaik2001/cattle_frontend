"use client"

import React, { useState, useEffect, useCallback } from 'react';
import { Bell, Calendar, Clock, AlertTriangle, Plus, Check, Volume2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { healthBreedingApi } from '@/lib/api/health-breeding';
import type { HealthBreedingTask } from '@/lib/api/health-breeding';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AddReminderModal } from '@/app/(app)/health-breeding/components/AddReminderModal';

function getTodayStr(): string {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function getCurrentTimeStr(): string {
    const now = new Date();
    const h = String(now.getHours()).padStart(2, '0');
    const m = String(now.getMinutes()).padStart(2, '0');
    return `${h}:${m}`;
}

export function NotificationBell() {
    const router = useRouter();
    const [tasks, setTasks] = useState<HealthBreedingTask[]>([]);
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [notifPermission, setNotifPermission] = useState<string>('default');

    useEffect(() => {
        if (typeof window !== 'undefined' && 'Notification' in window) {
            setNotifPermission(Notification.permission);
        }
    }, []);

    const checkAndFirePopups = useCallback((taskList: HealthBreedingTask[]) => {
        if (typeof window === 'undefined') return;
        const todayStr = getTodayStr();
        const nowTimeStr = getCurrentTimeStr();
        const storageKey = `mycowfarm_notified_${todayStr}`;

        let notifiedIds: string[] = [];
        try {
            notifiedIds = JSON.parse(localStorage.getItem(storageKey) || '[]');
        } catch {
            notifiedIds = [];
        }

        let updated = false;

        for (const task of taskList) {
            const isOverdue = task.dueDate < todayStr;
            const isDueToday = task.dueDate === todayStr;
            const timeReached = !task.dueTime || nowTimeStr >= task.dueTime;

            const shouldNotify = isOverdue || (isDueToday && timeReached);
            const notificationToken = `${task.id}_${task.dueTime || 'allday'}`;

            if (shouldNotify && !notifiedIds.includes(notificationToken)) {
                notifiedIds.push(notificationToken);
                updated = true;

                const prefix = isOverdue ? 'Overdue Task' : task.dueTime ? `Reminder (${task.dueTime})` : 'Due Today';
                const description = `${prefix}: ${task.message}`;

                if (task.urgency === 'high' || isOverdue) {
                    toast.warning(description, {
                        duration: 8000,
                        action: {
                            label: 'View',
                            onClick: () => router.push('/health-breeding'),
                        },
                    });
                } else {
                    toast.info(description, {
                        duration: 7000,
                        action: {
                            label: 'View',
                            onClick: () => router.push('/health-breeding'),
                        },
                    });
                }

                if ('Notification' in window && Notification.permission === 'granted') {
                    try {
                        new Notification('MyCowFarm Reminder', {
                            body: description,
                            icon: '/icons/icon-192x192.png',
                        });
                    } catch {
                        // Ignore browser notification errors in restricted contexts
                    }
                }
            }
        }

        if (updated) {
            localStorage.setItem(storageKey, JSON.stringify(notifiedIds));
        }
    }, [router]);

    const fetchTasks = useCallback(async () => {
        try {
            const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
            if (!token) return;
            const data = await healthBreedingApi.getTasks();
            const list = Array.isArray(data) ? data : [];
            setTasks(list);
            checkAndFirePopups(list);
        } catch {
            // Silent fail for background polling
        }
    }, [checkAndFirePopups]);

    useEffect(() => {
        fetchTasks();
        const pollInterval = setInterval(fetchTasks, 60_000);
        const timeCheckInterval = setInterval(() => {
            setTasks(prev => {
                checkAndFirePopups(prev);
                return prev;
            });
        }, 30_000);

        const handleUpdated = () => fetchTasks();
        window.addEventListener('reminders:updated', handleUpdated);

        return () => {
            clearInterval(pollInterval);
            clearInterval(timeCheckInterval);
            window.removeEventListener('reminders:updated', handleUpdated);
        };
    }, [fetchTasks, checkAndFirePopups]);

    const requestBrowserNotifications = async () => {
        if (typeof window === 'undefined' || !('Notification' in window)) {
            toast.error('Browser notifications are not supported on this device.');
            return;
        }
        const permission = await Notification.requestPermission();
        setNotifPermission(permission);
        if (permission === 'granted') {
            toast.success('Live browser alerts enabled!');
        } else {
            toast.info('Browser notifications blocked. In-app popup alerts will still appear.');
        }
    };

    const handleComplete = async (e: React.MouseEvent, taskId: string) => {
        e.stopPropagation();
        try {
            await healthBreedingApi.completeReminder(taskId);
            toast.success('Reminder completed');
            fetchTasks();
        } catch {
            toast.error('Failed to complete reminder');
        }
    };

    const todayStr = getTodayStr();
    const dueCount = tasks.filter(t => t.dueDate <= todayStr).length;
    const badgeCount = dueCount > 0 ? dueCount : tasks.length;

    return (
        <>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <button
                        type="button"
                        className="relative p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        aria-label="Upcoming Tasks & Notifications"
                    >
                        <Bell className="h-5 w-5" />
                        {badgeCount > 0 && (
                            <span
                                className={`absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold text-white flex items-center justify-center ${
                                    dueCount > 0 ? 'bg-red-500' : 'bg-emerald-600'
                                }`}
                            >
                                {badgeCount > 9 ? '9+' : badgeCount}
                            </span>
                        )}
                    </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-80 p-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                        <div>
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Upcoming Tasks</h3>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {dueCount > 0 ? `${dueCount} due or overdue` : `${tasks.length} scheduled`}
                            </p>
                        </div>
                        <Button
                            size="sm"
                            onClick={() => setIsAddOpen(true)}
                            className="h-7 px-2.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                            <Plus className="h-3.5 w-3.5 mr-1" />
                            Add
                        </Button>
                    </div>

                    {notifPermission === 'default' && (
                        <div className="px-4 py-2 bg-emerald-50 dark:bg-emerald-950/30 border-b border-emerald-100 dark:border-emerald-900/40 flex items-center justify-between gap-2">
                            <span className="text-[11px] text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                                <Volume2 className="h-3.5 w-3.5 shrink-0" />
                                Enable device alerts?
                            </span>
                            <button
                                type="button"
                                onClick={requestBrowserNotifications}
                                className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 underline hover:no-underline"
                            >
                                Allow
                            </button>
                        </div>
                    )}

                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                        {tasks.length === 0 ? (
                            <div className="py-8 px-4 text-center text-xs text-slate-500 dark:text-slate-400">
                                No upcoming tasks or reminders. Click <strong>Add</strong> to schedule one.
                            </div>
                        ) : (
                            tasks.slice(0, 8).map((task) => {
                                const isOverdue = task.dueDate < todayStr;
                                const isDueToday = task.dueDate === todayStr;

                                return (
                                    <div
                                        key={task.id}
                                        onClick={() => router.push('/health-breeding')}
                                        className="px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer flex items-start gap-2.5 transition-colors"
                                    >
                                        <AlertTriangle
                                            className={`h-4 w-4 mt-0.5 shrink-0 ${
                                                isOverdue || task.urgency === 'high'
                                                    ? 'text-red-500'
                                                    : isDueToday
                                                    ? 'text-amber-500'
                                                    : 'text-emerald-500'
                                            }`}
                                        />
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 leading-snug">
                                                    {task.message}
                                                </p>
                                                {isOverdue && (
                                                    <Badge variant="destructive" className="text-[9px] px-1 py-0">Overdue</Badge>
                                                )}
                                                {isDueToday && (
                                                    <Badge className="bg-amber-500 text-white text-[9px] px-1 py-0">Today</Badge>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                                                <span className="flex items-center">
                                                    <Calendar className="h-3 w-3 mr-1" />
                                                    {task.dueDate}
                                                </span>
                                                {task.dueTime && (
                                                    <span className="flex items-center text-emerald-600 dark:text-emerald-400 font-medium">
                                                        <Clock className="h-3 w-3 mr-1" />
                                                        {task.dueTime}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        {task.isCustom && (
                                            <button
                                                type="button"
                                                title="Mark as done"
                                                onClick={(e) => handleComplete(e, task.id)}
                                                className="p-1 rounded text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30"
                                            >
                                                <Check className="h-3.5 w-3.5" />
                                            </button>
                                        )}
                                    </div>
                                );
                            })
                        )}
                    </div>

                    <div className="p-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => router.push('/health-breeding')}
                            className="w-full text-xs text-emerald-600 dark:text-emerald-400 hover:text-emerald-700"
                        >
                            View All Upcoming Tasks
                        </Button>
                    </div>
                </DropdownMenuContent>
            </DropdownMenu>

            <AddReminderModal
                open={isAddOpen}
                onClose={() => setIsAddOpen(false)}
                onSuccess={fetchTasks}
            />
        </>
    );
}
