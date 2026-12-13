'use client';

import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { X, PlusCircle, Loader2, TrendingUp, TrendingDown, UserPlus } from 'lucide-react';
import { financialApi } from '@/lib/api/financial';
import { peopleApi } from '@/lib/api/people';
import { cowsApi } from '@/lib/api/cows';
import { usersApi, type User } from '@/lib/api/users';
import { getFarmId } from '@/lib/farm';
import { type Person, type FinancialCategory } from '../types';
import { financialCategoriesApi } from '@/lib/api/financialCategories';

interface AddTransactionModalProps {
    open: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

export function AddTransactionModal({ open, onClose, onSuccess }: AddTransactionModalProps) {
    const [type, setType] = useState<'income' | 'expense'>('expense');
    const [category, setCategory] = useState('');
    const [categories, setCategories] = useState<FinancialCategory[]>([]);
    const [amount, setAmount] = useState('');
    const [displayAmount, setDisplayAmount] = useState('');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [description, setDescription] = useState('');
    const [isPaidPersonally, setIsPaidPersonally] = useState(false);
    const [paidById, setPaidById] = useState('');
    const [cowId, setCowId] = useState('');
    const [people, setPeople] = useState<Person[]>([]);
    const [users, setUsers] = useState<User[]>([]);
    const [cows, setCows] = useState<{ id: string; tagId: string; name: string | null }[]>([]);
    const [isSaving, setIsSaving] = useState(false);
    const [showAddPerson, setShowAddPerson] = useState(false);
    const [newPersonName, setNewPersonName] = useState('');
    const [newPersonRole, setNewPersonRole] = useState<'external' | 'family' | 'worker'>('external');
    const [newPersonNotes, setNewPersonNotes] = useState('');
    const [isAddingPerson, setIsAddingPerson] = useState(false);

    useEffect(() => {
        if (!open) return;
        Promise.all([peopleApi.getAll(), usersApi.getAll(), cowsApi.getActiveFemales(), financialCategoriesApi.getAll()])
            .then(([p, u, c, cats]) => {
                setPeople(p);
                setUsers(u);
                setCows(c);
                setCategories(cats);
            })
            .catch((err) => {
                console.error('Error loading data:', err);
            });
    }, [open]);

    const handleAddThirdPartyPerson = async () => {
        if (!newPersonName.trim()) {
            toast.error('Please enter a person name');
            return;
        }
        try {
            setIsAddingPerson(true);
            const created = await peopleApi.create({
                name: newPersonName.trim(),
                role: newPersonRole,
                notes: newPersonNotes.trim() || undefined,
            });
            setPeople((prev) => [...prev, created]);
            setPaidById(created.id);
            setShowAddPerson(false);
            setNewPersonName('');
            setNewPersonNotes('');
            toast.success(`${created.name} added & selected`);
        } catch (err: any) {
            toast.error(err.response?.data?.message || 'Failed to add person');
        } finally {
            setIsAddingPerson(false);
        }
    };

    const formatIndianCurrency = (value: string): string => {
        // Remove non-numeric characters
        const numericValue = value.replace(/[^0-9]/g, '');
        if (!numericValue) return '';
        
        // Format with Indian number system (lakhs, crores)
        const num = parseInt(numericValue, 10);
        return num.toLocaleString('en-IN');
    };

    const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const inputValue = e.target.value;
        // Store raw numeric value for submission
        const numericValue = inputValue.replace(/[^0-9]/g, '');
        setAmount(numericValue);
        // Display formatted value
        setDisplayAmount(formatIndianCurrency(numericValue));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!category || !amount || !date) {
            toast.error('Please fill in Category, Amount and Date');
            return;
        }

