'use client';

import React, { useState, useEffect } from 'react';
import {
    PieChart,
    Pie,
    Cell,
    Tooltip,
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Legend,
} from 'recharts';
import { financialApi } from '@/lib/api/financial';
import type { MonthlySummary, CategoryBreakdown } from '../types';
import { TrendingUp, TrendingDown, Scale, Users, ArrowUpRight, ArrowDownLeft, BarChart3, Calendar, Loader2 } from 'lucide-react';

interface MonthlySummaryCardProps {
    summary: MonthlySummary;
    onMonthChange: (year: number, month: number) => void;
    year: number;
    month: number;
}

interface YearlyMonthPoint {
    month: string;
    income: number;
    expense: number;
    net: number;
}

interface YearlyAggregatedSummary {
    year: number;
    totalIncome: number;
    totalExpenses: number;
    netBalance: number;
    monthlySeries: YearlyMonthPoint[];
    expenseByCategory: CategoryBreakdown[];
    incomeByCategory: CategoryBreakdown[];
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatCurrency(n: number) {
    const val = isNaN(n) ? 0 : n;
    return `₹${Math.abs(val).toLocaleString('en-IN')}`;
}

const PIE_COLORS = [
    '#f97316', '#ef4444', '#8b5cf6', '#3b82f6',
    '#ec4899', '#14b8a6', '#f59e0b', '#6366f1', '#10b981',
];

function aggregateCategories(
    items: Array<{ category: string; amount: number }>,
    total: number
): CategoryBreakdown[] {
    const map = new Map<string, number>();
    for (const item of items) {
        map.set(item.category, (map.get(item.category) || 0) + Number(item.amount || 0));
    }
    return Array.from(map.entries())
        .map(([category, amount]) => ({
            category,
            amount,
            percentage: total > 0 ? Math.round((amount / total) * 100) : 0,
        }))
        .sort((a, b) => b.amount - a.amount);
}

export function MonthlySummaryCard({ summary, onMonthChange, year, month }: MonthlySummaryCardProps) {
    const [viewMode, setViewMode] = useState<'monthly' | 'yearly'>('monthly');
    const [selectedYear, setSelectedYear] = useState<number>(year);
    const [yearlyData, setYearlyData] = useState<YearlyAggregatedSummary | null>(null);
    const [isLoadingYearly, setIsLoadingYearly] = useState(false);

    useEffect(() => {
        setSelectedYear(year);
    }, [year]);

    useEffect(() => {
        if (viewMode !== 'yearly') return;

        let cancelled = false;
        const loadYearly = async () => {
            setIsLoadingYearly(true);
            try {
                const now = new Date();
                const maxMonth = selectedYear === now.getFullYear() ? now.getMonth() : 11;
                const monthsToFetch = Array.from({ length: maxMonth + 1 }, (_, m) => m);
                const results = await Promise.all(
                    monthsToFetch.map((m) => financialApi.getMonthlySummary(selectedYear, m))
                );

                if (cancelled) return;

                let totalIncome = 0;
                let totalExpenses = 0;
                const allExpenses: Array<{ category: string; amount: number }> = [];
                const allIncomes: Array<{ category: string; amount: number }> = [];

                const monthlySeries: YearlyMonthPoint[] = MONTH_NAMES.map((label, idx) => {
                    const mData = results[idx];
                    if (!mData) {
                        return { month: label, income: 0, expense: 0, net: 0 };
                    }
                    const inc = Number(mData.totalIncome || 0);
                    const exp = Number(mData.totalExpenses || 0);
                    totalIncome += inc;
                    totalExpenses += exp;
                    if (Array.isArray(mData.expenseByCategory)) {
                        allExpenses.push(...mData.expenseByCategory);
                    }
                    if (Array.isArray(mData.incomeByCategory)) {
                        allIncomes.push(...mData.incomeByCategory);
                    }
                    return {
                        month: label,
                        income: inc,
                        expense: exp,
                        net: inc - exp,
                    };
                });

                setYearlyData({
                    year: selectedYear,
                    totalIncome,
                    totalExpenses,
                    netBalance: totalIncome - totalExpenses,
                    monthlySeries,
                    expenseByCategory: aggregateCategories(allExpenses, totalExpenses),
                    incomeByCategory: aggregateCategories(allIncomes, totalIncome),
                });
            } catch (err) {
                console.error('Failed to load yearly financial summary:', err);
            } finally {
                if (!cancelled) {
                    setIsLoadingYearly(false);
                }
            }
        };

        loadYearly();
        return () => {
            cancelled = true;
        };
    }, [viewMode, selectedYear]);

    const goToPrevMonth = () => {
        if (month === 0) { onMonthChange(year - 1, 11); }
        else { onMonthChange(year, month - 1); }
    };

    const goToNextMonth = () => {
        const now = new Date();
        if (year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth())) return;
        if (month === 11) { onMonthChange(year + 1, 0); }
        else { onMonthChange(year, month + 1); }
    };

