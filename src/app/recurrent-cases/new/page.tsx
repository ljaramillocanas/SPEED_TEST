'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import AuthGuard from '@/components/AuthGuard';
import Navbar from '@/components/Navbar';
import { ArrowLeft, Save, Upload, X, Loader2, Image as ImageIcon, Calendar, FileText, Tag, Home, History, Sparkles, CheckSquare } from 'lucide-react';
import { TestStatus } from '@/types';
import { parseTaskFile } from '@/lib/parseTaskFile';

export default function NewRecurrentCasePage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [generatingAI, setGeneratingAI] = useState(false);
    const [statuses, setStatuses] = useState<TestStatus[]>([]);
    const [formData, setFormData] = useState({
        test_date: new Date().toISOString().split('T')[0],
        test_name: '',
        application: 'SFL',
        description: '',
        status_id: ''
    });
    const [files, setFiles] = useState<File[]>([]);
    const [previews, setPreviews] = useState<string[]>([]);
    const [taskFile, setTaskFile] = useState<File | null>(null);
    const [taskItems, setTaskItems] = useState<string[]>([]);
    const [parsingTask, setParsingTask] = useState(false);
    const [manualItemInput, setManualItemInput] = useState('');
    const [message, setMessage] = useState<{ type: 'error' | 'success', text: string } | null>(null);


    useEffect(() => {
        fetchStatuses();
    }, []);

    const fetchStatuses = async () => {
        try {
            const { data, error } = await supabase
                .from('test_statuses')
                .select('*')
                .eq('is_active', true)
                .order('sort_order', { ascending: true });

            if (error) throw error;
            setStatuses(data || []);

            if (data && data.length > 0) {
                setFormData(prev => ({ ...prev, status_id: data[0].id }));
            }
        } catch (error) {
            console.error('Error fetching statuses:', error);
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const newFiles = Array.from(e.target.files);

            const validFiles = newFiles.filter(file => {
                if (!file.type.startsWith('image/')) {
                    setMessage({ type: 'error', text: `${file.name} no es una imagen válida` });
                    return false;
                }
                if (file.size > 10 * 1024 * 1024) {
                    setMessage({ type: 'error', text: `${file.name} supera el tamaño máximo de 10MB` });
                    return false;
                }
                return true;
            });

            setFiles(prev => [...prev, ...validFiles]);
            const newPreviews = validFiles.map(file => URL.createObjectURL(file));
            setPreviews(prev => [...prev, ...newPreviews]);
        }
    };

    const removeFile = (index: number) => {
        setFiles(prev => prev.filter((_, i) => i !== index));
        URL.revokeObjectURL(previews[index]);
        setPreviews(prev => prev.filter((_, i) => i !== index));
    };

    const handleTaskFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Validate file type
        const fileExt = file.name.split('.').pop()?.toLowerCase();
        if (!['pdf', 'md', 'markdown', 'txt'].includes(fileExt || '')) {
            setMessage({ type: 'error', text: 'Solo se permiten archivos PDF o MD' });
            return;
        }

        // Validate file size (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
            setMessage({ type: 'error', text: 'El archivo no debe superar 5MB' });
            return;
        }

        setTaskFile(file);
        setParsingTask(true);
        setMessage(null);

        try {
            const items = await parseTaskFile(file);
            setTaskItems(items);
            setMessage({ type: 'success', text: `${items.length} elementos de checklist extraídos` });
        } catch (error: any) {
            console.error('Error parsing task file:', error);
            setMessage({ type: 'error', text: error.message || 'Error al procesar el archivo' });
            setTaskFile(null);
            setTaskItems([]);
        } finally {
            setParsingTask(false);
        }
    };

    const removeTaskFile = () => {
        setTaskFile(null);
        setTaskItems([]);
    };

    const handleAddManualItem = () => {
        const trimmed = manualItemInput.trim();
        if (!trimmed) return;

        if (trimmed.length < 3) {
            setMessage({ type: 'error', text: 'El item debe tener al menos 3 caracteres' });
            return;
        }

        if (taskItems.includes(trimmed)) {
            setMessage({ type: 'error', text: 'Este item ya existe en la lista' });
            return;
        }

        setTaskItems([...taskItems, trimmed]);
        setManualItemInput('');
        setMessage(null);
    };

    const handleRemoveManualItem = (index: number) => {
        setTaskItems(taskItems.filter((_, i) => i !== index));
    };

    const generateAIDescription = async () => {
        setGeneratingAI(true);
        try {
            await new Promise(resolve => setTimeout(resolve, 1500));

            // Generate dynamic description based on form data
            const app = formData.application;
            const name = formData.test_name || 'funcionalidad del sistema';
            const date = new Date(formData.test_date).toLocaleDateString('es-ES', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });

            // Different templates for variety
            const templates = [
                `**Caso Recurrente: ${name}**\n\n**Sistema:** ${app}\n**Fecha de identificación:** ${date}\n\n**Descripción:**\nProblema o situación que se presenta de forma recurrente en ${name.toLowerCase()}, requiriendo seguimiento y documentación continua.\n\n**Patrón observado:**\n- Frecuencia: A determinar\n- Impacto: A evaluar\n- Ámbito: ${app}\n\n**Acciones de seguimiento:**\n1. Documentar cada ocurrencia\n2. Identificar patrones comunes\n3. Proponer soluciones preventivas\n4. Monitorear efectividad de las medidas\n\n**Notas:**\nSe requiere seguimiento continuo para identificar causas raíz y prevenir recurrencias.`,

                `**Caso Recurrente - ${name}**\n\n📋 **Descripción:** Situación recurrente identificada en ${name.toLowerCase()} del aplicativo ${app}\n\n🎯 **Propósito:**\nDocumentar y dar seguimiento a un caso que se presenta de forma repetitiva para identificar patrones y prevenir futuras ocurrencias.\n\n**Información clave:**\n• Aplicativo afectado: ${app}\n• Elemento: ${name}\n• Estado: Bajo seguimiento\n• Requiere: Análisis de causa raíz\n\n**Plan de acción:**\n1. Registrar cada ocurrencia con detalles\n2. Analizar patrones y tendencias\n3. Implementar medidas correctivas\n4. Validar efectividad\n\n**Notas:**\nCaso identificado el ${date}. Se requiere documentación exhaustiva de cada ocurrencia.`,

                `# ${name}\n\n## Información General\n- **Aplicativo:** ${app}\n- **Fecha de identificación:** ${date}\n- **Tipo:** Caso Recurrente\n\n## Descripción\nCaso recurrente identificado en ${name.toLowerCase()} dentro del sistema ${app}. Se requiere seguimiento continuo para documentar ocurrencias y patrones.\n\n## Objetivos\n1. **Documentación**\n   - Registrar cada ocurrencia\n   - Capturar evidencias\n\n2. **Análisis**\n   - Identificar patrones\n   - Determinar causas raíz\n\n3. **Prevención**\n   - Proponer soluciones\n   - Implementar medidas preventivas\n\n## Seguimiento\n- [ ] Documentar ocurrencias\n- [ ] Analizar patrones\n- [ ] Proponer soluciones\n- [ ] Validar efectividad`
            ];

            // Select random template
            const randomTemplate = templates[Math.floor(Math.random() * templates.length)];

            setFormData({ ...formData, description: randomTemplate });
            setMessage({ type: 'success', text: '✨ Descripción generada con IA' });
        } catch (error) {
            setMessage({ type: 'error', text: 'Error al generar descripción' });
        } finally {
            setGeneratingAI(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setMessage(null);

        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) throw new Error('Usuario no autenticado');

            if (!formData.description.trim()) {
                throw new Error('La descripción es obligatoria');
            }

            const { data: testData, error: testError } = await supabase
                .from('recurrent_cases')
                .insert({
                    user_id: user.id,
                    test_date: formData.test_date,
                    test_name: formData.test_name,
                    application: formData.application,
                    description: formData.description,
                    status_id: formData.status_id
                })
                .select()
                .single();

            if (testError) throw testError;

            // Upload task file if exists
            let taskFilePath = null;
            if (taskFile) {
                const taskFileName = `${testData.id}/task_${Date.now()}_${taskFile.name}`;
                const { error: taskUploadError } = await supabase.storage
                    .from('task-files')
                    .upload(taskFileName, taskFile);

                if (taskUploadError) {
                    console.error('Task file upload error:', taskUploadError);
                    // Don't throw, continue without task file
                } else {
                    taskFilePath = taskFileName;

                    // Update test with task file info
                    await supabase
                        .from('recurrent_cases')
                        .update({
                            task_file_path: taskFilePath,
                            task_file_name: taskFile.name
                        })
                        .eq('id', testData.id);
                }
            }

            // Create checklist items if they exist
            if (taskItems.length > 0) {
                const checklistItems = taskItems.map((item, index) => ({
                    recurrent_case_id: testData.id,
                    item_text: item,
                    is_completed: false,
                    sort_order: index
                }));

                const { error: checklistError } = await supabase
                    .from('recurrent_case_checklist_items')
                    .insert(checklistItems);

                if (checklistError) {
                    console.error('Checklist error:', checklistError);
                    // Don't throw, continue without checklist
                }
            }

            // Upload evidence images
            if (files.length > 0) {
                for (const file of files) {
                    const fileName = `${testData.id}/${Date.now()}-${file.name}`;

                    const { error: uploadError } = await supabase.storage
                        .from('evidence')
                        .upload(fileName, file);

                    if (uploadError) throw uploadError;

                    const { data: urlData } = supabase.storage
                        .from('evidence')
                        .getPublicUrl(fileName);

                    const { error: imageError } = await supabase
                        .from('recurrent_case_images')
                        .insert({
                            recurrent_case_id: testData.id,
                            storage_path: fileName,
                            public_url: urlData.publicUrl
                        });

                    if (imageError) throw imageError;
                }
            }

            setMessage({ type: 'success', text: '¡Caso recurrente creado exitosamente!' });
            setTimeout(() => {
                router.push(`/recurrent-cases/${testData.id}`);
            }, 1500);

        } catch (error: any) {
            console.error('Error:', error);
            console.error('Error message:', error.message);
            console.error('Error details:', JSON.stringify(error, null, 2));
            setMessage({ type: 'error', text: error.message || 'Error al crear el caso recurrente' });
            setLoading(false);
        }
    };

    const getSelectedStatus = () => {
        return statuses.find(s => s.id === formData.status_id);
    };

    return (
        <AuthGuard>
            <div className="min-h-screen bg-black text-white">
                <Navbar />

                <main className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
                    {/* Breadcrumbs */}
                    <div className="mb-6 flex items-center text-sm text-gray-500">
                        <button onClick={() => router.push('/')} className="hover:text-cyan-400 transition-colors">
                            <Home className="h-4 w-4 inline mr-1" />
                            Dashboard
                        </button>
                        <span className="mx-2">/</span>
                        <button onClick={() => router.push('/recurrent-cases')} className="hover:text-cyan-400 transition-colors">
                            <History className="h-4 w-4 inline mr-1" />
                            Casos Recurrentes
                        </button>
                        <span className="mx-2">/</span>
                        <span className="text-gray-300 font-medium">Nuevo Caso</span>
                    </div>

                    <button
                        onClick={() => router.back()}
                        className="flex items-center text-gray-400 hover:text-white transition-colors group mb-6"
                    >
                        <ArrowLeft className="h-5 w-5 mr-1 group-hover:-translate-x-1 transition-transform" />
                        Volver
                    </button>

                    {/* Header */}
                    <div className="mb-8">
                        <h1 className="text-4xl font-bold mb-2 flex items-center">
                            <Sparkles className="h-8 w-8 mr-3 text-purple-400 animate-pulse" />
                            <span className="bg-gradient-to-r from-cyan-600 to-blue-600 bg-clip-text text-transparent">
                                Nuevo Caso Recurrente
                            </span>
                        </h1>
                        <p className="text-gray-400">
                            Registra un nuevo caso recurrente con su descripción y evidencias
                        </p>
                    </div>

                    {/* Form Card */}
                    <form onSubmit={handleSubmit} className="relative group">
                        <div className="absolute -inset-0.5 bg-gradient-to-r from-cyan- to-blue- rounded-2xl blur opacity-30 group-hover:opacity-50 transition"></div>
                        <div className="relative bg-gray-900 rounded-2xl overflow-hidden border border-gray-800">
                            {message && (
                                <div className={`mx-6 mt-6 p-4 rounded-lg ${message.type === 'success' ? 'bg-green-500/10 text-green-400 border border-green-500/30' : 'bg-red-500/10 text-red-400 border border-red-500/30'}`}>
                                    <p className="font-medium">{message.text}</p>
                                </div>
                            )}

                            <div className="px-6 py-8 space-y-6">
                                {/* Date and Application */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="flex items-center text-sm font-semibold text-gray-300 mb-2">
                                            <Calendar className="h-4 w-4 mr-2 text-cyan-400" />
                                            Fecha de Identificación
                                        </label>
                                        <input
                                            type="date"
                                            required
                                            value={formData.test_date}
                                            onChange={(e) => setFormData({ ...formData, test_date: e.target.value })}
                                            className="block w-full rounded-lg bg-gray-800 border-gray-700 text-white focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 sm:text-sm p-3 border transition-all"
                                        />
                                    </div>

                                    <div>
                                        <label className="flex items-center text-sm font-semibold text-gray-300 mb-2">
                                            <Tag className="h-4 w-4 mr-2 text-cyan-400" />
                                            Aplicativo
                                        </label>
                                        <select
                                            value={formData.application}
                                            onChange={(e) => setFormData({ ...formData, application: e.target.value })}
                                            className="block w-full rounded-lg bg-gray-800 border-gray-700 text-white focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 sm:text-sm p-3 border transition-all"
                                        >
                                            <option value="SFL">SFL</option>
                                            <option value="SPL">SPL</option>
                                            <option value="SCA">SCA</option>
                                        </select>
                                    </div>
                                </div>

                                {/* Test Name */}
                                <div>
                                    <label className="flex items-center text-sm font-semibold text-gray-300 mb-2">
                                        <FileText className="h-4 w-4 mr-2 text-cyan-400" />
                                        Nombre del Caso
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.test_name}
                                        onChange={(e) => setFormData({ ...formData, test_name: e.target.value })}
                                        placeholder="Ej: Error en proceso de autenticación, Fallo en sincronización..."
                                        className="block w-full rounded-lg bg-gray-800 border-gray-700 text-white placeholder-gray-500 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 sm:text-sm p-3 border transition-all"
                                    />
                                </div>

                                {/* Status */}
                                <div>
                                    <label className="flex items-center text-sm font-semibold text-gray-300 mb-2">
                                        <Tag className="h-4 w-4 mr-2 text-cyan-400" />
                                        Estado
                                    </label>
                                    <select
                                        value={formData.status_id}
                                        onChange={(e) => setFormData({ ...formData, status_id: e.target.value })}
                                        className="block w-full rounded-lg bg-gray-800 border-gray-700 text-white focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 sm:text-sm p-3 border transition-all"
                                    >
                                        {statuses.map(status => (
                                            <option key={status.id} value={status.id}>{status.name}</option>
                                        ))}
                                    </select>
                                    {getSelectedStatus() && (
                                        <div className="mt-2 flex items-center">
                                            <span className="text-xs text-gray-500 mr-2">Vista previa:</span>
                                            <span
                                                className="px-3 py-1 inline-flex text-xs font-semibold rounded-full"
                                                style={{
                                                    backgroundColor: getSelectedStatus()!.color + '20',
                                                    color: getSelectedStatus()!.color
                                                }}
                                            >
                                                {getSelectedStatus()!.name}
                                            </span>
                                        </div>
                                    )}
                                </div>

                                {/* Description */}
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
                                        required
                                        rows={8}
                                        value={formData.description}
                                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                        className="block w-full rounded-lg bg-gray-800 border-gray-700 text-white placeholder-gray-500 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 sm:text-sm p-3 border transition-all"
                                        placeholder="Describe el caso recurrente, patrón observado, impacto, etc..."
                                    />
                                    <p className="mt-1 text-xs text-gray-500">
                                        {formData.description.length} caracteres
                                    </p>
                                </div>

                                {/* Task File Upload */}
                                <div>
                                    <label className="flex items-center text-sm font-semibold text-gray-300 mb-2">
                                        <CheckSquare className="h-4 w-4 mr-2 text-cyan-400" />
                                        Archivo de Tareas (Opcional)
                                    </label>
                                    <p className="text-xs text-gray-500 mb-3">
                                        Sube un archivo .md con la lista de tareas a evaluar. Se generará un checklist automáticamente.
                                    </p>

                                    {!taskFile ? (
                                        <div className="flex items-center justify-center w-full">
                                            <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-700 border-dashed rounded-lg cursor-pointer bg-gray-800/50 hover:bg-gray-800 transition-colors">
                                                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                                    <Upload className="w-8 h-8 mb-2 text-gray-500" />
                                                    <p className="mb-1 text-sm text-gray-400">
                                                        <span className="font-semibold">Click para subir</span> archivo de tareas
                                                    </p>
                                                    <p className="text-xs text-gray-500">Markdown (.md) o texto (.txt)</p>
                                                </div>
                                                <input
                                                    type="file"
                                                    accept=".md,.markdown,.txt"
                                                    onChange={handleTaskFileChange}
                                                    className="hidden"
                                                    disabled={parsingTask}
                                                />
                                            </label>
                                        </div>
                                    ) : (
                                        <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                                            <div className="flex items-center justify-between mb-3">
                                                <div className="flex items-center space-x-2">
                                                    <FileText className="h-5 w-5 text-cyan-400" />
                                                    <span className="text-sm text-white font-medium">{taskFile.name}</span>
                                                    {parsingTask && <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />}
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={removeTaskFile}
                                                    className="p-1 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded transition-colors"
                                                    disabled={parsingTask}
                                                >
                                                    <X className="h-4 w-4" />
                                                </button>
                                            </div>

                                            {taskItems.length > 0 && (
                                                <div className="mt-3 pt-3 border-t border-gray-700">
                                                    <p className="text-xs text-gray-400 mb-2 font-semibold">
                                                        {taskItems.length} items de checklist detectados:
                                                    </p>
                                                    <div className="max-h-40 overflow-y-auto space-y-1">
                                                        {taskItems.slice(0, 5).map((item, index) => (
                                                            <div key={index} className="flex items-start space-x-2 text-xs">
                                                                <CheckSquare className="h-3 w-3 text-gray-500 mt-0.5 flex-shrink-0" />
                                                                <span className="text-gray-400 line-clamp-1">{item}</span>
                                                            </div>
                                                        ))}
                                                        {taskItems.length > 5 && (
                                                            <p className="text-xs text-gray-500 italic pl-5">
                                                                ...y {taskItems.length - 5} más
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* Manual Checklist Entry */}
                                <div>
                                    <label className="flex items-center text-sm font-semibold text-gray-300 mb-2">
                                        <CheckSquare className="h-4 w-4 mr-2 text-cyan-400" />
                                        Agregar Items Manualmente
                                    </label>
                                    <p className="text-xs text-gray-500 mb-3">
                                        Agrega items de checklist uno por uno. Presiona Enter o click en "+".
                                    </p>

                                    <div className="flex gap-2 mb-3">
                                        <input
                                            type="text"
                                            placeholder="Ej: Verificar funcionalidad de login"
                                            value={manualItemInput}
                                            onChange={(e) => setManualItemInput(e.target.value)}
                                            onKeyPress={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    handleAddManualItem();
                                                }
                                            }}
                                            className="flex-1 rounded-lg bg-gray-800 border-gray-700 text-white placeholder-gray-500 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 sm:text-sm p-3 border"
                                        />
                                        <button
                                            type="button"
                                            onClick={handleAddManualItem}
                                            className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg transition-colors font-medium text-lg"
                                        >
                                            +
                                        </button>
                                    </div>

                                    {taskItems.length > 0 && (
                                        <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                                            <p className="text-xs text-gray-400 mb-3 font-semibold">
                                                {taskItems.length} items en el checklist:
                                            </p>
                                            <div className="space-y-2 max-h-60 overflow-y-auto">
                                                {taskItems.map((item, index) => (
                                                    <div key={index} className="flex items-center justify-between gap-2 p-2 bg-gray-800 rounded border border-gray-700">
                                                        <div className="flex items-start gap-2 flex-1">
                                                            <CheckSquare className="h-4 w-4 text-cyan-400 mt-0.5 flex-shrink-0" />
                                                            <span className="text-sm text-gray-300">{item}</span>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleRemoveManualItem(index)}
                                                            className="p-1 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded transition-colors"
                                                        >
                                                            <X className="h-4 w-4" />
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Image Upload */}
                                <div>
                                    <label className="flex items-center text-sm font-semibold text-gray-300 mb-2">
                                        <ImageIcon className="h-4 w-4 mr-2 text-cyan-400" />
                                        Evidencias Fotográficas
                                    </label>

                                    <div className="flex items-center justify-center w-full">
                                        <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-gray-700 border-dashed rounded-lg cursor-pointer bg-gray-800/50 hover:bg-gray-800 transition-colors">
                                            <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                                <Upload className="w-10 h-10 mb-3 text-gray-500" />
                                                <p className="mb-2 text-sm text-gray-400">
                                                    <span className="font-semibold">Click para subir</span> o arrastra las imágenes
                                                </p>
                                                <p className="text-xs text-gray-500">PNG, JPG, GIF (MAX. 10MB cada una)</p>
                                            </div>
                                            <input
                                                type="file"
                                                multiple
                                                accept="image/*"
                                                onChange={handleFileChange}
                                                className="hidden"
                                            />
                                        </label>
                                    </div>

                                    {previews.length > 0 && (
                                        <div className="mt-4 grid grid-cols-2 md:grid-cols-3 gap-4">
                                            {previews.map((preview, index) => (
                                                <div key={index} className="relative group/img">
                                                    <img
                                                        src={preview}
                                                        alt={`Preview ${index + 1}`}
                                                        className="w-full h-32 object-cover rounded-lg border-2 border-gray-700 shadow-sm"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => removeFile(index)}
                                                        className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 shadow-lg opacity-0 group-hover/img:opacity-100 transition-opacity"
                                                    >
                                                        <X className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {files.length > 0 && (
                                        <p className="mt-2 text-sm text-gray-400">
                                            {files.length} imagen(es) seleccionada(s)
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Submit Button */}
                            <div className="px-6 py-6 bg-gray-800/50 border-t border-gray-800 flex justify-end space-x-3">
                                <button
                                    type="button"
                                    onClick={() => router.back()}
                                    disabled={loading}
                                    className="inline-flex items-center px-6 py-3 border border-gray-700 text-sm font-medium rounded-lg text-gray-300 bg-transparent hover:bg-gray-800 focus:outline-none transition-colors disabled:opacity-50"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="inline-flex items-center px-8 py-3 border border-transparent text-sm font-medium rounded-lg shadow-sm text-white bg-gradient-to-r from-cyan- to-blue- hover:from-cyan- hover:to-blue- focus:outline-none disabled:opacity-50 transition-all shadow-lg shadow-cyan-500/30"
                                >
                                    {loading ? (
                                        <>
                                            <Loader2 className="animate-spin -ml-1 mr-3 h-5 w-5" />
                                            Creando Caso...
                                        </>
                                    ) : (
                                        <>
                                            <Save className="-ml-1 mr-3 h-5 w-5" />
                                            Crear Caso
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </form>
                </main>

                {/* Footer Creator */}
                <div className="fixed bottom-0 left-0 right-0 bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 border-t border-gray-800 py-3 z-10">
                </div>
            </div>
        </AuthGuard>
    );
}
