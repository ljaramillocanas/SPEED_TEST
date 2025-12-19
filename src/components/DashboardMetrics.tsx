'use client';

import { Activity, CheckCircle, AlertTriangle, FileText } from 'lucide-react';
import { DashboardMetrics } from '@/types/dashboardTypes';

interface Props {
    metrics: DashboardMetrics;
}

export default function DashboardMetricsCards({ metrics }: Props) {
    const cards = [
        {
            title: 'Total Pruebas',
            value: metrics.totalTests,
            icon: FileText,
            color: 'text-blue-400',
            bg: 'bg-blue-500/10',
            border: 'border-blue-500/20'
        },
        {
            title: 'Pruebas Activas',
            value: metrics.activeTests,
            icon: Activity,
            color: 'text-purple-400',
            bg: 'bg-purple-500/10',
            border: 'border-purple-500/20'
        },
        {
            title: 'Tasa de Éxito',
            value: `${metrics.successRate}%`,
            icon: CheckCircle,
            color: 'text-green-400',
            bg: 'bg-green-500/10',
            border: 'border-green-500/20'
        },
        {
            title: 'Escaladas a Dev',
            value: metrics.escalatedTests,
            icon: AlertTriangle,
            color: 'text-orange-400',
            bg: 'bg-orange-500/10',
            border: 'border-orange-500/20'
        }
    ];

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {cards.map((card, index) => {
                const Icon = card.icon;
                return (
                    <div
                        key={index}
                        className={`rounded-xl border ${card.border} bg-white dark:bg-gray-900 p-6 shadow-lg backdrop-blur-sm relative overflow-hidden group`}
                    >
                        <div className={`absolute -right-4 -top-4 h-24 w-24 rounded-full ${card.bg} opacity-20 group-hover:opacity-40 transition-opacity blur-2xl`}></div>

                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-slate-600 dark:text-gray-400 text-sm font-medium">{card.title}</h3>
                            <div className={`p-2 rounded-lg ${card.bg}`}>
                                <Icon className={`h-5 w-5 ${card.color}`} />
                            </div>
                        </div>

                        <div className="flex items-baseline">
                            <h2 className="text-3xl font-bold text-slate-900 dark:text-white">{card.value}</h2>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