    const canGoNextMonth = !(year >= new Date().getFullYear() && month >= new Date().getMonth());
    const canGoNextYear = selectedYear < new Date().getFullYear();

    const activeIncome = viewMode === 'yearly' ? (yearlyData?.totalIncome || 0) : summary.totalIncome;
    const activeExpenses = viewMode === 'yearly' ? (yearlyData?.totalExpenses || 0) : summary.totalExpenses;
    const activeNet = viewMode === 'yearly' ? (yearlyData?.netBalance || 0) : summary.netBalance;
    const activeExpenseByCategory = viewMode === 'yearly' ? (yearlyData?.expenseByCategory || []) : summary.expenseByCategory;
    const activeIncomeByCategory = viewMode === 'yearly' ? (yearlyData?.incomeByCategory || []) : summary.incomeByCategory;
    const isProfit = activeNet >= 0;

    return (
        <div className="space-y-6">
            {/* Period Navigation & Monthly/Yearly Toggle */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                    <button
                        type="button"
                        onClick={() => setViewMode('monthly')}
                        className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                            viewMode === 'monthly'
                                ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-sm'
                                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                        }`}
                    >
                        <Calendar className="h-3.5 w-3.5" />
                        Monthly
                    </button>
                    <button
                        type="button"
                        onClick={() => setViewMode('yearly')}
                        className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                            viewMode === 'yearly'
                                ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-sm'
                                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                        }`}
                    >
                        <BarChart3 className="h-3.5 w-3.5" />
                        Yearly Report
                    </button>
                </div>

                {viewMode === 'monthly' ? (
                    <div className="flex items-center gap-6">
                        <button onClick={goToPrevMonth} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 font-bold transition-colors">‹ Prev</button>
                        <h2 className="text-xl font-black text-slate-900 dark:text-white min-w-[160px] text-center">{summary.period}</h2>
                        <button onClick={goToNextMonth} disabled={!canGoNextMonth} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 font-bold transition-colors disabled:opacity-30">Next ›</button>
                    </div>
                ) : (
                    <div className="flex items-center gap-6">
                        <button onClick={() => setSelectedYear((y) => y - 1)} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 font-bold transition-colors">‹ Prev</button>
                        <h2 className="text-xl font-black text-slate-900 dark:text-white min-w-[100px] text-center">{selectedYear}</h2>
                        <button onClick={() => setSelectedYear((y) => y + 1)} disabled={!canGoNextYear} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 font-bold transition-colors disabled:opacity-30">Next ›</button>
                    </div>
                )}
            </div>

