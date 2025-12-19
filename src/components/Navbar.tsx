'use client';

import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { ClipboardList, LogOut, Home, ClipboardCheck, RefreshCw, User, ChevronDown, Settings, Sun, Moon } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, useRef } from 'react';
import { useTheme } from '@/contexts/ThemeContext';

export default function Navbar() {
    const router = useRouter();
    const { theme, toggleTheme } = useTheme();
    const [userEmail, setUserEmail] = useState<string | null>(null);
    const [isAdmin, setIsAdmin] = useState(false);
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        // Fetch user info
        const fetchUser = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
                setUserEmail(user.email || null);

                // Check if admin
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('role')
                    .eq('id', user.id)
                    .single();

                if (profile?.role === 'admin') {
                    setIsAdmin(true);
                }
            }
        };

        fetchUser();

        // Close dropdown when clicking outside
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setDropdownOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleLogout = async () => {
        await supabase.auth.signOut();
        router.push('/login');
    };

    return (
        <nav className="border-b backdrop-blur-xl sticky top-0 z-50 bg-white dark:bg-black border-slate-200 dark:border-slate-800">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-center h-16">
                    {/* Logo and Title */}
                    <div className="flex items-center space-x-1">
                        <Link href="/" className="flex items-center group">
                            <ClipboardList className="relative h-7 w-7 text-cyan-600 dark:text-cyan-400" />
                            <span className="ml-2.5 text-xl font-bold text-cyan-600 dark:text-cyan-400">ClearQA 360°</span>
                        </Link>
                        <div className="hidden md:flex items-center ml-8 space-x-1">
                            <Link href="/" className="px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800/50 flex items-center transition-all">
                                <Home className="h-4 w-4 mr-1.5" /> Dashboard
                            </Link>
                            <Link href="/tests" className="px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800/50 flex items-center transition-all">
                                <ClipboardCheck className="h-4 w-4 mr-1.5" /> Pruebas
                            </Link>
                            <Link href="/recurrent-cases" className="px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800/50 flex items-center transition-all">
                                <RefreshCw className="h-4 w-4 mr-1.5" /> Casos Recurrentes
                            </Link>
                            {isAdmin && (
                                <Link href="/admin" className="px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800/50 flex items-center transition-all">
                                    <Settings className="h-4 w-4 mr-1.5" /> Admin
                                </Link>
                            )}
                        </div>
                    </div>

                    {/* Theme Toggle and User Menu */}
                    <div className="flex items-center gap-2">
                        <button
                            onClick={toggleTheme}
                            className="p-2 rounded-lg text-slate-600 hover:text-cyan-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-cyan-400 dark:hover:bg-slate-800/50 transition-all"
                            title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                        >
                            {theme === 'dark' ? (
                                <Sun className="h-5 w-5" />
                            ) : (
                                <Moon className="h-5 w-5" />
                            )}
                        </button>
                    </div>

                    {/* User Profile Dropdown */}
                    <div className="flex items-center relative" ref={dropdownRef}>
                        <button
                            onClick={() => setDropdownOpen(!dropdownOpen)}
                            className="flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium text-gray-300 hover:bg-gray-800/50 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all group"
                        >
                            <div className="h-8 w-8 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 flex items-center justify-center shadow-lg shadow-purple-500/30">
                                <User className="h-5 w-5 text-white" />
                            </div>
                            <span className="hidden sm:inline max-w-[150px] truncate text-white">
                                {userEmail}
                            </span>
                            <ChevronDown className={`h-4 w-4 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
                        </button>

                        {/* Dropdown Menu */}
                        {dropdownOpen && (
                            <div className="absolute right-0 top-full mt-2 w-56 bg-gray-900 rounded-xl shadow-2xl border border-gray-800 py-2 backdrop-blur-xl">
                                <div className="px-4 py-3 border-b border-gray-800">
                                    <p className="text-sm font-medium text-white">Mi Cuenta</p>
                                    <p className="text-xs text-gray-400 truncate mt-1">{userEmail}</p>
                                </div>

                                <Link
                                    href="/profile"
                                    onClick={() => setDropdownOpen(false)}
                                    className="flex items-center px-4 py-2 text-sm text-gray-300 hover:bg-gray-800/50 hover:text-white transition-all"
                                >
                                    <User className="h-4 w-4 mr-3 text-blue-400" />
                                    Ver Perfil
                                </Link>

                                <button
                                    onClick={handleLogout}
                                    className="w-full flex items-center px-4 py-2 text-sm text-red-400 hover:bg-red-500/10 transition-all border-t border-gray-800 mt-1"
                                >
                                    <LogOut className="h-4 w-4 mr-3" />
                                    Cerrar Sesión
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div >
        </nav >
    );
}
