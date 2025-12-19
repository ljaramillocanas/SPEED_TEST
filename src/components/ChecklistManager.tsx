'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { TestChecklistItem } from '@/types';
import { Plus, X, Edit2, Save, Loader2, GripVertical } from 'lucide-react';

interface ChecklistManagerProps {
    testId: string;
    items: TestChecklistItem[];
    onUpdate: () => void;
}

export default function ChecklistManager({ testId, items, onUpdate }: ChecklistManagerProps) {
    const [newItemText, setNewItemText] = useState('');
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editText, setEditText] = useState('');
    const [processing, setProcessing] = useState<string | null>(null);

    const handleAdd = async () => {
        const trimmed = newItemText.trim();
        if (!trimmed || trimmed.length < 3) return;

        setProcessing('add');
        try {
            const maxOrder = items.length > 0 ? Math.max(...items.map(i => i.sort_order)) : -1;

            const { error } = await supabase
                .from('test_checklist_items')
                .insert({
                    test_id: testId,
                    item_text: trimmed,
                    is_completed: false,
                    sort_order: maxOrder + 1
                });

            if (error) throw error;

            setNewItemText('');
            await onUpdate();
        } catch (error) {
            console.error('Error adding item:', error);
        } finally {
            setProcessing(null);
        }
    };

    const handleEdit = async (id: string) => {
        const trimmed = editText.trim();
        if (!trimmed || trimmed.length < 3) return;

        setProcessing(id);
        try {
            const { error } = await supabase
                .from('test_checklist_items')
                .update({
                    item_text: trimmed,
                    updated_at: new Date().toISOString()
                })
                .eq('id', id);

            if (error) throw error;

            setEditingId(null);
            setEditText('');
            await onUpdate();
        } catch (error) {
            console.error('Error editing item:', error);
        } finally {
            setProcessing(null);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('¿Eliminar este item del checklist?')) return;

        setProcessing(id);
        try {
            const { error } = await supabase
                .from('test_checklist_items')
                .delete()
                .eq('id', id);

            if (error) throw error;

            await onUpdate();
        } catch (error) {
            console.error('Error deleting item:', error);
        } finally {
            setProcessing(null);
        }
    };

    const startEdit = (item: TestChecklistItem) => {
        setEditingId(item.id);
        setEditText(item.item_text);
    };

    const cancelEdit = () => {
        setEditingId(null);
        setEditText('');
    };

    return (
        <div className="space-y-4">
            {/* Add New Item */}
            <div className="flex gap-2">
                <input
                    type="text"
                    placeholder="Agregar nuevo item al checklist..."
                    value={newItemText}
                    onChange={(e) => setNewItemText(e.target.value)}
                    onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAdd();
                        }
                    }}
                    className="flex-1 rounded-lg bg-gray-800 border-gray-700 text-white placeholder-gray-500 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 sm:text-sm p-2.5 border"
                />
                <button
                    onClick={handleAdd}
                    disabled={processing === 'add' || !newItemText.trim()}
                    className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {processing === 'add' ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                        <Plus className="h-5 w-5" />
                    )}
                </button>
            </div>

            {/* Items List */}
            {items.length === 0 ? (
                <div className="text-center py-8 text-gray-500 border-2 border-dashed border-gray-700 rounded-lg">
                    <p className="text-sm">No hay items en el checklist</p>
                    <p className="text-xs mt-1">Agrega items usando el campo de arriba</p>
                </div>
            ) : (
                <div className="space-y-2">
                    {items
                        .sort((a, b) => a.sort_order - b.sort_order)
                        .map((item) => (
                            <div
                                key={item.id}
                                className={`flex items-center gap-2 p-3 rounded-lg border transition-all ${item.is_completed
                                        ? 'bg-cyan-500/10 border-cyan-500/30'
                                        : 'bg-gray-800/50 border-gray-700'
                                    } ${processing === item.id ? 'opacity-50' : ''}`}
                            >
                                <GripVertical className="h-4 w-4 text-gray-600 flex-shrink-0 cursor-move" />

                                {editingId === item.id ? (
                                    <>
                                        <input
                                            type="text"
                                            value={editText}
                                            onChange={(e) => setEditText(e.target.value)}
                                            onKeyPress={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    handleEdit(item.id);
                                                } else if (e.key === 'Escape') {
                                                    cancelEdit();
                                                }
                                            }}
                                            className="flex-1 rounded bg-gray-700 border-gray-600 text-white text-sm p-1.5 border focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/20"
                                            autoFocus
                                        />
                                        <button
                                            onClick={() => handleEdit(item.id)}
                                            disabled={!editText.trim() || processing === item.id}
                                            className="p-1.5 text-green-400 hover:text-green-300 hover:bg-green-500/10 rounded transition-colors disabled:opacity-50"
                                        >
                                            <Save className="h-4 w-4" />
                                        </button>
                                        <button
                                            onClick={cancelEdit}
                                            className="p-1.5 text-gray-400 hover:text-gray-300 hover:bg-gray-700 rounded transition-colors"
                                        >
                                            <X className="h-4 w-4" />
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <span className={`flex-1 text-sm ${item.is_completed ? 'text-gray-400 line-through' : 'text-gray-300'}`}>
                                            {item.item_text}
                                        </span>
                                        <button
                                            onClick={() => startEdit(item)}
                                            disabled={processing === item.id}
                                            className="p-1.5 text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10 rounded transition-colors disabled:opacity-50"
                                        >
                                            <Edit2 className="h-4 w-4" />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(item.id)}
                                            disabled={processing === item.id}
                                            className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded transition-colors disabled:opacity-50"
                                        >
                                            {processing === item.id ? (
                                                <Loader2 className="h-4 w-4 animate-spin" />
                                            ) : (
                                                <X className="h-4 w-4" />
                                            )}
                                        </button>
                                    </>
                                )}
                            </div>
                        ))}
                </div>
            )}
        </div>
    );
}
