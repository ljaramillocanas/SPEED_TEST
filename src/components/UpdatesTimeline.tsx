'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { TestUpdate, TestUpdateImage } from '@/types';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import ReactMarkdown from 'react-markdown';
import {
    CheckCircle2,
    Edit3,
    MessageSquare,
    ImagePlus,
    ImageMinus,
    Clock,
    X
} from 'lucide-react';

interface UpdatesTimelineProps {
    updates: TestUpdate[];
    loading?: boolean;
}

export default function UpdatesTimeline({ updates, loading }: UpdatesTimelineProps) {
    const [updateImages, setUpdateImages] = useState<Record<string, TestUpdateImage[]>>({});
    const [lightboxImage, setLightboxImage] = useState<string | null>(null);

    useEffect(() => {
        loadUpdateImages();
    }, [updates]);

    const loadUpdateImages = async () => {
        if (!updates || updates.length === 0) return;

        const updateIds = updates.map(u => u.id);
        const { data, error } = await supabase
            .from('test_update_images')
            .select('*')
            .in('test_update_id', updateIds);

        if (error) {
            console.error('Error loading update images:', error);
            return;
        }

        // Group images by update_id
        const grouped: Record<string, TestUpdateImage[]> = {};
        data?.forEach(img => {
            if (!grouped[img.test_update_id]) {
                grouped[img.test_update_id] = [];
            }
            grouped[img.test_update_id].push(img);
        });

        setUpdateImages(grouped);
    };

    const getUpdateIcon = (type: string) => {
        switch (type) {
            case 'status_change':
                return <CheckCircle2 className="h-5 w-5 text-cyan-400" />;
            case 'edit':
                return <Edit3 className="h-5 w-5 text-blue-400" />;
            case 'note':
                return <MessageSquare className="h-5 w-5 text-green-400" />;
            case 'image_added':
                return <ImagePlus className="h-5 w-5 text-indigo-400" />;
            case 'image_removed':
                return <ImageMinus className="h-5 w-5 text-red-400" />;
            default:
                return <Clock className="h-5 w-5 text-gray-400" />;
        }
    };

    const getUpdateLabel = (type: string) => {
        switch (type) {
            case 'status_change':
                return 'Cambio de estado';
            case 'edit':
                return 'Edición';
            case 'note':
                return 'Avance documentado';
            case 'image_added':
                return 'Imagen agregada';
            case 'image_removed':
                return 'Imagen eliminada';
            default:
                return 'Actualización';
        }
    };

    const formatValue = (value: any) => {
        if (typeof value === 'string') {
            return value;
        }
        if (typeof value === 'object' && value !== null) {
            return JSON.stringify(value);
        }
        return String(value);
    };

    if (loading) {
        return (
            <div className="flex justify-center p-8">
                <div className="animate-pulse space-y-4 w-full">
                    <div className="h-16 bg-gray-800 rounded"></div>
                    <div className="h-16 bg-gray-800 rounded"></div>
                    <div className="h-16 bg-gray-800 rounded"></div>
                </div>
            </div>
        );
    }

    if (!updates || updates.length === 0) {
        return (
            <div className="text-center py-10">
                <Clock className="h-12 w-12 text-gray-600 mx-auto mb-3" />
                <p className="text-gray-500 text-sm">No hay actualizaciones registradas aún</p>
            </div>
        );
    }

    return (
        <>
            <div className="flow-root">
                <ul className="-mb-8">
                    {updates.map((update, idx) => (
                        <li key={update.id}>
                            <div className="relative pb-8">
                                {idx !== updates.length - 1 && (
                                    <span
                                        className="absolute top-5 left-5 -ml-px h-full w-0.5 bg-gray-700"
                                        aria-hidden="true"
                                    />
                                )}
                                <div className="relative flex items-start space-x-3">
                                    <div>
                                        <div className="relative px-1">
                                            <div className="h-10 w-10 bg-gray-800 rounded-full ring-4 ring-black flex items-center justify-center border border-gray-700">
                                                {getUpdateIcon(update.update_type)}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div>
                                            <div className="text-sm">
                                                <span className="font-medium text-white">
                                                    {update.profiles?.full_name || update.profiles?.email || 'Usuario'}
                                                </span>
                                            </div>
                                            <p className="mt-0.5 text-xs text-gray-500">
                                                {formatDistanceToNow(new Date(update.created_at), {
                                                    addSuffix: true,
                                                    locale: es
                                                })}
                                            </p>
                                        </div>
                                        <div className="mt-2 text-sm">
                                            <p className="font-medium text-cyan-400">{getUpdateLabel(update.update_type)}</p>

                                            {/* Show old -> new for changes */}
                                            {update.old_value && update.new_value && (
                                                <div className="mt-2 flex items-center space-x-2 text-xs bg-gray-800/50 p-2 rounded-md border border-gray-700">
                                                    <span className="text-red-400 line-through">{formatValue(update.old_value)}</span>
                                                    <span className="text-gray-600">→</span>
                                                    <span className="text-green-400 font-medium">{formatValue(update.new_value)}</span>
                                                </div>
                                            )}

                                            {/* Show note if exists - With Markdown Support */}
                                            {update.note && (
                                                <div className="mt-2 bg-cyan-500/10 border-l-4 border-cyan-500 p-3 rounded">
                                                    <div className="text-sm text-gray-300 markdown-content">
                                                        <ReactMarkdown
                                                            components={{
                                                                strong: ({ node, ...props }) => <span className="font-bold text-cyan-200" {...props} />,
                                                                em: ({ node, ...props }) => <span className="italic text-gray-300" {...props} />,
                                                                ul: ({ node, ...props }) => <ul className="list-disc list-inside ml-2" {...props} />,
                                                                ol: ({ node, ...props }) => <ol className="list-decimal list-inside ml-2" {...props} />,
                                                                li: ({ node, ...props }) => <li className="my-0.5" {...props} />,
                                                                p: ({ node, ...props }) => <p className="mb-2 last:mb-0" {...props} />,
                                                                h1: ({ node, ...props }) => <h1 className="text-lg font-bold text-white mt-3 mb-2" {...props} />,
                                                                h2: ({ node, ...props }) => <h2 className="text-base font-bold text-gray-200 mt-2 mb-1" {...props} />,
                                                                h3: ({ node, ...props }) => <h3 className="text-sm font-bold text-gray-300 mt-2 mb-1" {...props} />,
                                                                blockquote: ({ node, ...props }) => <blockquote className="border-l-4 border-gray-600 pl-3 py-1 my-2 bg-gray-800/50 italic text-gray-400" {...props} />
                                                            }}
                                                        >
                                                            {update.note}
                                                        </ReactMarkdown>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Show images if exist */}
                                            {updateImages[update.id] && updateImages[update.id].length > 0 && (
                                                <div className="mt-3">
                                                    <p className="text-xs text-gray-500 mb-2">
                                                        {updateImages[update.id].length} imagen(es) adjunta(s):
                                                    </p>
                                                    <div className="grid grid-cols-2 gap-2">
                                                        {updateImages[update.id].map((img) => (
                                                            <div
                                                                key={img.id}
                                                                className="relative group cursor-pointer"
                                                                onClick={() => setLightboxImage(img.public_url)}
                                                            >
                                                                <img
                                                                    src={img.public_url}
                                                                    alt="Update attachment"
                                                                    className="w-full h-24 object-cover rounded border border-gray-700 hover:border-cyan-500 transition-colors"
                                                                />
                                                                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded flex items-center justify-center">
                                                                    <span className="text-white text-xs">Click para ampliar</span>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </li>
                    ))}</ul>
            </div>

            {/* Lightbox Modal */}
            {lightboxImage && (
                <div
                    className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
                    onClick={() => setLightboxImage(null)}
                >
                    <button
                        className="absolute top-4 right-4 p-2 bg-gray-800 hover:bg-gray-700 rounded-full text-white"
                        onClick={() => setLightboxImage(null)}
                    >
                        <X className="h-6 w-6" />
                    </button>
                    <img
                        src={lightboxImage}
                        alt="Enlarged view"
                        className="max-w-full max-h-full object-contain"
                        onClick={(e) => e.stopPropagation()}
                    />
                </div>
            )}
        </>
    );
}
