'use client';

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { ApplicationStats } from '@/types/dashboardTypes';

interface Props {
    data: ApplicationStats[];
}

export default function ApplicationBreakdownChart({ data }: Props) {
    const GRADIENTS = [
        ['#3b82f6', '#06b6d4'], // Blue to Cyan
        ['#8b5cf6', '#d946ef'], // Violet to Fuchsia
        ['#10b981', '#14b8a6']  // Emerald to Teal
    ];

    return (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-slate-200 dark:border-gray-800 p-6 shadow-lg h-full">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-6 flex items-center">
                <span className="w-1 h-6 bg-gradient-to-b from-cyan-500 to-blue-500 rounded-full mr-3"></span>
                Por Aplicativo
            </h3>

            <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" horizontal={true} vertical={false} />
                        <XAxis type="number" stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} />
                        <YAxis
                            dataKey="name"
                            type="category"
                            stroke="#fff"
                            fontSize={14}
                            tickLine={false}
                            axisLine={false}
                            fontWeight="bold"
                        />
                        <Tooltip
                            cursor={{ fill: 'rgba(255, 255, 255, 0.05)' }}
                            contentStyle={{
                                backgroundColor: '#111827',
                                border: '1px solid #374151',
                                borderRadius: '0.5rem',
                                color: '#fff'
                            }}
                        />
                        <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={30}>
                            {data.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}