            {viewMode === 'yearly' && isLoadingYearly ? (
                <div className="flex flex-col items-center justify-center py-16 bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 rounded-2xl gap-3">
                    <Loader2 className="h-8 w-8 text-emerald-600 animate-spin" />
                    <p className="text-sm text-slate-500 font-medium">Loading {selectedYear} yearly report...</p>
                </div>
            ) : (
                <>
                    {/* Summary Cards Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-4">
                            <div className="flex items-center gap-2 mb-1">
                                <TrendingUp className="h-4 w-4 text-emerald-600" />
                                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wide">
                                    {viewMode === 'yearly' ? `${selectedYear} Income` : 'Income'}
                                </span>
                            </div>
                            <p className="text-2xl font-black text-emerald-700 dark:text-emerald-400">{formatCurrency(activeIncome)}</p>
                        </div>
                        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-2xl p-4">
                            <div className="flex items-center gap-2 mb-1">
                                <TrendingDown className="h-4 w-4 text-red-600" />
                                <span className="text-xs font-semibold text-red-700 dark:text-red-400 uppercase tracking-wide">
                                    {viewMode === 'yearly' ? `${selectedYear} Expense` : 'Expense'}
                                </span>
                            </div>
                            <p className="text-2xl font-black text-red-700 dark:text-red-400">{formatCurrency(activeExpenses)}</p>
                        </div>
                        <div className={`border rounded-2xl p-4 ${isProfit ? 'bg-teal-50 dark:bg-teal-900/20 border-teal-200 dark:border-teal-800' : 'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800'}`}>
                            <div className="flex items-center gap-2 mb-1">
                                <Scale className="h-4 w-4 text-teal-600" />
                                <span className={`text-xs font-semibold uppercase tracking-wide ${isProfit ? 'text-teal-700 dark:text-teal-400' : 'text-orange-700 dark:text-orange-400'}`}>
                                    {viewMode === 'yearly' ? `${selectedYear} Net` : 'Net'}
                                </span>
                            </div>
                            <p className={`text-2xl font-black ${isProfit ? 'text-teal-700 dark:text-teal-400' : 'text-orange-700 dark:text-orange-400'}`}>
                                {isProfit ? '+' : '-'}{formatCurrency(activeNet)}
                            </p>
                        </div>
                    </div>

                    {/* Yearly Month-by-Month Income vs Expense Chart */}
                    {viewMode === 'yearly' && yearlyData && (
                        <div className="bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 shadow-sm">
                            <div className="flex items-center justify-between mb-4">
                                <div>
                                    <h3 className="font-bold text-slate-900 dark:text-white">Monthly Income vs Expense ({selectedYear})</h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">Month-by-month comparison across the year</p>
                                </div>
                            </div>
                            <div className="h-[300px] w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={yearlyData.monthlySeries} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                        <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                        <YAxis
                                            tick={{ fontSize: 11, fill: '#64748b' }}
                                            axisLine={false}
                                            tickLine={false}
                                            tickFormatter={(v) => `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`}
                                        />
                                        <Tooltip
                                            formatter={(value: any, name: any) => [
                                                `₹${Number(value || 0).toLocaleString('en-IN')}`,
                                                name === 'income' ? 'Income' : name === 'expense' ? 'Expense' : 'Net',
                                            ]}
                                            contentStyle={{
                                                background: '#0f172a',
                                                border: 'none',
                                                borderRadius: '12px',
                                                color: '#f8fafc',
                                                padding: '10px 14px',
                                            }}
                                        />
                                        <Legend />
                                        <Bar dataKey="income" name="Income" fill="#10b981" radius={[6, 6, 0, 0]} />
                                        <Bar dataKey="expense" name="Expense" fill="#ef4444" radius={[6, 6, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    )}

                    {/* Breakdown Charts Row */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Expense Pie */}
                        <div className="bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 shadow-sm">
                            <h3 className="font-bold text-slate-900 dark:text-white mb-4">
                                {viewMode === 'yearly' ? `Expense Breakdown (${selectedYear})` : 'Expense Breakdown'}
                            </h3>
                            {activeExpenseByCategory.length === 0 ? (
                                <div className="h-[200px] flex items-center justify-center text-slate-400 text-sm italic">
                                    No expenses {viewMode === 'yearly' ? 'this year' : 'this month'}
                                </div>
                            ) : (
                                <>
                                    <ResponsiveContainer width="100%" height={200}>
                                        <PieChart>
                                            <Pie
                                                data={activeExpenseByCategory}
                                                dataKey="amount"
                                                nameKey="category"
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={55}
                                                outerRadius={85}
                                                paddingAngle={3}>
                                                {activeExpenseByCategory.map((_, index) => (
                                                    <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                                                ))}
                                            </Pie>
                                            <Tooltip
                                                formatter={(value: any) => [`₹${Number(value || 0).toLocaleString('en-IN')}`, 'Amount']}
                                                contentStyle={{ background: 'var(--tw-color-slate-800, #1e293b)', border: 'none', borderRadius: '12px', padding: '8px 12px' }} />
                                        </PieChart>
                                    </ResponsiveContainer>
                                    <div className="space-y-2 mt-2">
                                        {activeExpenseByCategory.map((e, i) => (
                                            <div key={e.category} className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                                                    <span className="text-sm text-slate-600 dark:text-slate-400">{e.category}</span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-xs text-slate-400">{e.percentage}%</span>
                                                    <span className="text-sm font-semibold text-slate-900 dark:text-white">{formatCurrency(e.amount)}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Income breakdown */}
                        <div className="bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 shadow-sm">
                            <h3 className="font-bold text-slate-900 dark:text-white mb-4">
                                {viewMode === 'yearly' ? `Income Sources (${selectedYear})` : 'Income Sources'}
                            </h3>
                            {activeIncomeByCategory.length === 0 ? (
                                <div className="h-[200px] flex items-center justify-center text-slate-400 text-sm italic">
                                    No income {viewMode === 'yearly' ? 'this year' : 'this month'}
                                </div>
                            ) : (
                                <div className="space-y-3 mt-4">
                                    {activeIncomeByCategory.map((ic) => (
                                        <div key={ic.category}>
                                            <div className="flex justify-between text-sm mb-1">
                                                <span className="font-medium text-slate-700 dark:text-slate-300">{ic.category}</span>
                                                <span className="font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(ic.amount)}</span>
                                            </div>
                                            <div className="h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                                                <div
                                                    className="h-full rounded-full transition-all duration-500"
                                                    style={{ width: `${ic.percentage}%`, background: '#10b981' }} />
                                            </div>
                                            <p className="text-right text-xs text-slate-400 mt-0.5">{ic.percentage}%</p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </>
            )}

            {/* Member Dues Section */}
            {summary.spendingByPerson.length > 0 && (
                <div className="bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-sm">
                    <div className="flex items-center gap-2 mb-6">
                        <Users className="h-5 w-5 text-violet-600" />
                        <h3 className="font-bold text-slate-900 dark:text-white text-lg">Family & Worker Dues</h3>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Business Owes Members */}
                        <div className="space-y-4">
                            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                <ArrowUpRight className="h-3.5 w-3.5 text-amber-500" />
                                Business Owes Them
                            </h4>
                            <div className="space-y-2">
                                {summary.spendingByPerson.filter(p => p.businessOwes > 0).map((sp) => (
                                    <div key={sp.personId} className="flex items-center justify-between p-3 rounded-2xl bg-amber-50/50 dark:bg-amber-900/10 border border-amber-100/50 dark:border-amber-900/20">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-xs font-bold">
                                                {sp.name[0]}
                                            </div>
                                            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">{sp.name}</span>
                                        </div>
                                        <span className="font-bold text-amber-700 dark:text-amber-500">{formatCurrency(sp.businessOwes)}</span>
                                    </div>
                                ))}
                                {summary.spendingByPerson.filter(p => p.businessOwes > 0).length === 0 && (
                                    <p className="text-xs text-slate-400 italic">No pending reimbursements</p>
                                )}
                            </div>
                        </div>

                        {/* Members Owe Business */}
                        <div className="space-y-4">
                            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                <ArrowDownLeft className="h-3.5 w-3.5 text-blue-500" />
                                They Owe Business
                            </h4>
                            <div className="space-y-2">
                                {summary.spendingByPerson.filter(p => p.owesBusiness > 0).map((sp) => (
                                    <div key={sp.personId} className="flex items-center justify-between p-3 rounded-2xl bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100/50 dark:border-blue-900/20">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold">
                                                {sp.name[0]}
                                            </div>
                                            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">{sp.name}</span>
                                        </div>
                                        <span className="font-bold text-blue-700 dark:text-blue-500">{formatCurrency(sp.owesBusiness)}</span>
                                    </div>
                                ))}
                                {summary.spendingByPerson.filter(p => p.owesBusiness > 0).length === 0 && (
                                    <p className="text-xs text-slate-400 italic">No pending collections</p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
