'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import AuthGuard from '@/components/AuthGuard';
import Navbar from '@/components/Navbar';
import UpdatesTimeline from '@/components/UpdatesTimeline';
import ImageManager from '@/components/ImageManager';
import { useRouter, useParams } from 'next/navigation';
import {
    ArrowLeft,
    Save,
    Loader2,
    Calendar,
    FileText,
    Edit3,
    Eye,
    MessageSquare,
    History,
    Home,
    Sparkles,
    Upload,
    X,
    ImagePlus,
    Bold,
    Italic,
    List,
    Download,
    Ticket
} from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import {
    Test,
    TestImage,
    TestUpdate,
    TestStatus,
    TestChecklistItem
} from '@/types';
import TestChecklist from '@/components/TestChecklist';
import ChecklistManager from '@/components/ChecklistManager';
import ReopenModal from '@/components/ReopenModal';

export default function TestDetailPage() {
    const router = useRouter();
    const params = useParams();
    const id = params.id as string;

    const [test, setTest] = useState<Test | null>(null);
    const [images, setImages] = useState<TestImage[]>([]);
    const [updates, setUpdates] = useState<TestUpdate[]>([]);
    const [statuses, setStatuses] = useState<TestStatus[]>([]);
    const [checklistItems, setChecklistItems] = useState<TestChecklistItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadingUpdates, setLoadingUpdates] = useState(true);
    const [saving, setSaving] = useState(false);
    const [generatingAI, setGeneratingAI] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);

    const [testDate, setTestDate] = useState('');
    const [application, setApplication] =
        useState<'SFL' | 'SPL' | 'SCA'>('SFL');
    const [description, setDescription] = useState('');
    const [testName, setTestName] = useState('');
    const [statusId, setStatusId] = useState('');
    const [note, setNote] = useState('');
    const [noteImages, setNoteImages] = useState<File[]>([]);
    const [noteImagePreviews, setNoteImagePreviews] = useState<string[]>([]);
    const [testResult, setTestResult] = useState<'satisfactory' | 'escalated_to_dev' | ''>('');
    const [activeTab, setActiveTab] = useState<'comments' | 'history'>('comments');

    const [message, setMessage] = useState<{
        type: 'error' | 'success';
        text: string;
    } | null>(null);
    const [showReopenModal, setShowReopenModal] = useState(false);

    // Computed: Check if test is completed
    const isCompleted = test?.test_statuses?.name?.toLowerCase().includes('completada') || false;

    const insertMarkdown = (format: 'bold' | 'italic' | 'list') => {
        const textarea = document.getElementById('note-textarea') as HTMLTextAreaElement;
        if (!textarea) return;

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const text = textarea.value;

        let before = text.substring(0, start);
        let selection = text.substring(start, end);
        let after = text.substring(end);

        let newText = '';
        let newCursorPos = 0;

        if (format === 'bold') {
            newText = `${before}**${selection || 'texto en negrita'}**${after}`;
            newCursorPos = selection ? end + 4 : start + 2;
        } else if (format === 'italic') {
            newText = `${before}_${selection || 'texto en cursiva'}_${after}`;
            newCursorPos = selection ? end + 2 : start + 1;
        } else if (format === 'list') {
            newText = `${before}\n- ${selection || 'elemento de lista'}${after}`;
            newCursorPos = selection ? end + 4 : start + 3;
        }

        setNote(newText);

        // Timeout to set cursor after render
        setTimeout(() => {
            textarea.focus();
            textarea.setSelectionRange(newCursorPos, newCursorPos);
        }, 0);
    };

    useEffect(() => {
        if (id) {
            fetchStatuses();
            fetchData();
            fetchUpdates();
            fetchChecklistItems();
        }
    }, [id]);

    /* ============================
       FETCHS
    ============================ */

    const fetchStatuses = async () => {
        const { data } = await supabase
            .from('test_statuses')
            .select('*')
            .eq('is_active', true)
            .order('sort_order');

        setStatuses(data || []);
    };

    const fetchData = async () => {
        setLoading(true);
        const { data } = await supabase
            .from('tests')
            .select(
                `*, test_statuses ( id, name, color )`
            )
            .eq('id', id)
            .single();

        if (data) {
            setTest(data);
            setTestDate(data.test_date);
            setApplication(data.application);
            setDescription(data.description);
            setStatusId(data.status_id);
            setTestName(data.test_name || '');
        }

        const { data: imageData } = await supabase
            .from('test_images')
            .select('*')
            .eq('test_id', id);

        setImages(imageData || []);
        setLoading(false);
    };

    const fetchUpdates = async () => {
        setLoadingUpdates(true);
        try {
            // 1. Fetch updates
            const { data: updatesData, error: updatesError } = await supabase
                .from('test_updates')
                .select('*')
                .eq('test_id', id)
                .order('created_at', { ascending: false });

            if (updatesError) throw updatesError;

            if (!updatesData || updatesData.length === 0) {
                setUpdates([]);
                return;
            }

            // 2. Fetch profiles manually (client-side join to avoid FK issues)
            const userIds = Array.from(new Set(updatesData.map(u => u.user_id).filter(Boolean)));

            let profilesMap: Record<string, any> = {};
            if (userIds.length > 0) {
                const { data: profilesData } = await supabase
                    .from('profiles')
                    .select('id, full_name, email')
                    .in('id', userIds);

                if (profilesData) {
                    profilesData.forEach(p => {
                        profilesMap[p.id] = p;
                    });
                }
            }

            // 3. Merge data
            const combinedUpdates = updatesData.map(u => ({
                ...u,
                profiles: profilesMap[u.user_id] || { email: 'Usuario' }
            }));

            setUpdates(combinedUpdates);
        } catch (error) {
            console.error('Error fetching updates:', error);
        } finally {
            setLoadingUpdates(false);
        }
    };

    const fetchChecklistItems = async () => {
        const { data } = await supabase
            .from('test_checklist_items')
            .select('*')
            .eq('test_id', id)
            .order('sort_order');

        setChecklistItems(data || []);
    };

    /* ============================
       HANDLERS
    ============================ */

    const createUpdate = async (
        updateType: TestUpdate['update_type'],
        oldValue: any = null,
        newValue: any = null,
        noteText: string | null = null
    ) => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        await supabase.from('test_updates').insert({
            test_id: id,
            user_id: user.id,
            update_type: updateType,
            old_value: oldValue,
            new_value: newValue,
            note: noteText
        });

        await fetchUpdates();
    };

    const handleSaveProgress = async () => {
        if (!note.trim() && noteImages.length === 0) {
            setMessage({ type: 'error', text: 'Agrega una nota o imágenes' });
            return;
        }

        setSaving(true);
        setMessage(null);

        try {
            await createUpdate('note', null, null, note);

            if (noteImages.length > 0) {
                const { data: lastUpdate } = await supabase
                    .from('test_updates')
                    .select('id')
                    .eq('test_id', id)
                    .order('created_at', { ascending: false })
                    .limit(1)
                    .single();

                if (lastUpdate) {
                    for (const imageFile of noteImages) {
                        const fileName = `${id}/updates/${Date.now()}-${imageFile.name}`;
                        const { error: uploadError } = await supabase.storage
                            .from('evidence')
                            .upload(fileName, imageFile);

                        if (!uploadError) {
                            const { data: urlData } = supabase.storage
                                .from('evidence')
                                .getPublicUrl(fileName);

                            await supabase.from('test_update_images').insert({
                                test_update_id: lastUpdate.id,
                                storage_path: fileName,
                                public_url: urlData.publicUrl
                            });
                        }
                    }
                }
            }

            setMessage({ type: 'success', text: 'Avance guardado' });
            setNote('');
            setNoteImages([]);
            setNoteImagePreviews([]);
            await fetchUpdates();
        } catch (error: any) {
            setMessage({ type: 'error', text: error.message });
        } finally {
            setSaving(false);
        }
    };

    const handleFinishTest = async () => {
        if (!testResult) {
            setMessage({ type: 'error', text: 'Selecciona un resultado para finalizar' });
            return;
        }

        if (!note.trim()) {
            setMessage({ type: 'error', text: 'Agrega una nota final' });
            return;
        }

        setSaving(true);
        setMessage(null);

        try {
            const completedStatus = statuses.find(s => s.name.toLowerCase().includes('completada'));
            if (!completedStatus) {
                throw new Error('No se encontró el estado "Completada"');
            }

            const { error: updateError } = await supabase
                .from('tests')
                .update({
                    test_result: testResult,
                    status_id: completedStatus.id
                })
                .eq('id', id);

            if (updateError) throw updateError;

            await createUpdate('note', null, null, note);

            if (noteImages.length > 0) {
                const { data: lastUpdate } = await supabase
                    .from('test_updates')
                    .select('id')
                    .eq('test_id', id)
                    .order('created_at', { ascending: false })
                    .limit(1)
                    .single();

                if (lastUpdate) {
                    for (const imageFile of noteImages) {
                        const fileName = `${id}/updates/${Date.now()}-${imageFile.name}`;
                        const { error: uploadError } = await supabase.storage
                            .from('evidence')
                            .upload(fileName, imageFile);

                        if (!uploadError) {
                            const { data: urlData } = supabase.storage
                                .from('evidence')
                                .getPublicUrl(fileName);

                            await supabase.from('test_update_images').insert({
                                test_update_id: lastUpdate.id,
                                storage_path: fileName,
                                public_url: urlData.publicUrl
                            });
                        }
                    }
                }
            }

            setMessage({ type: 'success', text: '✅ Prueba finalizada' });
            setNote('');
            setNoteImages([]);
            setNoteImagePreviews([]);
            setTestResult('');
            await fetchData();
            await fetchUpdates();
        } catch (error: any) {
            setMessage({ type: 'error', text: error.message });
        } finally {
            setSaving(false);
        }
    };

    const handleImproveNoteAI = async () => {
        if (!note.trim()) return;

        setGeneratingAI(true);
        try {
            // Simulate API delay
            await new Promise(resolve => setTimeout(resolve, 800));

            // Dynamic import to use the shared function
            const { improveTextWithAI } = await import('@/lib/ai');
            const improvedText = improveTextWithAI(note);

            setNote(improvedText);

            if (improvedText === note.trim()) {
                setMessage({ type: 'success', text: '✨ Texto optimizado' });
            } else {
                setMessage({ type: 'success', text: '✨ Redacción mejorada' });
            }

        } catch (error) {
            console.error(error);
            setMessage({ type: 'error', text: 'Error al procesar el texto' });
        } finally {
            setGeneratingAI(false);
        }
    };

    const generateAIDescription = async () => {
        setGeneratingAI(true);
        try {
            await new Promise(resolve => setTimeout(resolve, 1500));

            // Dynamic import
            const { generateTestDescription } = await import('@/lib/ai');

            const description = generateTestDescription(
                testName || 'funcionalidad del sistema',
                application,
                testDate
            );

            setDescription(description);
            setMessage({ type: 'success', text: '✨ Descripción generada con IA' });
        } catch (error) {
            console.error(error);
            setMessage({ type: 'error', text: 'Error al generar descripción' });
        } finally {
            setGeneratingAI(false);
        }
    };

    const handleSaveChanges = async () => {
        if (!test) return;

        setSaving(true);
        setMessage(null);

        try {
            const changes: any = {};
            const oldValues: any = {};
            const newValues: any = {};
            let hasChanges = false;

            if (testDate !== test.test_date) {
                changes.test_date = testDate;
                oldValues.test_date = test.test_date;
                newValues.test_date = testDate;
                hasChanges = true;
            }

            if (application !== test.application) {
                changes.application = application;
                oldValues.application = test.application;
                newValues.application = application;
                hasChanges = true;
            }

            if (description !== test.description) {
                changes.description = description;
                oldValues.description = test.description;
                newValues.description = description;
                hasChanges = true;
            }

            if (statusId !== test.status_id) {
                changes.status_id = statusId;
                const oldStatus = statuses.find(s => s.id === test.status_id);
                const newStatus = statuses.find(s => s.id === statusId);
                oldValues.status = oldStatus?.name;
                newValues.status = newStatus?.name;
                hasChanges = true;
            }

            if (!hasChanges) {
                setMessage({ type: 'error', text: 'No hay cambios' });
                setSaving(false);
                return;
            }

            const { error } = await supabase
                .from('tests')
                .update(changes)
                .eq('id', id);

            if (error) throw error;

            if (statusId !== test.status_id) {
                await createUpdate('status_change', oldValues.status, newValues.status, null);
            } else {
                await createUpdate('edit', oldValues, newValues, null);
            }

            setMessage({ type: 'success', text: 'Cambios guardados' });
            setIsEditMode(false);
            await fetchData();
        } catch (error: any) {
            setMessage({ type: 'error', text: error.message });
        } finally {
            setSaving(false);
        }
    };

    const handleCancelEdit = () => {
        if (!test) return;
        setTestDate(test.test_date);
        setApplication(test.application);
        setDescription(test.description);
        setStatusId(test.status_id);
        setIsEditMode(false);
        setMessage(null);
    };

    const handleNotePaste = (e: React.ClipboardEvent) => {
        const items = e.clipboardData?.items;
        if (!items) return;

        const imageFiles: File[] = [];
        for (let i = 0; i < items.length; i++) {
            if (items[i].type.indexOf('image') !== -1) {
                const file = items[i].getAsFile();
                if (file) imageFiles.push(file);
            }
        }

        if (imageFiles.length > 0) {
            e.preventDefault();
            addNoteImages(imageFiles);
        }
    };

    const handleNoteImagesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            addNoteImages(Array.from(e.target.files));
        }
    };

    const addNoteImages = (files: File[]) => {
        const validFiles = files.filter(file => file.type.startsWith('image/'));
        if (validFiles.length === 0) return;

        setNoteImages(prev => [...prev, ...validFiles]);

        validFiles.forEach(file => {
            const reader = new FileReader();
            reader.onloadend = () => {
                setNoteImagePreviews(prev => [...prev, reader.result as string]);
            };
            reader.readAsDataURL(file);
        });
    };

    const removeNoteImage = (index: number) => {
        setNoteImages(prev => prev.filter((_, i) => i !== index));
        setNoteImagePreviews(prev => prev.filter((_, i) => i !== index));
    };

    const handleExportTest = async () => {
        if (!test) return;

        try {
            // Get all notes (including the current one if any, or just fetch directly)
            // Ideally we fetch the latest notes from the DB to be accurate
            const { data } = await supabase
                .from('test_updates')
                .select('note, created_at')
                .eq('test_id', test.id)
                .not('note', 'is', null)
                .order('created_at', { ascending: false });

            // Format observations logic same as bulk export
            let formattedObservations = '';
            if (data && data.length > 0) {
                formattedObservations = data.map(update => {
                    const date = format(new Date(update.created_at), 'dd/MM/yyyy HH:mm', { locale: es as any }); // Cast locale to any if needed or use date-fns/locale
                    return `[${date}] ${update.note}`;
                }).join('\n---\n');
            }

            const exportData = [{
                consecutive_code: test.consecutive_code,
                test_name: test.test_name || 'Sin nombre',
                application: test.application,
                test_date: test.test_date,
                description: test.description,
                status_name: test.test_statuses?.name || 'Sin estado',
                created_at: test.created_at,
                last_comment: (data && data[0]?.note) || undefined,
                // Use the new observations field
                observations: formattedObservations || 'Sin observaciones'
            }];

            // Dynamically import to avoid server-side issues if any, though this is client component
            const { exportTestsToExcel } = await import('@/lib/exportExcel');
            exportTestsToExcel(exportData, `prueba-${test.consecutive_code}`);

            setMessage({ type: 'success', text: 'Exportación completada' });
        } catch (error) {
            console.error('Error exporting:', error);
            setMessage({ type: 'error', text: 'Error al exportar' });
        }
    };

    /* ============================
       UI STATES
    ============================ */

    const handleSuggestChecklist = async () => {
        setGeneratingAI(true);
        try {
            await new Promise(resolve => setTimeout(resolve, 1000));
            const { generateTestChecklist } = await import('@/lib/ai');
            const suggestions = generateTestChecklist(testName || '');

            // Map strings to checklist objects
            const newItems = suggestions.map((text, index) => ({
                test_id: id as string,
                item_text: text,
                is_completed: false,
                sort_order: (checklistItems.length || 0) + index
            }));

            // Ideally we'd save to DB here, but for now just update UI or insert one by one
            // Let's insert them into DB to persist
            const { error } = await supabase.from('test_checklist_items').insert(newItems);

            if (error) throw error;

            // Refresh
            fetchChecklistItems();
            setMessage({ type: 'success', text: '✨ Checklist sugerido agregado' });

        } catch (error) {
            console.error(error);
            setMessage({ type: 'error', text: 'Error al sugerir checklist' });
        } finally {
            setGeneratingAI(false);
        }
    };

    const handleReopen = async (ticketNumber: string) => {
        setSaving(true);
        setMessage(null);
        setShowReopenModal(false);

        try {
            // Find first non-completed status (typically "En Progreso")
            const inProgressStatus = statuses.find(s =>
                !s.name.toLowerCase().includes('completada')
            );

            if (!inProgressStatus) {
                throw new Error('No se encontró un estado válido para reabrir');
            }

            // Update test with reopen ticket and new status
            const { error: updateError } = await supabase
                .from('tests')
                .update({
                    status_id: inProgressStatus.id,
                    reopened_ticket: ticketNumber
                })
                .eq('id', id);

            if (updateError) throw updateError;

            // Create reopen update record
            await createUpdate(
                'note',
                null,
                null,
                `🔓 Prueba reabierta con ticket: ${ticketNumber}`
            );

            setMessage({ type: 'success', text: '✅ Prueba reabierta exitosamente' });
            await fetchData();
        } catch (error: any) {
            setMessage({ type: 'error', text: error.message || 'Error al reabrir prueba' });
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <AuthGuard>
                <div className="min-h-screen bg-black flex items-center justify-center">
                    <Loader2 className="h-10 w-10 animate-spin text-cyan-400" />
                </div>
            </AuthGuard>
        );
    }

    if (!test) {
        return (
            <AuthGuard>
                <div className="min-h-screen bg-black flex flex-col items-center justify-center text-white">
                    <h1 className="text-xl mb-4">Prueba no encontrada</h1>
                    <button
                        onClick={() => router.push('/tests')}
                        className="text-cyan-400"
                    >
                        Volver
                    </button>
                </div>
            </AuthGuard>
        );
    }

    /* ============================
       RENDER
    ============================ */

    return (
        <AuthGuard>
            <div className="min-h-screen bg-slate-50 dark:bg-black transition-colors duration-200">
                <Navbar />

                <main className="max-w-7xl mx-auto py-8 px-4">
                    {/* Breadcrumb */}
                    <div className="mb-6 flex items-center text-sm text-gray-500">
                        <button onClick={() => router.push('/')}>
                            <Home className="h-4 w-4 inline mr-1" />
                            Dashboard
                        </button>
                        <span className="mx-2">/</span>
                        <button onClick={() => router.push('/tests')}>
                            <History className="h-4 w-4 inline mr-1" />
                            Historial
                        </button>
                        <span className="mx-2">/</span>
                        <span className="text-gray-300 font-medium">
                            {test.consecutive_code}
                        </span>
                    </div>

                    <button
                        onClick={() => router.back()}
                        className="mb-6 flex items-center text-gray-400 hover:text-white"
                    >
                        <ArrowLeft className="h-5 w-5 mr-1" />
                        Volver
                    </button>

                    {/* Header Banner */}
                    <div className="bg-cyan-500 dark:bg-cyan-600 rounded-2xl shadow-lg overflow-hidden mb-6">
                        <div className="px-8 py-6">
                            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-3">
                                        <div className="p-2 bg-white/30 dark:bg-white/20 rounded-lg">
                                            <FileText className="h-6 w-6 text-white" />
                                        </div>
                                        <h1 className="text-2xl md:text-3xl font-bold text-white">
                                            {test.test_name}
                                        </h1>
                                    </div>
                                    <p className="text-cyan-50 dark:text-cyan-50">
                                        ID: {test.consecutive_code} • {format(new Date(test.created_at), "dd 'de' MMMM, yyyy", { locale: es })}
                                    </p>
                                </div>
                                <div className="flex items-center gap-3">
                                    <button
                                        onClick={handleExportTest}
                                        className="flex items-center px-4 py-2 border border-white text-white rounded-lg text-sm font-medium bg-transparent hover:bg-white/10 transition-all"
                                        title="Exportar a Excel"
                                    >
                                        <Download className="h-4 w-4 md:mr-2" />
                                        <span className="hidden md:inline">Exportar</span>
                                    </button>
                                    {!isCompleted ? (
                                        <button
                                            onClick={() => setIsEditMode(!isEditMode)}
                                            className={`flex items-center px-4 py-2 border rounded-lg text-sm font-medium transition-all ${isEditMode
                                                ? 'border-white bg-white text-cyan-600 hover:bg-gray-100'
                                                : 'border-white text-white bg-transparent hover:bg-white hover:text-cyan-600'
                                                }`}
                                        >
                                            {isEditMode ? (
                                                <>
                                                    <Eye className="h-4 w-4 mr-2" /> Ver
                                                </>
                                            ) : (
                                                <>
                                                    <Edit3 className="h-4 w-4 mr-2" /> Editar
                                                </>
                                            )}
                                        </button>
                                    ) : (
                                        <button
                                            onClick={() => setShowReopenModal(true)}
                                            className="flex items-center px-4 py-2 border border-amber-500 text-amber-400 rounded-lg text-sm font-medium bg-transparent hover:bg-amber-500/10 transition-all"
                                        >
                                            <Ticket className="h-4 w-4 mr-2" /> Reabrir
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Message */}
                    {message && (
                        <div
                            className={`mb-6 p-4 rounded-lg ${message.type === 'success'
                                ? 'bg-green-500/10 text-green-400 border border-green-500/30'
                                : 'bg-red-500/10 text-red-400 border border-red-500/30'
                                }`}
                        >
                            <p className="font-medium">{message.text}</p>
                        </div>
                    )}

                    {/* GRID PRINCIPAL */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* CONTENIDO PRINCIPAL */}
                        <div className="lg:col-span-2 space-y-6">
                            {/* DATOS DE LA PRUEBA */}
                            <div className="bg-gray-900 rounded-2xl border border-gray-800">
                                <div className="px-6 py-5 border-b border-gray-800">
                                    <h3 className="text-xl font-bold text-white">Información General</h3>
                                </div>

                                <div className="p-6 space-y-6">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div>
                                            <label className="flex items-center text-sm font-semibold text-gray-300 mb-2">
                                                Estado
                                            </label>
                                            <select
                                                disabled={!isEditMode}
                                                value={statusId}
                                                onChange={(e) => setStatusId(e.target.value)}
                                                className={`block w-full rounded-lg border-gray-700 shadow-sm text-sm p-3 border transition-all ${isEditMode
                                                    ? 'bg-gray-800 text-white focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20'
                                                    : 'bg-gray-800/50 text-gray-400 cursor-not-allowed'
                                                    }`}
                                            >
                                                {statuses.map((status: any) => (
                                                    <option key={status.id} value={status.id}>
                                                        {status.name}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="flex items-center text-sm font-semibold text-gray-300 mb-2">
                                                <Calendar className="h-4 w-4 mr-2 text-cyan-400" />
                                                Fecha de Prueba
                                            </label>
                                            <input
                                                type="date"
                                                disabled={!isEditMode}
                                                value={testDate}
                                                onChange={(e) => setTestDate(e.target.value)}
                                                className={`block w-full rounded-lg border-gray-700 shadow-sm text-sm p-3 border transition-all ${isEditMode
                                                    ? 'bg-gray-800 text-white focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20'
                                                    : 'bg-gray-800/50 text-gray-400 cursor-not-allowed'
                                                    }`}
                                            />
                                        </div>
                                        <div>
                                            <label className="flex items-center text-sm font-semibold text-gray-300 mb-2">
                                                Aplicativo
                                            </label>
                                            <select
                                                disabled={!isEditMode}
                                                value={application}
                                                onChange={(e) => setApplication(e.target.value as any)}
                                                className={`block w-full rounded-lg border-gray-700 shadow-sm text-sm p-3 border transition-all ${isEditMode
                                                    ? 'bg-gray-800 text-white focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20'
                                                    : 'bg-gray-800/50 text-gray-400 cursor-not-allowed'
                                                    }`}
                                            >
                                                <option value="SFL">SFL</option>
                                                <option value="SPL">SPL</option>
                                                <option value="SCA">SCA</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div>
                                            <label className="flex items-center text-sm font-semibold text-gray-300 mb-2">
                                                Aplicativo
                                            </label>
                                            <select
                                                disabled={!isEditMode}
                                                value={application}
                                                onChange={(e) => setApplication(e.target.value as any)}
                                                className={`block w-full rounded-lg border-gray-700 shadow-sm text-sm p-3 border transition-all ${isEditMode
                                                    ? 'bg-gray-800 text-white focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20'
                                                    : 'bg-gray-800/50 text-gray-400 cursor-not-allowed'
                                                    }`}
                                            >
                                                <option value="SFL">SFL</option>
                                                <option value="SPL">SPL</option>
                                                <option value="SCA">SCA</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="flex items-center text-sm font-semibold text-gray-300 mb-2">
                                                <FileText className="h-4 w-4 mr-2 text-cyan-400" />
                                                Nombre de Prueba
                                            </label>
                                            <input
                                                type="text"
                                                disabled={!isEditMode}
                                                value={testName}
                                                onChange={(e) => setTestName(e.target.value)}
                                                placeholder="Ej: Validación de Login..."
                                                className={`block w-full rounded-lg border-gray-700 shadow-sm text-sm p-3 border transition-all ${isEditMode
                                                    ? 'bg-gray-800 text-white focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20'
                                                    : 'bg-gray-800/50 text-gray-400 cursor-not-allowed'
                                                    }`}
                                            />
                                        </div>
                                    </div>

                                    {/* Description with AI */}
                                    <div>
                                        <div className="flex items-center justify-between mb-2">
                                            <label className="flex items-center text-sm font-semibold text-gray-300">
                                                <FileText className="h-4 w-4 mr-2 text-cyan-400" />
                                                Descripción
                                            </label>
                                            <button
                                                type="button"
                                                onClick={generateAIDescription}
                                                disabled={generatingAI}
                                                className="inline-flex items-center px-3 py-1.5 text-xs font-medium text-purple-300 bg-purple-500/10 border border-purple-500/30 rounded-lg hover:bg-purple-500/20 disabled:opacity-50 transition-all"
                                            >
                                                <Sparkles className={`h-3.5 w-3.5 mr-1.5 ${generatingAI ? 'animate-spin' : ''}`} />
                                                {generatingAI ? 'Generando...' : 'Generar con IA'}
                                            </button>
                                        </div>
                                        <textarea
                                            disabled={!isEditMode}
                                            rows={6}
                                            value={description}
                                            onChange={(e) => setDescription(e.target.value)}
                                            className={`block w-full rounded-lg border-gray-700 shadow-sm text-sm p-3 border transition-all ${isEditMode
                                                ? 'bg-gray-800 text-white focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20'
                                                : 'bg-gray-800/50 text-gray-400 cursor-not-allowed'
                                                }`}
                                            placeholder="Detalles de las pruebas realizadas..."
                                        />
                                    </div>

                                    {isEditMode && (
                                        <div className="flex justify-end gap-3 pt-4 border-t border-gray-800">
                                            <button
                                                onClick={handleCancelEdit}
                                                disabled={saving}
                                                className="px-5 py-2.5 border border-gray-700 text-sm font-medium rounded-lg text-gray-300 hover:bg-gray-800 transition-colors disabled:opacity-50"
                                            >
                                                Cancelar
                                            </button>
                                            <button
                                                onClick={handleSaveChanges}
                                                disabled={saving}
                                                className="px-6 py-2.5 text-sm font-medium rounded-lg text-white bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 disabled:opacity-50 transition-all shadow-lg shadow-cyan-500/30"
                                            >
                                                {saving ? (
                                                    <>
                                                        <Loader2 className="inline animate-spin h-4 w-4 mr-2" />
                                                        Guardando...
                                                    </>
                                                ) : (
                                                    <>
                                                        <Save className="inline h-4 w-4 mr-2" />
                                                        Guardar Cambios
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div >

                            {/* IMÁGENES */}
                            < ImageManager
                                testId={id}
                                images={images}
                                onImagesChange={fetchData}
                                onImageAdded={() => { }}
                                onImageRemoved={() => { }}
                            />

                            {/* CHECKLIST */}
                            {
                                checklistItems.length > 0 && (
                                    <TestChecklist
                                        testId={id}
                                        items={checklistItems}
                                        onUpdate={fetchChecklistItems}
                                    />
                                )
                            }

                            {/* AVANCE DE PRUEBA - INDEPENDIENTE */}
                            <div className="relative group mt-6">
                                <div className="absolute -inset-0.5 bg-gradient-to-r from-cyan-600 to-blue-600 rounded-2xl blur opacity-40 group-hover:opacity-60 transition duration-300"></div>
                                <div className="relative bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl overflow-hidden border border-cyan-500/20 shadow-2xl">
                                    <div className="px-6 py-5 border-b border-gray-700/50 bg-gradient-to-r from-cyan-600/10 to-blue-600/10">
                                        <div className="flex items-center gap-3">
                                            <div className="p-2 bg-cyan-500/20 rounded-lg">
                                                <MessageSquare className="h-5 w-5 text-cyan-400" />
                                            </div>
                                            <div>
                                                <h4 className="text-lg font-bold text-white flex items-center gap-2">
                                                    Agregar Avance de Prueba
                                                    <span className="px-2 py-0.5 bg-cyan-500/20 text-cyan-400 text-xs font-medium rounded-full">
                                                        Independiente
                                                    </span>
                                                </h4>
                                                <p className="text-xs text-gray-400 mt-0.5">
                                                    Documenta el progreso sin necesidad de editar la información de la prueba
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="px-6 py-6 space-y-5">
                                        <div>
                                            <div className="flex justify-between items-center mb-3">
                                                <label className="flex items-center text-sm font-bold text-gray-200">
                                                    <FileText className="h-4 w-4 mr-2 text-cyan-400" />
                                                    Documentación del Avance
                                                </label>
                                                <div className="flex gap-1 bg-gray-800 rounded-lg p-1 border border-gray-700">
                                                    <button
                                                        onClick={() => insertMarkdown('bold')}
                                                        className="p-1.5 hover:bg-gray-700 rounded text-gray-400 hover:text-white transition-colors"
                                                        title="Negrita"
                                                    >
                                                        <Bold className="h-4 w-4" />
                                                    </button>
                                                    <button
                                                        onClick={() => insertMarkdown('italic')}
                                                        className="p-1.5 hover:bg-gray-700 rounded text-gray-400 hover:text-white transition-colors"
                                                        title="Cursiva"
                                                    >
                                                        <Italic className="h-4 w-4" />
                                                    </button>
                                                    <button
                                                        onClick={() => insertMarkdown('list')}
                                                        className="p-1.5 hover:bg-gray-700 rounded text-gray-400 hover:text-white transition-colors"
                                                        title="Lista"
                                                    >
                                                        <List className="h-4 w-4" />
                                                    </button>
                                                    <div className="w-px bg-gray-700 mx-1"></div>
                                                    <button
                                                        type="button"
                                                        onClick={handleImproveNoteAI}
                                                        disabled={generatingAI || !note.trim()}
                                                        className="p-1.5 hover:bg-gray-700 rounded text-purple-400 hover:text-purple-300 transition-colors disabled:opacity-50"
                                                        title="Mejorar redacción con IA"
                                                    >
                                                        <Sparkles className={`h-4 w-4 ${generatingAI ? 'animate-spin' : ''}`} />
                                                    </button>
                                                </div>
                                            </div>
                                            <textarea
                                                id="note-textarea"
                                                rows={6}
                                                value={note}
                                                onChange={(e) => setNote(e.target.value)}
                                                onPaste={handleNotePaste}
                                                className="block w-full rounded-xl bg-gray-800/80 border-2 border-gray-700/50 text-white placeholder-gray-500 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/30 text-sm p-4 transition-all duration-200 hover:bg-gray-800 hover:border-gray-600"
                                                placeholder="📝 Documenta el progreso, resultados obtenidos, problemas encontrados y cualquier observación relevante..."
                                            />
                                        </div>

                                        <div className="bg-gray-800/30 rounded-xl p-4 border border-gray-700/50">
                                            <div className="flex gap-3 mb-3">
                                                <label className="flex-1 flex items-center justify-center gap-2 px-5 py-3 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white rounded-xl cursor-pointer transition-all duration-200 shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/40 font-medium">
                                                    <Upload className="h-5 w-5" />
                                                    <span className="text-sm">Subir Imágenes</span>
                                                    <input
                                                        type="file"
                                                        multiple
                                                        accept="image/*"
                                                        onChange={handleNoteImagesChange}
                                                        className="hidden"
                                                    />
                                                </label>
                                            </div>
                                            <div className="flex items-center justify-center gap-2 text-xs text-gray-500">
                                                <div className="h-px bg-gray-700 flex-1"></div>
                                                <span>o presiona Ctrl+V para pegar capturas</span>
                                                <div className="h-px bg-gray-700 flex-1"></div>
                                            </div>

                                            {noteImagePreviews.length > 0 && (
                                                <div className="mt-4 p-4 bg-cyan-500/5 rounded-lg border border-cyan-500/20">
                                                    <div className="flex items-center justify-between mb-3">
                                                        <p className="text-xs text-cyan-400 font-bold flex items-center gap-2">
                                                            <ImagePlus className="h-4 w-4" />
                                                            {noteImagePreviews.length} imagen(es) lista(s) para subir
                                                        </p>
                                                    </div>
                                                    <div className="grid grid-cols-3 gap-3">
                                                        {noteImagePreviews.map((preview, index) => (
                                                            <div key={index} className="relative group">
                                                                <img
                                                                    src={preview}
                                                                    alt={`Preview ${index + 1}`}
                                                                    className="w-full h-28 object-cover rounded-lg border-2 border-gray-700 group-hover:border-cyan-500 transition-all duration-200 shadow-lg"
                                                                />
                                                                <button
                                                                    type="button"
                                                                    onClick={() => removeNoteImage(index)}
                                                                    className="absolute -top-2 -right-2 p-1.5 bg-red-500 hover:bg-red-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-lg"
                                                                >
                                                                    <X className="h-4 w-4" />
                                                                </button>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        <div className="border-t border-gray-700/50 pt-5">
                                            <label className="block text-sm font-bold text-gray-200 mb-3">
                                                📋 Resultado de Prueba (para finalizar)
                                            </label>
                                            <div className="space-y-3 mb-5">
                                                <label className="flex items-center p-3 bg-gray-800/50 rounded-lg border-2 border-gray-700 hover:border-green-500/50 cursor-pointer transition-all">
                                                    <input
                                                        type="radio"
                                                        name="testResult"
                                                        value="satisfactory"
                                                        checked={testResult === 'satisfactory'}
                                                        onChange={(e) => setTestResult(e.target.value as any)}
                                                        className="w-4 h-4 text-green-500 focus:ring-green-500"
                                                    />
                                                    <span className="ml-3 text-white font-medium">
                                                        ✅ Satisfactorio - Prueba exitosa
                                                    </span>
                                                </label>
                                                <label className="flex items-center p-3 bg-gray-800/50 rounded-lg border-2 border-gray-700 hover:border-orange-500/50 cursor-pointer transition-all">
                                                    <input
                                                        type="radio"
                                                        name="testResult"
                                                        value="escalated_to_dev"
                                                        checked={testResult === 'escalated_to_dev'}
                                                        onChange={(e) => setTestResult(e.target.value as any)}
                                                        className="w-4 h-4 text-orange-500 focus:ring-orange-500"
                                                    />
                                                    <span className="ml-3 text-white font-medium">
                                                        🔧 Escalado a Desarrollo - Requiere correcciones
                                                    </span>
                                                </label>
                                            </div>

                                            <div className="flex gap-3">
                                                <button
                                                    onClick={handleSaveProgress}
                                                    disabled={saving || (!note.trim() && noteImages.length === 0)}
                                                    className="flex-1 inline-flex items-center justify-center px-6 py-3 border border-cyan-500 rounded-xl text-base font-bold text-cyan-400 bg-transparent hover:bg-cyan-500/10 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                                                >
                                                    {saving ? (
                                                        <>
                                                            <Loader2 className="animate-spin -ml-1 mr-3 h-5 w-5" />
                                                            Guardando...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Save className="-ml-1 mr-3 h-5 w-5" />
                                                            Guardar Avance
                                                        </>
                                                    )}
                                                </button>
                                                <button
                                                    onClick={handleFinishTest}
                                                    disabled={saving || !testResult || !note.trim()}
                                                    className="flex-1 inline-flex items-center justify-center px-6 py-3 border border-transparent rounded-xl shadow-lg text-base font-bold text-white bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-green-500/40 hover:shadow-green-500/60 hover:scale-105"
                                                >
                                                    {saving ? (
                                                        <>
                                                            <Loader2 className="animate-spin -ml-1 mr-3 h-5 w-5" />
                                                            Finalizando...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <span className="text-xl mr-2">✓</span>
                                                            Finalizar Prueba
                                                        </>
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div >

                        {/* SIDEBAR TIMELINE */}
                        < div className="lg:col-span-1" >
                            <div className="bg-gray-900 rounded-2xl border border-gray-800 sticky top-6">
                                <div className="px-6 py-4 border-b border-gray-800 flex gap-4">
                                    <button
                                        onClick={() => setActiveTab('comments')}
                                        className={`pb-2 text-sm font-medium transition-colors border-b-2 ${activeTab === 'comments'
                                            ? 'border-cyan-500 text-cyan-400'
                                            : 'border-transparent text-gray-400 hover:text-gray-300'
                                            }`}
                                    >
                                        Seguimiento
                                    </button>
                                    <button
                                        onClick={() => setActiveTab('history')}
                                        className={`pb-2 text-sm font-medium transition-colors border-b-2 ${activeTab === 'history'
                                            ? 'border-blue-500 text-blue-400'
                                            : 'border-transparent text-gray-400 hover:text-gray-300'
                                            }`}
                                    >
                                        Historial Edición
                                    </button>
                                </div>
                                <div className="px-6 py-6 max-h-[80vh] overflow-y-auto">
                                    <UpdatesTimeline
                                        updates={updates.filter(u => {
                                            if (activeTab === 'comments') return u.update_type === 'note' || u.update_type === 'image_added';
                                            return u.update_type !== 'note' && u.update_type !== 'image_added';
                                        })}
                                        loading={loadingUpdates}
                                    />
                                </div>
                            </div>
                        </div >
                    </div >
                </main >

                <ReopenModal
                    isOpen={showReopenModal}
                    onClose={() => setShowReopenModal(false)}
                    onConfirm={handleReopen}
                    itemType="test"
                />
            </div >
        </AuthGuard >
    );
}