        try {
            setIsSaving(true);
            const farmId = await getFarmId();
            await financialApi.createTransaction(farmId, {
                type,
                category,
                amount: parseFloat(amount),
                date,
                description: description || undefined,
                paidById: (isPaidPersonally && paidById) ? paidById : undefined,
                cowId: cowId || undefined,
            });
            toast.success('Transaction saved!');
            onSuccess();
            onClose();
            setCategory('');
            setAmount('');
            setDisplayAmount('');
            setDescription('');
            setIsPaidPersonally(false);
            setPaidById('');
            setCowId('');
        } catch (err: any) {
            toast.error(err.response?.data?.message || 'Failed to save transaction');
        } finally {
            setIsSaving(false);
        }
    };

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-lg border border-slate-200 dark:border-slate-700">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-5 border-b border-slate-200 dark:border-slate-700">
                    <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-xl ${type === 'income' ? 'bg-emerald-100 dark:bg-emerald-900/40' : 'bg-red-100 dark:bg-red-900/40'}`}>
                            {type === 'income'
                                ? <TrendingUp className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                                : <TrendingDown className="h-5 w-5 text-red-600 dark:text-red-400" />}
                        </div>
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Log Transaction</h2>
                    </div>
                    <button onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                        <X className="h-5 w-5 text-slate-500" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    {/* Type toggle */}
                    <div className="flex rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
                        <button type="button"
                            onClick={() => { setType('expense'); setCategory(''); }}
                            className={`flex-1 py-2.5 text-sm font-semibold transition-colors ${type === 'expense' ? 'bg-red-500 text-white' : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'}`}>
                            💸 Expense
                        </button>
                        <button type="button"
                            onClick={() => { setType('income'); setCategory(''); }}
                            className={`flex-1 py-2.5 text-sm font-semibold transition-colors ${type === 'income' ? 'bg-emerald-500 text-white' : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'}`}>
                            💰 Income
                        </button>
                    </div>

                    {/* Category */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Category *</label>
                        <select
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none text-sm">
                            <option value="">Select category...</option>
                            {categories.filter(c => c.type === type).map((c) => (
                                <option key={c.id} value={c.name}>{c.name}</option>
                            ))}
                        </select>
                    </div>

                    {/* Amount + Date */}
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Amount (₹) *</label>
                            <input
                                type="text"
                                placeholder="e.g., 10,000"
                                value={displayAmount}
                                onChange={handleAmountChange}
                                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Date *</label>
                            <input
                                type="date"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none text-sm" />
                        </div>
                    </div>

                    {/* Payment/Receipt Source */}
                    <div className="space-y-3">
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                            {type === 'expense' ? 'Payment Source *' : 'Received In *'}
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                            <button
                                type="button"
                                onClick={() => {
                                    setIsPaidPersonally(false);
                                    setPaidById('');
                                }}
                                className={`px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all flex items-center justify-center gap-2 ${
                                    !isPaidPersonally
                                        ? 'bg-emerald-50 border-emerald-500 text-emerald-700 dark:bg-emerald-900/30 dark:border-emerald-500 dark:text-emerald-400'
                                        : 'bg-white border-slate-200 text-slate-600 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400'
                                }`}
                            >
                                🏦 Business Wallet
                            </button>
                            <button
                                type="button"
                                onClick={() => setIsPaidPersonally(true)}
                                className={`px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all flex items-center justify-center gap-2 ${
                                    isPaidPersonally
                                        ? 'bg-amber-50 border-amber-500 text-amber-700 dark:bg-amber-900/30 dark:border-amber-500 dark:text-amber-400'
                                        : 'bg-white border-slate-200 text-slate-600 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400'
                                }`}
                            >
                                👨‍👩‍👦 Personal {type === 'expense' ? 'Pocket' : 'Account'}
                            </button>
                        </div>

                        {isPaidPersonally && (
                            <div className="animate-in fade-in slide-in-from-top-2 duration-200 space-y-2">
                                <div className="flex items-center justify-between">
                                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">
                                        {type === 'expense' ? 'Who paid for this?' : 'Who received this money?'}
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => setShowAddPerson((prev) => !prev)}
                                        className="flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                                    >
                                        <UserPlus className="h-3.5 w-3.5" />
                                        {showAddPerson ? 'Cancel' : '+ Add Third-Party Person'}
                                    </button>
                                </div>

                                {showAddPerson && (
                                    <div className="p-3 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20 space-y-2">
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                            <input
                                                type="text"
                                                placeholder="Person name (e.g., Ramesh, Vet)"
                                                value={newPersonName}
                                                onChange={(e) => setNewPersonName(e.target.value)}
                                                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                                            />
                                            <select
                                                value={newPersonRole}
                                                onChange={(e) => setNewPersonRole(e.target.value as any)}
                                                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                                            >
                                                <option value="external">External / Third Party</option>
                                                <option value="family">Family</option>
                                                <option value="worker">Worker</option>
                                            </select>
                                        </div>
                                        <div className="flex gap-2">
                                            <input
                                                type="text"
                                                placeholder="Phone or relation (optional)"
                                                value={newPersonNotes}
                                                onChange={(e) => setNewPersonNotes(e.target.value)}
                                                className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                                            />
                                            <button
                                                type="button"
                                                onClick={handleAddThirdPartyPerson}
                                                disabled={isAddingPerson || !newPersonName.trim()}
                                                className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50 flex items-center gap-1"
                                            >
                                                {isAddingPerson ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                                                Save
                                            </button>
                                        </div>
                                    </div>
                                )}

                                <select
                                    required={isPaidPersonally}
                                    value={paidById}
                                    onChange={(e) => setPaidById(e.target.value)}
                                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none text-sm">
                                    <option value="">Select user or person...</option>
                                    {users.length > 0 && (
                                        <optgroup label="System Users">
                                            {users.map((u) => (
                                                <option key={u.id} value={u.id}>
                                                    {u.name} ({u.globalRole.replace('_', ' ')})
                                                </option>
                                            ))}
                                        </optgroup>
                                    )}
                                    {people.length > 0 && (
                                        <optgroup label="Third-Party / Other People">
                                            {people.map((p) => (
                                                <option key={p.id} value={p.id}>
                                                    {p.name} ({p.role === 'external' ? 'Third Party' : p.role})
                                                </option>
                                            ))}
                                        </optgroup>
                                    )}
                                </select>
                                <p className="mt-1.5 text-[10px] text-amber-600 dark:text-amber-500 font-medium">
                                    {type === 'expense' 
                                        ? '* This will create a pending reimbursement owed to this person.'
                                        : '* This will mark that this person owes this money to the business.'}
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Notes */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Notes (optional)</label>
                        <textarea
                            rows={2}
                            placeholder="e.g., Purchased 2 bags of feed from village market"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none text-sm resize-none" />
                    </div>

                    <button
                        type="submit"
                        disabled={isSaving}
                        className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition-colors disabled:opacity-60">
                        {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlusCircle className="h-4 w-4" />}
                        Save Transaction
                    </button>
                </form>
            </div>
        </div>
    );
}
