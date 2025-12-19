'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import AuthGuard from '@/components/AuthGuard';
import Navbar from '@/components/Navbar';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PlusCircle, Search, Filter, Loader2, Eye, Calendar, Tag, FileText, ChevronRight, Download, Sparkles, Bot, X } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Test, TestStatus } from '@/types';
import { exportTestsToExcel, ExportTest } from '@/lib/exportExcel';

export default function TestsHistoryPage() {
    const router = useRouter();
    const [tests, setTests] = useState<Test[]>([]);
    const [stats, setStats] = useState({
        total: 0,
        SFL: 0,
        SPL: 0,
        SCA: 0
    });
    const [statuses, setStatuses] = useState<TestStatus[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterApp, setFilterApp] = useState('ALL');
    const [filterStatus, setFilterStatus] = useState('ALL');

    // Summary Generation State
    const [showSummaryModal, setShowSummaryModal] = useState(false);
    const [summaryStartDate, setSummaryStartDate] = useState('');
    const [summaryEndDate, setSummaryEndDate] = useState('');
    const [generatingSummary, setGeneratingSummary] = useState(false);
    const [summaryResult, setSummaryResult] = useState('');

    useEffect(() => {
        fetchStatuses();
        fetchTests();
        // Fetch stats independently if we want them to be global, 
        // or re-fetch them if we want them to reflect search but not app filters?
        // Usually cards show global totals.
        fetchGlobalStats();
    }, [filterApp, filterStatus]); // Keeping fetchTests dependency

    const fetchGlobalStats = async () => {
        try {
            const { data, error } = await supabase
                .from('tests')
                .select('application');

            if (error) throw error;

            const allTests = data || [];
            setStats({
                total: allTests.length,
                SFL: allTests.filter(t => t.application === 'SFL').length,
                SPL: allTests.filter(t => t.application === 'SPL').length,
                SCA: allTests.filter(t => t.application === 'SCA').length,
            });
        } catch (error) {
            console.error('Error fetching stats:', error);
        }
    };

    const fetchStatuses = async () => {
        try {
            const { data, error } = await supabase
                .from('test_statuses')
                .select('*')
                .order('sort_order', { ascending: true });

            if (error) throw error;
            setStatuses(data || []);
        } catch (error) {
            console.error('Error fetching statuses:', error);
        }
    };

    const fetchTests = async () => {
        setLoading(true);
        try {
            let query = supabase
                .from('tests')
                .select(`
                    *,
                    test_statuses (
                        id,
                        name,
                        color
                    )
                `)
                .order('created_at', { ascending: false });

            if (filterApp !== 'ALL') {
                query = query.eq('application', filterApp);
            }

            if (filterStatus !== 'ALL') {
                query = query.eq('status_id', filterStatus);
            }

            const { data, error } = await query;

            if (error) throw error;
            setTests(data || []);
        } catch (error) {
            console.error('Error fetching tests:', error);
        } finally {
            setLoading(false);
        }
    };

    const filteredTests = tests.filter(test =>
        test.consecutive_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        test.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (test.test_name && test.test_name.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    const handleExportToExcel = async () => {
        // Fetch all comments for all tests
        const testsWithComments = await Promise.all(
            filteredTests.map(async (test) => {
                const { data } = await supabase
                    .from('test_updates')
                    .select('note, created_at')
                    .eq('test_id', test.id)
                    .not('note', 'is', null)
                    .order('created_at', { ascending: false });

                const updates = data || [];
                const observations = updates.map(u =>
                    `[${format(new Date(u.created_at), 'dd/MM/yyyy HH:mm', { locale: es })}] ${u.note}`
                ).join('\n---\n');

                return {
                    consecutive_code: test.consecutive_code,
                    test_name: test.test_name || 'Sin nombre',
                    application: test.application,
                    test_date: test.test_date,
                    description: test.description,
                    status_name: Array.isArray(test.test_statuses) ? test.test_statuses[0]?.name : test.test_statuses?.name || 'Sin estado',
                    created_at: test.created_at,
                    last_comment: updates[0]?.note || undefined,
                    observations: observations
                };
            })
        );

        exportTestsToExcel(testsWithComments, 'ClearQA 360°');
    };

    const handleSingleExport = async (e: React.MouseEvent, test: Test) => {
        e.stopPropagation(); // Previene navegar al detalle
        try {
            const { data } = await supabase
                .from('test_updates')
                .select('note, created_at')
                .eq('test_id', test.id)
                .not('note', 'is', null)
                .order('created_at', { ascending: false });

            const updates = data || [];
            const observations = updates.map(u =>
                `[${format(new Date(u.created_at), 'dd/MM/yyyy HH:mm', { locale: es })}] ${u.note}`
            ).join('\n---\n');

            const exportData = [{
                consecutive_code: test.consecutive_code,
                test_name: test.test_name || 'Sin nombre',
                application: test.application,
                test_date: test.test_date,
                description: test.description,
                status_name: Array.isArray(test.test_statuses) ? test.test_statuses[0]?.name : test.test_statuses?.name || 'Sin estado',
                created_at: test.created_at,
                last_comment: updates[0]?.note || undefined,
                observations: observations
            }];

            exportTestsToExcel(exportData, `prueba-${test.consecutive_code}`);
        } catch (error) {
            console.error('Error exporting single test:', error);
        }
    };
    const handleGenerateSummary = async () => {
        if (!summaryStartDate || !summaryEndDate) return;

        setGeneratingSummary(true);
        setSummaryResult('');

        try {
            const { generateBatchSummary } = await import('@/lib/ai');
            // Simulate AI delay
            await new Promise(resolve => setTimeout(resolve, 800));

            const summary = await generateBatchSummary(summaryStartDate, summaryEndDate);
            setSummaryResult(summary);

        } catch (error) {
            console.error('Error generating summary:', error);
            setSummaryResult('Error al generar el resumen. Por favor revise el rango de fechas e intente nuevamente.');
        } finally {
            setGeneratingSummary(false);
        }
    };

    return (
        <AuthGuard>
            <div className="min-h-screen bg-slate-50 dark:bg-black transition-colors duration-200 text-white">
                <Navbar />

                <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
                    {/* Header */}
                    <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                            <h1 className="text-4xl font-bold mb-2 flex items-center">
                                <Sparkles className="h-8 w-8 mr-3 text-cyan-400 animate-pulse" />
                                <span className="bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">
                                    Historial de Pruebas
                                </span>
                            </h1>
                            <p className="text-gray-400">
                                {filteredTests.length} prueba{filteredTests.length !== 1 ? 's' : ''} mostrada{filteredTests.length !== 1 ? 's' : ''}
                            </p>
                        </div>
                        <div className="flex gap-3">
                            <button
                                onClick={() => setShowSummaryModal(true)}
                                className="inline-flex items-center px-5 py-2.5 bg-gray-800 border border-cyan-500/30 text-cyan-400 font-medium rounded-xl hover:bg-gray-700 transition-all shadow-lg shadow-cyan-500/10 hover:shadow-cyan-500/20"
                            >
                                <Bot className="h-5 w-5 mr-2" />
                                Generar Resumen
                            </button>
                            <button
                                onClick={handleExportToExcel}
                                disabled={filteredTests.length === 0}
                                className="inline-flex items-center px-5 py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 text-white font-medium rounded-xl hover:from-cyan-500 hover:to-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-cyan-500/30 hover:shadow-cyan-500/50"
                            >
                                <Download className="h-5 w-5 mr-2" />
                                Exportar Excel
                            </button>
                            <Link
                                href="/tests/new"
                                className="inline-flex items-center px-6 py-2.5 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-medium rounded-xl hover:from-blue-500 hover:to-purple-500 transition-all shadow-lg shadow-cyan-500/30 hover:shadow-cyan-500/50"
                            >
                                <PlusCircle className="h-5 w-5 mr-2" />
                                Nueva Prueba
                            </Link>
                        </div>
                    </div>

                    {/* Stats Cards - Now using global stats */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                        {[
                            { label: 'Total Registrado', count: stats.total, color: 'from-cyan-600 to-blue-600', glow: 'shadow-cyan-500/30' },
                            { label: 'SFL Global', count: stats.SFL, color: 'from-blue-600 to-cyan-600', glow: 'shadow-blue-500/30' },
                            { label: 'SPL Global', count: stats.SPL, color: 'from-purple-600 to-pink-600', glow: 'shadow-purple-500/30' },
                            { label: 'SCA Global', count: stats.SCA, color: 'from-emerald-600 to-teal-600', glow: 'shadow-emerald-500/30' }
                        ].map((stat, idx) => (
                            <div key={stat.label} className="relative group">
                                <div className={`absolute -inset-0.5 bg-gradient-to-r ${stat.color} rounded-xl blur opacity-30 group-hover:opacity-60 transition`}></div>
                                <div className="relative bg-white dark:bg-gray-900 rounded-xl p-5 border border-slate-200 dark:border-gray-800 hover:bg-slate-50 dark:hover:bg-gray-800/50 transition-colors">
                                    <p className="text-sm text-slate-600 dark:text-gray-400 mb-1">{stat.label}</p>
                                    <p className="text-3xl font-bold text-cyan-600 dark:text-cyan-400">{stat.count}</p>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Filters & Search - Premium Bar */}
                    <div className="relative group mb-8 z-10">
                        <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl blur opacity-20 group-hover:opacity-30 transition duration-500"></div>
                        <div className="relative bg-white dark:bg-gray-900 rounded-2xl p-4 sm:p-6 border border-slate-200 dark:border-gray-800 shadow-xl">
                            <div className="flex flex-col lg:flex-row gap-6">
                                {/* Search */}
                                <div className="flex-1 relative">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                        <Search className="h-5 w-5 text-slate-400 dark:text-gray-400 group-focus-within:text-cyan-400 transition-colors" />
                                    </div>
                                    <input
                                        type="text"
                                        placeholder="Buscar por código, descripción o nombre..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="block w-full pl-11 pr-4 py-3 bg-slate-100 dark:bg-gray-950 border border-slate-300 dark:border-gray-700 rounded-xl text-slate-900 dark:text-gray-100 placeholder-slate-500 dark:placeholder-gray-500 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all shadow-inner"
                                    />
                                </div>

                                {/* Filters Row */}
                                <div className="flex flex-col sm:flex-row gap-4">
                                    <div className="relative min-w-[180px]">
                                        <Tag className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-500" />
                                        <select
                                            value={filterApp}
                                            onChange={(e) => setFilterApp(e.target.value)}
                                            className="block w-full pl-10 pr-8 py-3 bg-gray-950 border border-gray-700 rounded-xl text-white focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 appearance-none cursor-pointer hover:bg-gray-800 transition-colors"
                                        >
                                            <option value="ALL">Todas las Apps</option>
                                            <option value="SFL">SFL</option>
                                            <option value="SPL">SPL</option>
                                            <option value="SCA">SCA</option>
                                        </select>
                                        <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                                            <ChevronRight className="h-4 w-4 text-gray-500 rotate-90" />
                                        </div>
                                    </div>

                                    <div className="relative min-w-[180px]">
                                        <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-500" />
                                        <select
                                            value={filterStatus}
                                            onChange={(e) => setFilterStatus(e.target.value)}
                                            className="block w-full pl-10 pr-8 py-3 bg-gray-950 border border-gray-700 rounded-xl text-white focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 appearance-none cursor-pointer hover:bg-gray-800 transition-colors"
                                        >
                                            <option value="ALL">Todos los Estados</option>
                                            {statuses.map((status) => (
                                                <option key={status.id} value={status.id}>
                                                    {status.name}
                                                </option>
                                            ))}
                                        </select>
                                        <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                                            <ChevronRight className="h-4 w-4 text-gray-500 rotate-90" />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Tests Grid */}
                    {loading ? (
                        <div className="flex flex-col justify-center items-center py-32">
                            <div className="relative">
                                <div className="absolute inset-0 bg-cyan-500 blur-xl opacity-20 animate-pulse"></div>
                                <Loader2 className="relative animate-spin h-16 w-16 text-cyan-400 mb-6" />
                            </div>
                            <p className="text-gray-400 font-medium">Cargando historial de pruebas...</p>
                        </div>
                    ) : filteredTests.length === 0 ? (
                        <div className="relative group max-w-2xl mx-auto mt-12">
                            <div className="absolute -inset-1 bg-gradient-to-r from-gray-700 to-gray-800 rounded-3xl blur opacity-20"></div>
                            <div className="relative bg-white dark:bg-gray-900 rounded-3xl p-16 text-center border border-slate-200 dark:border-gray-800 shadow-2xl">
                                <div className="mx-auto w-20 h-20 bg-slate-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-6 shadow-inner">
                                    <Search className="h-10 w-10 text-slate-400 dark:text-gray-600" />
                                </div>
                                <h3 className="text-2xl font-bold text-slate-900 dark:text-gray-200 mb-3">No se encontraron pruebas</h3>
                                <p className="text-slate-600 dark:text-gray-500 mb-8 max-w-sm mx-auto">
                                    {searchTerm || filterApp !== 'ALL' || filterStatus !== 'ALL'
                                        ? 'Intenta ajustar tus filtros o términos de búsqueda para encontrar lo que buscas.'
                                        : 'Aún no hay pruebas registradas en el sistema.'
                                    }
                                </p>
                                {!searchTerm && filterApp === 'ALL' && filterStatus === 'ALL' && (
                                    <Link
                                        href="/tests/new"
                                        className="inline-flex items-center px-8 py-3 bg-gradient-to-r from-cyan-600 to-blue-600 text-white font-bold rounded-xl hover:from-cyan-500 hover:to-blue-500 shadow-lg shadow-cyan-500/30 hover:scale-105 transition-all"
                                    >
                                        <PlusCircle className="h-5 w-5 mr-2" />
                                        Crear Primera Prueba
                                    </Link>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {filteredTests.map((test) => {
                                // Robust status handling
                                const rawStatus = test.test_statuses;
                                const statusObj = Array.isArray(rawStatus) ? rawStatus[0] : rawStatus;
                                const statusName = statusObj?.name || 'Desconocido';
                                const statusColor = statusObj?.color || '#6b7280';

                                return (
                                    <div
                                        key={test.id}
                                        onClick={() => router.push(`/tests/${test.id}`)}
                                        className="group relative cursor-pointer"
                                    >
                                        <div className="absolute -inset-0.5 bg-gradient-to-r from-cyan-600 to-blue-600 rounded-2xl blur opacity-0 group-hover:opacity-100 transition duration-500"></div>
                                        <div className="relative h-full bg-white dark:bg-gray-900 rounded-2xl p-6 border border-slate-200 dark:border-gray-800 hover:border-transparent transition-all flex flex-col shadow-lg">

                                            {/* Card Header */}
                                            <div className="flex justify-between items-start mb-4">
                                                <div className="flex items-center gap-3">
                                                    <div className={`h-12 w-12 rounded-xl flex items-center justify-center text-lg font-bold shadow-lg
                                                        ${test.application === 'SFL' ? 'bg-blue-500/10 text-blue-400 ring-1 ring-blue-500/30' :
                                                            test.application === 'SPL' ? 'bg-purple-500/10 text-purple-400 ring-1 ring-purple-500/30' :
                                                                'bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/30'}`}
                                                    >
                                                        {test.application}
                                                    </div>
                                                    <div>
                                                        <h3 className="text-xl font-bold text-slate-900 dark:text-white group-hover:text-cyan-400 transition-colors">
                                                            {test.consecutive_code}
                                                        </h3>
                                                        <p className="text-xs text-slate-500 dark:text-gray-500 font-mono mt-0.5" title={test.test_name || ''}>
                                                            {test.test_name ? (test.test_name.length > 25 ? test.test_name.substring(0, 25) + '...' : test.test_name) : 'Sin nombre'}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="flex flex-col items-end gap-2">
                                                    <span
                                                        className="px-3 py-1.5 rounded-full text-xs font-bold border shadow-sm backdrop-blur-md"
                                                        style={{
                                                            backgroundColor: statusColor + '15',
                                                            color: statusColor,
                                                            borderColor: statusColor + '30',
                                                            boxShadow: `0 0 10px ${statusColor}10`
                                                        }}
                                                    >
                                                        {statusName}
                                                    </span>
                                                    <button
                                                        onClick={(e) => handleSingleExport(e, test)}
                                                        className="text-slate-400 dark:text-gray-400 hover:text-cyan-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-gray-800 p-1.5 rounded-lg transition-all"
                                                        title="Exportar esta prueba a Excel"
                                                    >
                                                        <Download className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Card Body */}
                                            <div className="flex-1 mb-5">
                                                <p className="text-slate-700 dark:text-gray-300 text-sm leading-relaxed line-clamp-2 group-hover:line-clamp-none transition-all duration-300">
                                                    {test.description}
                                                </p>
                                            </div>

                                            {/* Card Footer */}
                                            <div className="mt-auto pt-4 border-t border-gray-800 flex items-center justify-between text-xs text-gray-400">
                                                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                                                    <span className="flex items-center bg-gray-800/50 px-2 py-1 rounded-md">
                                                        <Calendar className="h-3.5 w-3.5 mr-1.5 text-gray-500" />
                                                        Prueba: {format(new Date(test.test_date), 'dd MMM', { locale: es })}
                                                    </span>
                                                    <span className="flex items-center">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-gray-600 mr-2"></span>
                                                        Creado: {format(new Date(test.created_at), 'dd MMM', { locale: es })}
                                                    </span>
                                                </div>

                                                <div className="flex items-center text-cyan-500 opacity-0 group-hover:opacity-100 transform translate-x-[-10px] group-hover:translate-x-0 transition-all duration-300 font-medium">
                                                    Ver detalles <ChevronRight className="h-4 w-4 ml-1" />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </main>

                {/* Summary Generation Modal */}
                {showSummaryModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
                        <div className="bg-gray-900 rounded-2xl border border-gray-700 w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl">
                            <div className="p-6 border-b border-gray-800 flex justify-between items-center bg-gray-900/50 rounded-t-2xl">
                                <h3 className="text-xl font-bold text-white flex items-center">
                                    <Bot className="h-6 w-6 mr-3 text-cyan-400" />
                                    Generar Resumen de Hitos
                                </h3>
                                <button
                                    onClick={() => setShowSummaryModal(false)}
                                    className="text-gray-400 hover:text-white transition-colors p-1 hover:bg-gray-800 rounded-lg"
                                >
                                    <X className="h-6 w-6" />
                                </button>
                            </div>

                            <div className="p-6 overflow-y-auto custom-scrollbar">
                                {!summaryResult ? (
                                    <div className="space-y-6">
                                        <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
                                            <p className="text-sm text-blue-200">
                                                Selecciona un rango de fechas para generar un resumen automático de todos los hitos y avances documentados en las pruebas.
                                            </p>
                                        </div>

                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <label className="block text-sm font-medium text-gray-400">Fecha Inicio</label>
                                                <input
                                                    type="date"
                                                    value={summaryStartDate}
                                                    onChange={(e) => setSummaryStartDate(e.target.value)}
                                                    className="w-full bg-gray-800 border-gray-700 text-white rounded-xl focus:ring-cyan-500 focus:border-cyan-500"
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <label className="block text-sm font-medium text-gray-400">Fecha Fin</label>
                                                <input
                                                    type="date"
                                                    value={summaryEndDate}
                                                    onChange={(e) => setSummaryEndDate(e.target.value)}
                                                    className="w-full bg-gray-800 border-gray-700 text-white rounded-xl focus:ring-cyan-500 focus:border-cyan-500"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        <div className="flex justify-between items-center mb-2">
                                            <label className="text-sm font-bold text-green-400 uppercase tracking-wider">
                                                Resumen Generado
                                            </label>
                                            <button
                                                onClick={() => {
                                                    navigator.clipboard.writeText(summaryResult);
                                                    alert('Copiado al portapapeles');
                                                }}
                                                className="text-xs bg-gray-800 hover:bg-gray-700 text-white px-3 py-1.5 rounded-lg border border-gray-700 transition-colors"
                                            >
                                                Copiar Texto
                                            </button>
                                        </div>
                                        <textarea
                                            value={summaryResult}
                                            readOnly
                                            className="w-full h-96 bg-gray-950 border border-gray-800 text-gray-300 rounded-xl p-4 font-mono text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-cyan-900/50 resize-none"
                                        />
                                    </div>
                                )}
                            </div>

                            <div className="p-6 border-t border-gray-800 bg-gray-900/50 rounded-b-2xl">
                                {!summaryResult ? (
                                    <button
                                        onClick={handleGenerateSummary}
                                        disabled={!summaryStartDate || !summaryEndDate || generatingSummary}
                                        className="w-full flex items-center justify-center py-4 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold rounded-xl shadow-lg shadow-cyan-500/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                                    >
                                        {generatingSummary ? (
                                            <>
                                                <Loader2 className="animate-spin h-5 w-5 mr-3" />
                                                Analizando Pruebas...
                                            </>
                                        ) : (
                                            <>
                                                <Sparkles className="h-5 w-5 mr-3" />
                                                Generar Resumen con IA
                                            </>
                                        )}
                                    </button>
                                ) : (
                                    <div className="flex gap-3">
                                        <button
                                            onClick={() => setSummaryResult('')}
                                            className="flex-1 py-3 bg-gray-800 hover:bg-gray-700 text-white font-medium rounded-xl border border-gray-700 transition-colors"
                                        >
                                            Generar Nuevo
                                        </button>
                                        <button
                                            onClick={() => setShowSummaryModal(false)}
                                            className="flex-1 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl shadow-lg shadow-cyan-500/20 transition-colors"
                                        >
                                            Cerrar
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </AuthGuard>
    );
}
