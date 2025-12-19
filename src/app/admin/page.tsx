'use client';

import { Users, Tag, Sparkles, Home } from 'lucide-react';
import Link from 'next/link';

export default function AdminDashboard() {
    const cards = [
        {
            title: 'Gestión de Usuarios',
            description: 'Administra usuarios, roles y permisos del sistema',
            icon: Users,
            href: '/admin/users',
            gradient: 'from-blue-600 to-cyan-600',
            hoverGradient: 'from-blue-500 to-cyan-500'
        },
        {
            title: 'Gestión de Estados',
            description: 'Personaliza los estados y flujos de las pruebas',
            icon: Tag,
            href: '/admin/statuses',
            gradient: 'from-purple-600 to-pink-600',
            hoverGradient: 'from-purple-500 to-pink-500'
        },
        {
            title: 'Ir a Página Principal',
            description: 'Volver al dashboard de pruebas y gestión',
            icon: Home,
            href: '/',
            gradient: 'from-green-600 to-emerald-600',
            hoverGradient: 'from-green-500 to-emerald-500'
        }
    ];

    return (
        <div className="min-h-screen bg-black">
            {/* Header con gradiente */}
            <div className="relative mb-12">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 opacity-20 blur-3xl"></div>
                <div className="relative px-4 py-8">
                    <div className="flex items-center gap-3 mb-3">
                        <Sparkles className="h-8 w-8 text-cyan-400 animate-pulse" />
                        <h1 className="text-4xl font-bold bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
                            Panel de Administración
                        </h1>
                    </div>
                    <p className="text-gray-400 text-lg">Gestiona todos los aspectos del sistema desde aquí</p>
                </div>
            </div>

            {/* Cards Grid */}
            <div className="px-4 max-w-6xl mx-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {cards.map((card) => {
                        const Icon = card.icon;

                        return (
                            <Link
                                key={card.href}
                                href={card.href}
                                className="block group"
                            >
                                <div className="relative">
                                    {/* Glow effect */}
                                    <div className={`absolute -inset-1 bg-gradient-to-r ${card.gradient} rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-300`}></div>

                                    {/* Card */}
                                    <div className="relative bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-8 border border-gray-700/50 hover:border-gray-600 transition-all duration-300 group-hover:scale-[1.02]">
                                        {/* Icon container */}
                                        <div className={`inline-flex p-4 rounded-xl bg-gradient-to-r ${card.gradient} mb-6 shadow-lg group-hover:shadow-xl transition-all duration-300 group-hover:scale-110`}>
                                            <Icon className="h-8 w-8 text-white" />
                                        </div>

                                        {/* Content */}
                                        <h3 className="text-2xl font-bold text-white mb-3 group-hover:text-cyan-400 transition-colors">
                                            {card.title}
                                        </h3>
                                        <p className="text-gray-400 leading-relaxed">
                                            {card.description}
                                        </p>

                                        {/* Arrow indicator */}
                                        <div className="mt-6 flex items-center text-cyan-400 font-medium group-hover:translate-x-2 transition-transform">
                                            <span className="text-sm">Ir al módulo</span>
                                            <svg className="ml-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                            </svg>
                                        </div>
                                    </div>
                                </div>
                            </Link>
                        );
                    })}
                </div>

                {/* Info footer */}
                <div className="mt-12 p-6 bg-gradient-to-r from-blue-900/20 to-purple-900/20 rounded-xl border border-blue-500/20">
                    <p className="text-gray-400 text-sm text-center">
                        ✨ Tip: Usa estos módulos para configurar y mantener el sistema actualizado
                    </p>
                </div>
            </div>
        </div>
    );
}
