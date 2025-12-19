'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import AuthGuard from '@/components/AuthGuard';
import { ArrowLeft, Save, Loader2, User, Mail, Shield, Calendar } from 'lucide-react';

interface Profile {
    id: string;
    email: string;
    full_name: string | null;
    role: string;
    avatar_url: string | null;
    created_at: string;
}

export default function ProfilePage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [profile, setProfile] = useState<Profile | null>(null);
    const [fullName, setFullName] = useState('');
    const [message, setMessage] = useState<{ type: 'error' | 'success', text: string } | null>(null);

    useEffect(() => {
        fetchProfile();
    }, []);

    const fetchProfile = async () => {
        try {
            const { data: { user } } = await supabase.auth.getUser();

            if (!user) {
                router.push('/login');
                return;
            }

            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', user.id)
                .single();

            if (error) throw error;

            if (data) {
                setProfile(data);
                setFullName(data.full_name || '');
            }
        } catch (error: any) {
            console.error('Error fetching profile:', error);
            setMessage({ type: 'error', text: 'Error al cargar el perfil' });
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setMessage(null);

        try {
            const { data: { user } } = await supabase.auth.getUser();

            if (!user) throw new Error('Usuario no autenticado');

            const { error } = await supabase
                .from('profiles')
                .update({
                    full_name: fullName,
                    updated_at: new Date().toISOString()
                })
                .eq('id', user.id);

            if (error) throw error;

            setMessage({ type: 'success', text: 'Perfil actualizado exitosamente' });

            // Refresh profile data
            await fetchProfile();
        } catch (error: any) {
            console.error('Error:', error);
            setMessage({ type: 'error', text: error.message || 'Error al actualizar el perfil' });
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <AuthGuard>
                <div className="min-h-screen flex items-center justify-center bg-gray-50">
                    <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                </div>
            </AuthGuard>
        );
    }

    return (
        <AuthGuard>
            <div className="min-h-screen bg-gray-50 py-10 px-4 sm:px-6 lg:px-8">
                <div className="max-w-2xl mx-auto">
                    {/* Header */}
                    <div className="flex items-center justify-between mb-8">
                        <div className="flex items-center">
                            <button
                                onClick={() => router.back()}
                                className="mr-4 p-2 rounded-full hover:bg-gray-200 transition-colors"
                            >
                                <ArrowLeft className="h-6 w-6 text-gray-600" />
                            </button>
                            <h1 className="text-2xl font-bold text-gray-900">Mi Perfil</h1>
                        </div>
                    </div>

                    <div className="bg-white shadow-xl rounded-2xl overflow-hidden">
                        {/* Profile Header */}
                        <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-8 py-12">
                            <div className="flex items-center">
                                <div className="h-20 w-20 rounded-full bg-white flex items-center justify-center shadow-lg">
                                    <User className="h-10 w-10 text-blue-600" />
                                </div>
                                <div className="ml-6 text-white">
                                    <h2 className="text-2xl font-bold">{profile?.full_name || 'Usuario'}</h2>
                                    <p className="text-blue-100">{profile?.email}</p>
                                </div>
                            </div>
                        </div>

                        {/* Profile Form */}
                        <form onSubmit={handleSubmit} className="p-8 space-y-6">
                            {/* Email (Read-only) */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Correo Electrónico
                                </label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <Mail className="h-5 w-5 text-gray-400" />
                                    </div>
                                    <input
                                        type="email"
                                        disabled
                                        value={profile?.email || ''}
                                        className="block w-full pl-10 rounded-lg border-gray-300 bg-gray-50 text-gray-500 cursor-not-allowed sm:text-sm p-3 border"
                                    />
                                </div>
                                <p className="mt-1 text-xs text-gray-500">El correo no se puede modificar</p>
                            </div>

                            {/* Full Name */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Nombre Completo
                                </label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <User className="h-5 w-5 text-gray-400" />
                                    </div>
                                    <input
                                        type="text"
                                        required
                                        value={fullName}
                                        onChange={(e) => setFullName(e.target.value)}
                                        className="block w-full pl-10 rounded-lg border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-3 border"
                                        placeholder="Tu nombre completo"
                                    />
                                </div>
                            </div>

                            {/* Role (Read-only) */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Rol
                                </label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <Shield className="h-5 w-5 text-gray-400" />
                                    </div>
                                    <input
                                        type="text"
                                        disabled
                                        value={profile?.role || 'user'}
                                        className="block w-full pl-10 rounded-lg border-gray-300 bg-gray-50 text-gray-500 cursor-not-allowed sm:text-sm p-3 border capitalize"
                                    />
                                </div>
                            </div>

                            {/* Created At (Read-only) */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Miembro desde
                                </label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <Calendar className="h-5 w-5 text-gray-400" />
                                    </div>
                                    <input
                                        type="text"
                                        disabled
                                        value={profile?.created_at ? new Date(profile.created_at).toLocaleDateString('es-ES', {
                                            year: 'numeric',
                                            month: 'long',
                                            day: 'numeric'
                                        }) : ''}
                                        className="block w-full pl-10 rounded-lg border-gray-300 bg-gray-50 text-gray-500 cursor-not-allowed sm:text-sm p-3 border"
                                    />
                                </div>
                            </div>

                            {/* Message */}
                            {message && (
                                <div className={`p-3 rounded-lg text-sm ${message.type === 'error'
                                        ? 'bg-red-50 text-red-700 border border-red-100'
                                        : 'bg-green-50 text-green-700 border border-green-100'
                                    }`}>
                                    {message.text}
                                </div>
                            )}

                            {/* Submit Button */}
                            <div className="flex justify-end pt-4">
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-lg shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-70 transition-all"
                                >
                                    {saving ? (
                                        <>
                                            <Loader2 className="animate-spin -ml-1 mr-2 h-5 w-5" />
                                            Guardando...
                                        </>
                                    ) : (
                                        <>
                                            <Save className="-ml-1 mr-2 h-5 w-5" />
                                            Guardar Cambios
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </AuthGuard>
    );
}
