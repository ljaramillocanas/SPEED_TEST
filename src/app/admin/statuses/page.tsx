'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import Modal from '@/components/Modal';
import { TestStatus } from '@/types';
import { Loader2, Plus, Edit, Trash2, CheckCircle, XCircle } from 'lucide-react';

export default function StatusesPage() {
    const [statuses, setStatuses] = useState<TestStatus[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingStatus, setEditingStatus] = useState<TestStatus | null>(null);
    const [formData, setFormData] = useState({ name: '', color: '#3B82F6', is_active: true });
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    useEffect(() => {
        fetchStatuses();
    }, []);

    const fetchStatuses = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('test_statuses')
                .select('*')
                .order('sort_order', { ascending: true });

            if (error) throw error;
            setStatuses(data || []);
        } catch (error: any) {
            console.error('Error:', error);
            setMessage({ type: 'error', text: error.message });
        } finally {
            setLoading(false);
        }
    };

    const openCreateModal = () => {
        setEditingStatus(null);
        setFormData({ name: '', color: '#3B82F6', is_active: true });
        setIsModalOpen(true);
    };

    const openEditModal = (status: TestStatus) => {
        setEditingStatus(status);
        setFormData({ name: status.name, color: status.color, is_active: status.is_active });
        setIsModalOpen(true);
    };

    const handleSave = async () => {
        setSaving(true);
        setMessage(null);

        try {
            if (editingStatus) {
                // Update
                const { error } = await supabase
                    .from('test_statuses')
                    .update({
                        name: formData.name,
                        color: formData.color,
                        is_active: formData.is_active
                    })
                    .eq('id', editingStatus.id);

                if (error) throw error;
                setMessage({ type: 'success', text: 'Estado actualizado correctamente' });
            } else {
                // Create
                const maxOrder = Math.max(...statuses.map(s => s.sort_order), 0);
                const { error } = await supabase
                    .from('test_statuses')
                    .insert({
                        name: formData.name,
                        color: formData.color,
                        is_active: formData.is_active,
                        sort_order: maxOrder + 1
                    });

                if (error) throw error;
                setMessage({ type: 'success', text: 'Estado creado correctamente' });
            }

            setIsModalOpen(false);
            await fetchStatuses();
        } catch (error: any) {
            setMessage({ type: 'error', text: error.message });
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (status: TestStatus) => {
        if (!confirm('¿Estás seguro de eliminar este estado? Esta acción no se puede deshacer.')) {
            return;
        }

        try {
            // Check if any tests use this status
            const { count } = await supabase
                .from('tests')
                .select('*', { count: 'exact', head: true })
                .eq('status_id', status.id);

            if (count && count > 0) {
                setMessage({ type: 'error', text: `No se puede eliminar. ${count} prueba(s) usan este estado.` });
                return;
            }

            const { error } = await supabase
                .from('test_statuses')
                .delete()
                .eq('id', status.id);

            if (error) throw error;

            setMessage({ type: 'success', text: 'Estado eliminado correctamente' });
            await fetchStatuses();
        } catch (error: any) {
            setMessage({ type: 'error', text: error.message });
        }
    };

    const toggleActive = async (status: TestStatus) => {
        try {
            const { error } = await supabase
                .from('test_statuses')
                .update({ is_active: !status.is_active })
                .eq('id', status.id);

            if (error) throw error;
            await fetchStatuses();
            setMessage({ type: 'success', text: `Estado ${!status.is_active ? 'activado' : 'desactivado'}` });
        } catch (error: any) {
            setMessage({ type: 'error', text: error.message });
        }
    };

    return (
        <div className="min-h-screen bg-black">
            {/* Header */}
            <div className="mb-8 flex justify-between items-start">
                <div>
                    <h1 className="text-4xl font-bold mb-2 flex items-center">
                        <Plus className="h-8 w-8 mr-3 text-pink-400 animate-pulse" />
                        <span className="bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text text-transparent">
                            Gestión de Estados
                        </span>
                    </h1>
                    <p className="text-gray-400">
                        Personaliza los estados y flujos de las pruebas
                    </p>
                </div>
                <button
                    onClick={openCreateModal}
                    className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-medium rounded-xl hover:from-purple-500 hover:to-pink-500 transition-all shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50"
                >
                    <Plus className="h-5 w-5 mr-2" />
                    Nuevo Estado
                </button>
            </div>

            {/* Message */}
            {message && (
                <div className={`mb-6 p-4 rounded-xl ${message.type === 'success' ? 'bg-green-500/10 text-green-400 border border-green-500/30' : 'bg-red-500/10 text-red-400 border border-red-500/30'}`}>
                    {message.text}
                </div>
            )}

            {/* Table */}
            <div className="relative group">
                <div className="absolute -inset-0.5 bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl blur opacity-20 group-hover:opacity-30 transition"></div>
                <div className="relative bg-gray-900 rounded-2xl overflow-hidden border border-gray-800">
                    {loading ? (
                        <div className="flex justify-center p-10">
                            <Loader2 className="animate-spin h-8 w-8 text-purple-400" />
                        </div>
                    ) : (
                        <table className="min-w-full">
                            <thead className="bg-gray-800/50">
                                <tr>
                                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">Estado</th>
                                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">Color</th>
                                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">Orden</th>
                                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">Estado</th>
                                    <th className="px-6 py-4 text-right text-xs font-bold text-gray-300 uppercase tracking-wider">Acciones</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-800">
                                {statuses.map((status) => (
                                    <tr key={status.id} className="hover:bg-gray-800/50 transition-colors">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span
                                                className="px-4 py-2 inline-flex text-sm font-bold rounded-full shadow-lg"
                                                style={{ backgroundColor: status.color, color: '#ffffff' }}
                                            >
                                                {status.name}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center space-x-3">
                                                <div
                                                    className="w-8 h-8 rounded-lg border-2 border-gray-700 shadow-lg"
                                                    style={{ backgroundColor: status.color }}
                                                ></div>
                                                <span className="text-sm text-gray-400 font-mono">{status.color}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className="text-sm font-medium text-white">{status.sort_order}</span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            {status.is_active ? (
                                                <span className="flex items-center text-green-400">
                                                    <CheckCircle className="h-5 w-5 mr-2" />
                                                    Activo
                                                </span>
                                            ) : (
                                                <span className="flex items-center text-red-400">
                                                    <XCircle className="h-5 w-5 mr-2" />
                                                    Inactivo
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right space-x-3">
                                            <button
                                                onClick={() => openEditModal(status)}
                                                className="inline-flex items-center p-2 text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 rounded-lg transition-all"
                                            >
                                                <Edit className="h-5 w-5" />
                                            </button>
                                            <button
                                                onClick={() => toggleActive(status)}
                                                className={`inline-flex items-center p-2 rounded-lg transition-all ${status.is_active ? 'text-yellow-400 hover:text-yellow-300 hover:bg-yellow-500/10' : 'text-green-400 hover:text-green-300 hover:bg-green-500/10'}`}
                                            >
                                                {status.is_active ? <XCircle className="h-5 w-5" /> : <CheckCircle className="h-5 w-5" />}
                                            </button>
                                            <button
                                                onClick={() => handleDelete(status)}
                                                className="inline-flex items-center p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-all"
                                            >
                                                <Trash2 className="h-5 w-5" />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>

            {/* Create/Edit Modal */}
            <Modal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title={editingStatus ? 'Editar Estado' : 'Nuevo Estado'}
            >
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Nombre del Estado</label>
                        <input
                            type="text"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
                            placeholder="ej: En Revisión"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Color</label>
                        <div className="flex items-center space-x-3">
                            <input
                                type="color"
                                value={formData.color}
                                onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                                className="h-10 w-20 border border-gray-300 rounded cursor-pointer"
                            />
                            <input
                                type="text"
                                value={formData.color}
                                onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                                className="block flex-1 rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
                                placeholder="#3B82F6"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Preview</label>
                        <span
                            className="px-4 py-2 inline-flex text-sm font-semibold rounded-full"
                            style={{ backgroundColor: formData.color + '20', color: formData.color }}
                        >
                            {formData.name || 'Estado de ejemplo'}
                        </span>
                    </div>

                    <div className="flex items-center">
                        <input
                            type="checkbox"
                            id="is_active"
                            checked={formData.is_active}
                            onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                        <label htmlFor="is_active" className="ml-2 block text-sm text-gray-900">
                            Estado activo
                        </label>
                    </div>

                    <div className="flex justify-end space-x-3 pt-4">
                        <button
                            onClick={() => setIsModalOpen(false)}
                            className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                        >
                            Cancelar
                        </button>
                        <button
                            onClick={handleSave}
                            disabled={saving || !formData.name}
                            className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
                        >
                            {saving ? 'Guardando...' : (editingStatus ? 'Actualizar' : 'Crear')}
                        </button>
                    </div>
                </div>
            </Modal>
        </div>
    );
}
