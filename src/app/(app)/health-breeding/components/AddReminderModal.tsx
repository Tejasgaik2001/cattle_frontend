"use client"

import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, BellPlus } from 'lucide-react';
import { toast } from 'sonner';
import { healthBreedingApi } from '@/lib/api/health-breeding';
import type { CowHealthBreedingRow } from '@/lib/api/health-breeding';

interface AddReminderModalProps {
    open: boolean;
    onClose: () => void;
    onSuccess: () => void;
    cows?: CowHealthBreedingRow[];
}

export function AddReminderModal({ open, onClose, onSuccess, cows = [] }: AddReminderModalProps) {
    const todayStr = new Date().toISOString().split('T')[0];

    const [title, setTitle] = useState('');
    const [cowId, setCowId] = useState('');
    const [category, setCategory] = useState<'VACCINATION' | 'HEALTH_CHECK' | 'BREEDING' | 'GENERAL'>('VACCINATION');
    const [dueDate, setDueDate] = useState(todayStr);
    const [dueTime, setDueTime] = useState('');
    const [urgency, setUrgency] = useState<'high' | 'medium' | 'low'>('medium');
    const [notes, setNotes] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (open) {
            setTitle('');
            setCowId('');
            setCategory('VACCINATION');
            setDueDate(new Date().toISOString().split('T')[0]);
            setDueTime('');
            setUrgency('medium');
            setNotes('');
        }
    }, [open]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim() || !dueDate) {
            toast.error('Please enter a title and due date.');
            return;
        }

        setIsSubmitting(true);
        try {
            await healthBreedingApi.createReminder({
                title: title.trim(),
                cowId: cowId || undefined,
                category,
                dueDate,
                dueTime: dueTime || undefined,
                urgency,
                notes: notes.trim() || undefined,
            });
            toast.success('Reminder scheduled successfully!');
            window.dispatchEvent(new Event('reminders:updated'));
            onSuccess();
            onClose();
        } catch (err: any) {
            console.error('Failed to create reminder:', err);
            toast.error(err?.response?.data?.message || 'Failed to schedule reminder.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(val) => { if (!val) onClose(); }}>
            <DialogContent className="sm:max-w-[460px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <BellPlus className="h-5 w-5 text-emerald-600" />
                        Add Upcoming Task / Reminder
                    </DialogTitle>
                    <DialogDescription>
                        Schedule a vaccination, checkup, or farm task. You will get a live popup notification when it is due.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 mt-2">
                    <div className="space-y-1.5">
                        <Label htmlFor="reminder-title">Task / Reminder Title *</Label>
                        <Input
                            id="reminder-title"
                            placeholder="e.g. FMD Vaccination, Vet Checkup, Deworming"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            required
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <Label htmlFor="reminder-category">Category</Label>
                            <select
                                id="reminder-category"
                                value={category}
                                onChange={(e) => setCategory(e.target.value as any)}
                                className="flex h-9 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1 text-sm text-slate-900 dark:text-slate-50 shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-500"
                            >
                                <option value="VACCINATION">Vaccination</option>
                                <option value="HEALTH_CHECK">Health Check</option>
                                <option value="BREEDING">Breeding</option>
                                <option value="GENERAL">General</option>
                            </select>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="reminder-urgency">Priority</Label>
                            <select
                                id="reminder-urgency"
                                value={urgency}
                                onChange={(e) => setUrgency(e.target.value as any)}
                                className="flex h-9 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1 text-sm text-slate-900 dark:text-slate-50 shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-500"
                            >
                                <option value="high">High (Urgent)</option>
                                <option value="medium">Medium</option>
                                <option value="low">Low</option>
                            </select>
                        </div>
                    </div>

                    {cows.length > 0 && (
                        <div className="space-y-1.5">
                            <Label htmlFor="reminder-cow">Cow (Optional)</Label>
                            <select
                                id="reminder-cow"
                                value={cowId}
                                onChange={(e) => setCowId(e.target.value)}
                                className="flex h-9 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1 text-sm text-slate-900 dark:text-slate-50 shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-500"
                            >
                                <option value="">All Herd / General Farm</option>
                                {cows.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.tagId}{c.name ? ` - ${c.name}` : ''}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <Label htmlFor="reminder-date">Due Date *</Label>
                            <Input
                                id="reminder-date"
                                type="date"
                                value={dueDate}
                                onChange={(e) => setDueDate(e.target.value)}
                                required
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="reminder-time">Alert Time (Optional)</Label>
                            <Input
                                id="reminder-time"
                                type="time"
                                value={dueTime}
                                onChange={(e) => setDueTime(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="reminder-notes">Notes (Optional)</Label>
                        <Textarea
                            id="reminder-notes"
                            rows={2}
                            placeholder="Dosage, vet contact, or special instructions..."
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                        />
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                        <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isSubmitting} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                            Save Reminder
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
