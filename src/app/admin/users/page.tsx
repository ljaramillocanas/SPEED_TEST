'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import Modal from '@/components/Modal';
import { Profile } from '@/types';
import { Loader2, Search, Edit, CheckCircle, XCircle, UserX, UserCheck, Users, Sparkles, Shield, Calendar } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export default function UsersPage() {
    const [users, setUsers] = useState<Profile[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterRole, setFilterRole] = useState('all');
    const [filterActive, setFilterActive] = useState('all');
    const [editingUser, setEditingUser] = useState<Profile | null>(null);
    const [editForm, setEditForm] = useState({ full_name: '', role: '', is_active: true });
    const [isCreating, setIsCreating] = useState(false);
    const [createForm, setCreateForm] = useState({ email: '', password: '', full_name: '', role: 'user' });
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        setLoading(true);
        try {
            let query = supabase.from('profiles').select('*').order('created_at', { ascending: false });

            const { data, error } = await query;
            if (error) throw error;
            setUsers(data || []);
        } catch (error: any) {
            console.error('Error:', error);
            setMessage({ type: 'error', text: error.message });
        } finally {
            setLoading(false);
        }
    };

    const openEditModal = (user: Profile) => {
        setEditingUser(user);
        setEditForm({
            full_name: user.full_name || '',
            role: user.role,
            is_active: user.is_active
        });
    };

    const handleSave = async () => {
        if (!editingUser) return;
        setSaving(true);
        setMessage(null);

        try {
            const { error } = await supabase
                .from('profiles')
                .update({
                    full_name: editForm.full_name,
                    role: editForm.role,
                    is_active: editForm.is_active,
                    updated_at: new Date().toISOString()
                })
                .eq('id', editingUser.id);

            if (error) throw error;

            setMessage({ type: 'success', text: 'Usuario actualizado correctamente' });
            setEditingUser(null);
            await fetchUsers();
        } catch (error: any) {
            setMessage({ type: 'error', text: error.message });
        } finally {
            setSaving(false);
        }
    };

    const handleCreate = async () => {
        setSaving(true);
        setMessage(null);

        try {
            // Validations
            if (!createForm.email || !createForm.password) {
                throw new Error('Email y contraseña son obligatorios');
            }
            if (createForm.password.length < 6) {
                throw new Error('La contraseña debe tener al menos 6 caracteres');
            }

            // Create user in Supabase Auth
            const { data: authData, error: authError } = await supabase.auth.admin.createUser({
                email: createForm.email,
                password: createForm.password,
                email_confirm: true,
                user_metadata: {
                    full_name: createForm.full_name
                }
            });

            if (authError) throw authError;

            // Update profile with role
            if (authData.user) {
                const { error: profileError } = await supabase
                    .from('profiles')
                    .update({
                        full_name: createForm.full_name,
                        role: createForm.role
                    })
                    .eq('id', authData.user.id);

                if (profileError) throw profileError;
            }

            setMessage({ type: 'success', text: 'Usuario creado correctamente' });
            setIsCreating(false);
            setCreateForm({ email: '', password: '', full_name: '', role: 'user' });
            await fetchUsers();
        } catch (error: any) {
            setMessage({ type: 'error', text: error.message });
        } finally {
            setSaving(false);
        }
    };

    const toggleUserStatus = async (user: Profile) => {
        const { data: { user: currentUser } } = await supabase.auth.getUser();
        if (currentUser?.id === user.id) {
            setMessage({ type: 'error', text: 'No puedes desactivarte a ti mismo' });
            return;
        }

        try {
            const { error } = await supabase
                .from('profiles')
                .update({ is_active: !user.is_active })
                .eq('id', user.id);

            if (error) throw error;
            await fetchUsers();
            setMessage({ type: 'success', text: `Usuario ${!user.is_active ? 'activado' : 'desactivado'}` });
        } catch (error: any) {
            setMessage({ type: 'error', text: error.message });
        }
    };

    const filteredUsers = users.filter(user => {
        const matchesSearch = user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (user.full_name || '').toLowerCase().includes(searchTerm.toLowerCase());
        const matchesRole = filterRole === 'all' || user.role === filterRole;
        const matchesActive = filterActive === 'all' ||
            (filterActive === 'active' ? user.is_active : !user.is_active);
        return matchesSearch && matchesRole && matchesActive;
    });

    // Stats
    const totalUsers = users.length;
    const activeUsers = users.filter(u => u.is_active).length;
    const adminUsers = users.filter(u => u.role === 'admin').length;

    return (
        <div>
            {/* Header */}
            <div className="mb-8 flex justify-between items-start">
                <div>
                    <h1 className="text-4xl font-bold mb-2 flex items-center">
                        <Sparkles className="h-8 w-8 mr-3 text-purple-400 animate-pulse" />
                        <span className="bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
                            Gestión de Usuarios
                        </span>
                    </h1>
                    <p className="text-gray-400">
                        Administra usuarios, roles y permisos del sistema
                    </p>
                </div>
                <button
                    onClick={() => setIsCreating(true)}
                    className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-cyan-600 to-blue-600 text-white font-medium rounded-xl hover:from-cyan-500 hover:to-blue-500 transition-all shadow-lg shadow-cyan-500/30 hover:shadow-cyan-500/50"
                >
                    <Users className="h-5 w-5 mr-2" />
                    Crear Usuario
                </button>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                {[
                    { label: 'Total Usuarios', count: totalUsers, icon: Users, color: 'from-blue-600 to-cyan-600' },
                    { label: 'Activos', count: activeUsers, icon: CheckCircle, color: 'from-green-600 to-emerald-600' },
                    { label: 'Administradores', count: adminUsers, icon: Shield, color: 'from-purple-600 to-pink-600' }
                ].map((stat) => (
                    <div key={stat.label} className="relative group">
                        <div className={`absolute -inset-0.5 bg-gradient-to-r ${stat.color} rounded-xl blur opacity-30 group-hover:opacity-60 transition`}></div>
                        <div className="relative bg-gray-900 rounded-xl p-5 border border-gray-800">
                            <div className="flex items-center justify-between mb-2">
                                <p className="text-sm text-gray-400">{stat.label}</p>
                                <stat.icon className="h-5 w-5 text-gray-500" />
                            </div>
                            <p className={`text-3xl font-bold bg-gradient-to-r ${stat.color} bg-clip-text text-transparent`}>
                                {stat.count}
                            </p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Filters */}
            <div className="relative group mb-6">
                <div className="absolute -inset-0.5 bg-gradient-to-r from-cyan- to-blue- rounded-xl blur opacity-20 group-hover:opacity-40 transition"></div>
                <div className="relative bg-gray-900 p-6 rounded-xl border border-gray-800">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-500" />
                            <input
                                type="text"
                                placeholder="Buscar por email o nombre..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10 block w-full rounded-lg bg-gray-800 border-gray-700 text-white placeholder-gray-500 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 sm:text-sm p-3 border"
                            />
                        </div>
                        <select
                            value={filterRole}
                            onChange={(e) => setFilterRole(e.target.value)}
                            className="block w-full rounded-lg bg-gray-800 border-gray-700 text-white focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 sm:text-sm p-3 border"
                        >
                            <option value="all">Todos los roles</option>
                            <option value="admin">Admin</option>
                            <option value="user">User</option>
                        </select>
                        <select
                            value={filterActive}
                            onChange={(e) => setFilterActive(e.target.value)}
                            className="block w-full rounded-lg bg-gray-800 border-gray-700 text-white focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 sm:text-sm p-3 border"
                        >
                            <option value="all">Todos los estados</option>
                            <option value="active">Activos</option>
                            <option value="inactive">Inactivos</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Message */}
            {message && (
                <div className={`mb-4 p-4 rounded-lg ${message.type === 'success' ? 'bg-green-500/10 text-green-400 border border-green-500/30' : 'bg-red-500/10 text-red-400 border border-red-500/30'}`}>
                    {message.text}
                </div>
            )}

            {/* Table */}
            <div className="relative group">
                <div className="absolute -inset-0.5 bg-gradient-to-r from-cyan-600 to-blue-600 rounded-xl blur opacity-20 group-hover:opacity-40 transition"></div>
                <div className="relative bg-gray-900 rounded-xl overflow-hidden border border-gray-800">
                    {loading ? (
                        <div className="flex justify-center p-10">
                            <Loader2 className="animate-spin h-8 w-8 text-cyan-400" />
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-800">
                                <thead className="bg-gray-800/50">
                                    <tr>
                                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Usuario</th>
                                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Rol</th>
                                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Estado</th>
                                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Creado</th>
                                        <th className="px-6 py-4 text-right text-xs font-medium text-gray-400 uppercase tracking-wider">Acciones</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-800">
                                    {filteredUsers.map((user) => (
                                        <tr key={user.id} className="hover:bg-gray-800/30 transition-colors">
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div>
                                                    <div className="text-sm font-medium text-white">{user.full_name || 'Sin nombre'}</div>
                                                    <div className="text-sm text-gray-400">{user.email}</div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${user.role === 'admin'
                                                    ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                                                    : 'bg-gray-700 text-gray-300 border border-gray-600'
                                                    }`}>
                                                    {user.role}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                {user.is_active ? (
                                                    <span className="flex items-center text-green-400">
                                                        <CheckCircle className="h-4 w-4 mr-1" />
                                                        Activo
                                                    </span>
                                                ) : (
                                                    <span className="flex items-center text-red-400">
                                                        <XCircle className="h-4 w-4 mr-1" />
                                                        Inactivo
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center text-sm text-gray-400">
                                                    <Calendar className="h-3.5 w-3.5 mr-1" />
                                                    {format(new Date(user.created_at), 'dd MMM yyyy', { locale: es })}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-3">
                                                <button
                                                    onClick={() => openEditModal(user)}
                                                    className="text-cyan-400 hover:text-cyan-300 transition-colors"
                                                >
                                                    <Edit className="h-5 w-5 inline" />
                                                </button>
                                                <button
                                                    onClick={() => toggleUserStatus(user)}
                                                    className={`transition-colors ${user.is_active ? 'text-red-400 hover:text-red-300' : 'text-green-400 hover:text-green-300'}`}
                                                >
                                                    {user.is_active ? <UserX className="h-5 w-5 inline" /> : <UserCheck className="h-5 w-5 inline" />}
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {/* Edit Modal */}
            <Modal
                isOpen={!!editingUser}
                onClose={() => setEditingUser(null)}
                title="Editar Usuario"
            >
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Nombre Completo</label>
                        <input
                            type="text"
                            value={editForm.full_name}
                            onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                            className="block w-full rounded-lg bg-gray-800 border-gray-700 text-white focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 sm:text-sm p-3 border"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Rol</label>
                        <select
                            value={editForm.role}
                            onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                            className="block w-full rounded-lg bg-gray-800 border-gray-700 text-white focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 sm:text-sm p-3 border"
                        >
                            <option value="user">User</option>
                            <option value="admin">Admin</option>
                        </select>
                    </div>
                    <div className="flex items-center">
                        <input
                            type="checkbox"
                            id="is_active"
                            checked={editForm.is_active}
                            onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })}
                            className="h-4 w-4 text-purple-600 focus:ring-purple-500 bg-gray-800 border-gray-700 rounded"
                        />
                        <label htmlFor="is_active" className="ml-2 block text-sm text-gray-300">
                            Usuario activo
                        </label>
                    </div>
                    <div className="flex justify-end space-x-3 pt-4 border-t border-gray-800">
                        <button
                            onClick={() => setEditingUser(null)}
                            className="px-5 py-2.5 border border-gray-700 rounded-lg text-sm font-medium text-gray-300 hover:bg-gray-800 transition-colors"
                        >
                            Cancelar
                        </button>
                        <button
                            onClick={handleSave}
                            disabled={saving}
                            className="px-6 py-2.5 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-gradient-to-r from-cyan- to-blue- hover:from-cyan- hover:to-blue- disabled:opacity-50 transition-all shadow-lg shadow-cyan-500/30"
                        >
                            {saving ? (
                                <>
                                    <Loader2 className="animate-spin h-4 w-4 inline mr-2" />
                                    Guardando...
                                </>
                            ) : 'Guardar'}
                        </button>
                    </div>
                </div>
            </Modal>

            {/* Create User Modal */}
            <Modal
                isOpen={isCreating}
                onClose={() => setIsCreating(false)}
                title="Crear Usuario"
            >
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Email</label>
                        <input
                            type="email"
                            value={createForm.email}
                            onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                            className="block w-full rounded-lg bg-gray-800 border-gray-700 text-white placeholder-gray-500 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 sm:text-sm p-3 border"
                            placeholder="usuario@ejemplo.com"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Contraseña</label>
                        <input
                            type="password"
                            value={createForm.password}
                            onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                            className="block w-full rounded-lg bg-gray-800 border-gray-700 text-white placeholder-gray-500 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 sm:text-sm p-3 border"
                            placeholder="Mínimo 6 caracteres"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Nombre Completo</label>
                        <input
                            type="text"
                            value={createForm.full_name}
                            onChange={(e) => setCreateForm({ ...createForm, full_name: e.target.value })}
                            className="block w-full rounded-lg bg-gray-800 border-gray-700 text-white placeholder-gray-500 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 sm:text-sm p-3 border"
                            placeholder="Juan Pérez"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Rol</label>
                        <select
                            value={createForm.role}
                            onChange={(e) => setCreateForm({ ...createForm, role: e.target.value })}
                            className="block w-full rounded-lg bg-gray-800 border-gray-700 text-white focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 sm:text-sm p-3 border"
                        >
                            <option value="user">User</option>
                            <option value="admin">Admin</option>
                        </select>
                    </div>

                    <div className="flex justify-end space-x-3 pt-4">
                        <button
                            onClick={() => setIsCreating(false)}
                            className="px-6 py-2.5 border border-gray-700 rounded-lg text-sm font-medium text-gray-300 hover:bg-gray-800 transition-colors"
                        >
                            Cancelar
                        </button>
                        <button
                            onClick={handleCreate}
                            disabled={saving || !createForm.email || !createForm.password || !createForm.full_name}
                            className="px-6 py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-lg text-sm font-medium hover:from-cyan-500 hover:to-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-cyan-500/30"
                        >
                            {saving ? (
                                <>
                                    <Loader2 className="animate-spin h-4 w-4 mr-2 inline" />
                                    Creando...
                                </>
                            ) : 'Crear Usuario'}
                        </button>
                    </div>
                </div>
            </Modal>
        </div>
    );
}
