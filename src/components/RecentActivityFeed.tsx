'use client';

import { RecentActivity } from '@/types/dashboardTypes';
import { useRouter } from 'next/navigation';
import { Clock, CheckCircle, ArrowRight } from 'lucide-react';
import Link from 'next/link';

interface Props {
    activities: RecentActivity[];
}

export default function RecentActivityFeed({ activities }: Props) {
    const router = useRouter();

    return (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-slate-200 dark:border-gray-800 p-6 shadow-lg h-full flex flex-col">
            <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center">
                    <span className="w-1 h-6 bg-gradient-to-b from-orange-500 to-red-500 rounded-full mr-3"></span>
                    Actividad Reciente
                </h3>
                <Link href="/tests" className="text-sm text-cyan-400 hover:text-cyan-300 transition-colors flex items-center">
                    Ver todo <ArrowRight className="h-4 w-4 ml-1" />
                </Link>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                {activities.length === 0 ? (
                    <div className="text-center text-slate-500 dark:text-gray-500 py-10">No hay actividad reciente</div>
                ) : (
                    activities.map((activity) => (
                        <div
                            key={activity.id}
                            onClick={() => router.push(`/tests/${activity.id}`)}
                            className="group flex items-start p-3 rounded-lg hover:bg-slate-100 dark:hover:bg-gray-800/50 transition-colors cursor-pointer border border-transparent hover:border-slate-200 dark:hover:border-gray-700"
                        >
                            <div
                                className="h-10 w-10 rounded-full flex items-center justify-center shrink-0 mr-4 shadow-lg"
                                style={{ backgroundColor: activity.status_color + '20' }}
                            >
                                <CheckCircle className="h-5 w-5" style={{ color: activity.status_color }} />
                            </div>

                            <div className="flex-1 min-w-0">
                                <div className="flex justify-between items-baseline mb-1">
                                    <h4 className="text-slate-900 dark:text-white font-medium truncate pr-2 group-hover:text-cyan-400 transition-colors">
                                        {activity.test_name || 'Sin nombre'}
                                    </h4>
                                    <span className="text-xs text-gray-500 flex items-center shrink-0">
                                        <Clock className="h-3 w-3 mr-1" />
                                        {new Date(activity.updated_at).toLocaleDateString()}
                                    </span>
                                </div>

                                <p className="text-sm text-slate-600 dark:text-gray-400 truncate">
                                    <span className="px-1.5 py-0.5 rounded text-xs bg-gray-700 text-gray-300 mr-2">
                                        {activity.application}
                                    </span>
                                    Actualizado por {activity.user_name}
                                </p>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
