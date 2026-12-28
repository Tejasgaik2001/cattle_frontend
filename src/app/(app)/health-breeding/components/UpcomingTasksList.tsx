"use client"

import React, { useState, useEffect } from 'react';
import type { HealthBreedingTask } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, Info, CheckCircle, ChevronRight, Calendar, Clock, Plus, Check, CheckCheck, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  getDismissedTaskKeys,
  getTaskDismissKey,
  markTaskAsRead,
  markAllTasksAsRead,
  restoreAllDismissedTasks,
  NOTIFICATIONS_UPDATED_EVENT,
} from '@/lib/notifications-read';

interface UpcomingTasksListProps {
  tasks: HealthBreedingTask[];
  onViewTaskDetails?: (taskId: string, cowId: string) => void;
  onAddReminder?: () => void;
  onCompleteReminder?: (taskId: string) => void;
  onDeleteReminder?: (taskId: string) => void;
}

const urgencyIcons = {
  high: <AlertTriangle className="h-5 w-5 text-red-500" />,
  medium: <Info className="h-5 w-5 text-amber-500" />,
  low: <CheckCircle className="h-5 w-5 text-emerald-500" />,
};

export function UpcomingTasksList({
  tasks,
  onViewTaskDetails,
  onAddReminder,
  onCompleteReminder,
  onDeleteReminder,
}: UpcomingTasksListProps) {
  const [dismissedKeys, setDismissedKeys] = useState<string[]>([]);
  const todayStr = new Date().toISOString().split('T')[0];

  useEffect(() => {
    setDismissedKeys(getDismissedTaskKeys());
    const handleUpdated = () => setDismissedKeys(getDismissedTaskKeys());
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, handleUpdated);
    return () => window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, handleUpdated);
  }, []);

  const visibleTasks = [...tasks]
    .filter((t) => !dismissedKeys.includes(getTaskDismissKey(t)))
    .sort((a, b) => {
      const aKey = `${a.dueDate}T${a.dueTime || '23:59'}`;
      const bKey = `${b.dueDate}T${b.dueTime || '23:59'}`;
      return aKey.localeCompare(bKey);
    });

  const handleMarkOneRead = (e: React.MouseEvent, task: HealthBreedingTask) => {
    e.stopPropagation();
    const updated = markTaskAsRead(task);
    setDismissedKeys(updated);
    if (task.isCustom && onCompleteReminder) {
      onCompleteReminder(task.id);
    } else {
      toast.success('Task marked as read');
    }
  };

  const handleClearAll = () => {
    const updated = markAllTasksAsRead(visibleTasks);
    setDismissedKeys(updated);
    toast.success('All upcoming tasks marked as read');
  };

  const handleRestoreAll = () => {
    setDismissedKeys(restoreAllDismissedTasks());
  };

  return (
    <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl shadow-slate-200/40 dark:shadow-none overflow-hidden">
      <CardHeader className="pb-4 bg-slate-50/30 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-800 flex flex-row flex-wrap items-center justify-between gap-4">
        <div>
          <CardTitle className="text-xl font-bold text-slate-900 dark:text-white">Upcoming Tasks & Reminders</CardTitle>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Automatic health/breeding schedules and your custom farm reminders
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {visibleTasks.length > 0 && (
            <Button
              size="sm"
              variant="outline"
              onClick={handleClearAll}
              className="text-slate-700 dark:text-slate-200 hover:text-red-600 dark:hover:text-red-400 border-slate-200 dark:border-slate-700"
            >
              <CheckCheck className="h-4 w-4 mr-1.5" />
              Clear All
            </Button>
          )}
          {onAddReminder && (
            <Button
              size="sm"
              onClick={onAddReminder}
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <Plus className="h-4 w-4 mr-1.5" />
              Add Reminder
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="p-4">
        {visibleTasks.length === 0 ? (
          <div className="text-center py-6 space-y-3">
            <CheckCircle className="h-10 w-10 text-emerald-500/20 mx-auto" />
            <p className="text-slate-500 dark:text-slate-400 font-medium">
              {tasks.length > 0
                ? 'All caught up! All upcoming tasks have been marked as read.'
                : 'All caught up! No upcoming tasks.'}
            </p>
            <div className="flex items-center justify-center gap-2 flex-wrap">
              {tasks.length > 0 && (
                <Button variant="ghost" size="sm" onClick={handleRestoreAll} className="text-emerald-600 dark:text-emerald-400">
                  Show {tasks.length} cleared task{tasks.length === 1 ? '' : 's'}
                </Button>
              )}
              {onAddReminder && (
                <Button variant="outline" size="sm" onClick={onAddReminder}>
                  <Plus className="h-4 w-4 mr-1.5" />
                  Schedule a Reminder
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {visibleTasks.map((task) => {
              const isOverdue = task.dueDate < todayStr;
              const isDueToday = task.dueDate === todayStr;

              return (
                <div
                  key={task.id}
                  onClick={() => {
                    if (task.cowId && onViewTaskDetails) {
                      onViewTaskDetails(task.id, task.cowId);
                    }
                  }}
                  className={`flex items-center p-4 rounded-2xl transition-all bg-white dark:bg-slate-950 border group shadow-sm ${
                    task.cowId ? 'cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:border-emerald-500/50 hover:shadow-md' : ''
                  } ${
                    isOverdue
                      ? 'border-red-200 dark:border-red-900/60'
                      : isDueToday
                      ? 'border-amber-200 dark:border-amber-900/60'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex-shrink-0 mr-4 p-2 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800">
                    {urgencyIcons[task.urgency] || urgencyIcons.medium}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-bold text-slate-800 dark:text-slate-100 uppercase text-[11px] tracking-wider">
                        {task.message}
                      </p>
                      {task.cowTagId && (
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                          {task.cowTagId}{task.cowName ? ` (${task.cowName})` : ''}
                        </Badge>
                      )}
                      {isOverdue && (
                        <Badge variant="destructive" className="text-[10px] px-1.5 py-0">Overdue</Badge>
                      )}
                      {isDueToday && (
                        <Badge className="bg-amber-500 text-white text-[10px] px-1.5 py-0">Today</Badge>
                      )}
                      {task.isCustom && task.category && (
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                          {task.category.replace('_', ' ')}
                        </Badge>
                      )}
                    </div>
                    {task.notes && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">{task.notes}</p>
                    )}
                    <div className="flex items-center gap-3 mt-1 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      <span className="flex items-center">
                        <Calendar className="h-3 w-3 mr-1" />
                        Due: {new Date(task.dueDate + 'T00:00:00').toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })}
                      </span>
                      {task.dueTime && (
                        <span className="flex items-center text-emerald-600 dark:text-emerald-400">
                          <Clock className="h-3 w-3 mr-1" />
                          {task.dueTime}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 ml-2 shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      title="Mark as read"
                      onClick={(e) => handleMarkOneRead(e, task)}
                      className="h-8 px-2.5 text-xs font-semibold border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:text-emerald-700 hover:border-emerald-300 hover:bg-emerald-50 dark:hover:text-emerald-400 dark:hover:bg-emerald-900/30"
                    >
                      <Check className="h-3.5 w-3.5 mr-1" />
                      Read
                    </Button>
                    {task.isCustom && onDeleteReminder && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        title="Delete reminder"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteReminder(task.id);
                        }}
                        className="h-8 w-8 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                    {task.cowId && (
                      <ChevronRight className="h-5 w-5 text-slate-400 group-hover:translate-x-1 transition-transform" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
