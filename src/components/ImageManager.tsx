'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { TestImage } from '@/types';
import { Upload, X, Loader2, Trash2, AlertCircle } from 'lucide-react';

interface ImageManagerProps {
    testId: string;
    images: TestImage[];
    onImagesChange: () => void;
    onImageAdded?: (count: number) => void;
    onImageRemoved?: (imageId: string) => void;
}

export default function ImageManager({
    testId,
    images,
    onImagesChange,
    onImageAdded,
    onImageRemoved
}: ImageManagerProps) {
    const [uploading, setUploading] = useState(false);
    const [deleting, setDeleting] = useState<string | null>(null);
    const [files, setFiles] = useState<File[]>([]);
    const [previews, setPreviews] = useState<string[]>([]);
    const [error, setError] = useState<string | null>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const newFiles = Array.from(e.target.files);

            // Validate file types
            const invalidFiles = newFiles.filter(file => !file.type.startsWith('image/'));
            if (invalidFiles.length > 0) {
                setError('Solo se permiten archivos de imagen');
                return;
            }

            // Validate file sizes (10MB max)
            const largeFiles = newFiles.filter(file => file.size > 10 * 1024 * 1024);
            if (largeFiles.length > 0) {
                setError('Las imágenes deben ser menores a 10MB');
                return;
            }

            setError(null);
            setFiles(prev => [...prev, ...newFiles]);

            // Create previews
            const newPreviews = newFiles.map(file => URL.createObjectURL(file));
            setPreviews(prev => [...prev, ...newPreviews]);
        }
    };

    const removePreview = (index: number) => {
        URL.revokeObjectURL(previews[index]);
        setFiles(prev => prev.filter((_, i) => i !== index));
        setPreviews(prev => prev.filter((_, i) => i !== index));
    };

    const handleUpload = async () => {
        if (files.length === 0) return;

        setUploading(true);
        setError(null);

        try {
            const uploadPromises = files.map(async (file) => {
                const fileExt = file.name.split('.').pop();
                const fileName = `${testId}/${Math.random()}.${fileExt}`;
                const filePath = `${fileName}`;

                const { error: uploadError } = await supabase.storage
                    .from('evidence')
                    .upload(filePath, file);

                if (uploadError) throw uploadError;

                const { data: { publicUrl } } = supabase.storage
                    .from('evidence')
                    .getPublicUrl(filePath);

                return supabase.from('test_images').insert({
                    test_id: testId,
                    storage_path: filePath,
                    public_url: publicUrl
                });
            });

            await Promise.all(uploadPromises);

            // Clean up previews
            previews.forEach(preview => URL.revokeObjectURL(preview));
            setFiles([]);
            setPreviews([]);

            // Notify parent
            if (onImageAdded) {
                onImageAdded(files.length);
            }
            onImagesChange();

        } catch (error: any) {
            console.error('Error uploading images:', error);
            setError(error.message || 'Error al subir las imágenes');
        } finally {
            setUploading(false);
        }
    };

    const handleDelete = async (image: TestImage) => {
        if (!confirm('¿Estás seguro de eliminar esta imagen?')) {
            return;
        }

        setDeleting(image.id);
        setError(null);

        try {
            // Delete from storage
            const { error: storageError } = await supabase.storage
                .from('evidence')
                .remove([image.storage_path]);

            if (storageError) throw storageError;

            // Delete from database
            const { error: dbError } = await supabase
                .from('test_images')
                .delete()
                .eq('id', image.id);

            if (dbError) throw dbError;

            // Notify parent
            if (onImageRemoved) {
                onImageRemoved(image.id);
            }
            onImagesChange();

        } catch (error: any) {
            console.error('Error deleting image:', error);
            setError(error.message || 'Error al eliminar la imagen');
        } finally {
            setDeleting(null);
        }
    };

    return (
        <div className="space-y-6">
            {/* Existing Images Grid */}
            {images.length > 0 && (
                <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-3">
                        Imágenes actuales ({images.length})
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                        {images.map((image) => (
                            <div key={image.id} className="relative group">
                                <a
                                    href={image.public_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="block aspect-square bg-gray-100 rounded-lg overflow-hidden border border-gray-200"
                                >
                                    <img
                                        src={image.public_url}
                                        alt="Evidencia"
                                        className="w-full h-full object-cover group-hover:opacity-75 transition-opacity"
                                    />
                                </a>
                                <button
                                    onClick={() => handleDelete(image)}
                                    disabled={deleting === image.id}
                                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1.5 shadow-md hover:bg-red-600 opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-50"
                                    title="Eliminar imagen"
                                >
                                    {deleting === image.id ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                        <Trash2 className="h-4 w-4" />
                                    )}
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Upload Area */}
            <div>
                <h4 className="text-sm font-medium text-gray-700 mb-3">
                    Agregar nuevas imágenes
                </h4>

                {/* File Input */}
                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:bg-gray-50 transition-colors cursor-pointer relative">
                    <input
                        id="image-upload"
                        name="image-upload"
                        type="file"
                        multiple
                        accept="image/*"
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        onChange={handleFileChange}
                        disabled={uploading}
                    />
                    <div className="space-y-1 text-center pointer-events-none">
                        <Upload className="mx-auto h-12 w-12 text-gray-400" />
                        <div className="flex text-sm text-gray-600">
                            <span className="relative rounded-md font-medium text-blue-600 hover:text-blue-500">
                                Sube archivos
                            </span>
                            <p className="pl-1">o arrastra y suelta</p>
                        </div>
                        <p className="text-xs text-gray-500">PNG, JPG, GIF hasta 10MB</p>
                    </div>
                </div>

                {/* Error Message */}
                {error && (
                    <div className="mt-3 flex items-center space-x-2 text-sm text-red-600 bg-red-50 p-3 rounded-md border border-red-100">
                        <AlertCircle className="h-4 w-4 flex-shrink-0" />
                        <span>{error}</span>
                    </div>
                )}

                {/* Previews */}
                {previews.length > 0 && (
                    <div className="mt-4">
                        <div className="flex items-center justify-between mb-3">
                            <p className="text-sm font-medium text-gray-700">
                                Imágenes seleccionadas ({previews.length})
                            </p>
                            <button
                                onClick={handleUpload}
                                disabled={uploading}
                                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 transition-colors"
                            >
                                {uploading ? (
                                    <>
                                        <Loader2 className="animate-spin -ml-1 mr-2 h-4 w-4" />
                                        Subiendo...
                                    </>
                                ) : (
                                    <>
                                        <Upload className="-ml-1 mr-2 h-4 w-4" />
                                        Subir {previews.length} {previews.length === 1 ? 'imagen' : 'imágenes'}
                                    </>
                                )}
                            </button>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                            {previews.map((src, index) => (
                                <div key={index} className="relative group">
                                    <img
                                        src={src}
                                        alt="Preview"
                                        className="h-24 w-full object-cover rounded-lg border border-gray-200"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => removePreview(index)}
                                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-md hover:bg-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
