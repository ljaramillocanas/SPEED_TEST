'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { TestChecklistItem } from '@/types';
import { CheckSquare, Square, Loader2 } from 'lucide-react';

interface TestChecklistProps {
    testId: string;
    items: TestChecklistItem[];
    onUpdate: () => void;
}

export default function TestChecklist({ testId, items, onUpdate }: TestChecklistProps) {
    const [updating, setUpdating] = useState<string | null>(null);

    const handleToggle = async (item: TestChecklistItem) => {
        setUpdating(item.id);

        try {
            const { error } = await supabase
                .from('test_checklist_items')
                .update({
                    is_completed: !item.is_completed,
                    updated_at: new Date().toISOString()
                })
                .eq('id', item.id);

            if (error) throw error;

            await onUpdate();
        } catch (error) {
            console.error('Error updating checklist item:', error);
        } finally {
            setUpdating(null);
        }
    };

    if (items.length === 0) {
        return (
            <div className="text-center py-8 text-gray-500">
                <CheckSquare className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p className="text-sm">No hay items en el checklist</p>
            </div>
        );
    }

    const completedCount = items.filter(i => i.is_completed).length;
    const progress = (completedCount / items.length) * 100;

    return (
        <div className="space-y-4">
            {/* Progress Bar */}
            <div>
                <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold text-gray-300">
                        Progreso: {completedCount} / {items.length}
                    </span>
                    <span className="text-sm text-cyan-400 font-bold">
                        {Math.round(progress)}%
                    </span>
                </div>
                <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                    <div
                        className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all duration-500 shadow-lg"
                        style={{
                            width: `${progress}%`,
                            boxShadow: progress > 0 ? '0 0 10px rgba(6, 182, 212, 0.5)' : 'none'
                        }}
                    />
                </div>
            </div>

            {/* Checklist Items */}
            <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2">
                {items
                    .sort((a, b) => a.sort_order - b.sort_order)
                    .map((item) => (
                        <button
                            key={item.id}
                            onClick={() => handleToggle(item)}
                            disabled={updating === item.id}
                            className={`w-full flex items-start space-x-3 p-3 rounded-lg border transition-all text-left ${item.is_completed
                                    ? 'bg-cyan-500/10 border-cyan-500/30 hover:bg-cyan-500/20'
                                    : 'bg-gray-800/50 border-gray-700 hover:bg-gray-800 hover:border-gray-600'
                                } ${updating === item.id ? 'opacity-50 cursor-wait' : 'cursor-pointer'}`}
                        >
                            <div className="flex-shrink-0 mt-0.5">
                                {updating === item.id ? (
                                    <Loader2 className="h-5 w-5 text-cyan-400 animate-spin" />
                                ) : item.is_completed ? (
                                    <CheckSquare className="h-5 w-5 text-cyan-400" />
                                ) : (
                                    <Square className="h-5 w-5 text-gray-500" />
                                )}
                            </div>
                            <span
                                className={`flex-1 text-sm ${item.is_completed
                                        ? 'text-gray-400 line-through'
                                        : 'text-gray-300'
                                    }`}
                            >
                                {item.item_text}
                            </span>
                        </button>
                    ))}
            </div>
        </div>
    );
}
