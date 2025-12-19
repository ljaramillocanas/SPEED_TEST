'use client';

import { useState } from 'react';
import { X, Ticket } from 'lucide-react';

interface ReopenModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: (ticketNumber: string) => void;
    itemType: 'test' | 'case';
}

export default function ReopenModal({ isOpen, onClose, onConfirm, itemType }: ReopenModalProps) {
    const [ticketNumber, setTicketNumber] = useState('');
    const [error, setError] = useState('');

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!ticketNumber.trim()) {
            setError('El número de ticket es requerido');
            return;
        }

        if (ticketNumber.trim().length < 3) {
            setError('El número de ticket debe tener al menos 3 caracteres');
            return;
        }

        onConfirm(ticketNumber.trim());
        setTicketNumber('');
        setError('');
    };

    const handleClose = () => {
        setTicketNumber('');
        setError('');
        onClose();
    };

    const itemLabel = itemType === 'test' ? 'prueba' : 'caso';

    return (
        <div className="fixed inset-0 bg-black/50 dark:bg-black/70 backdrop-blur-sm flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-slate-200 dark:border-gray-800 max-w-md w-full mx-4 shadow-2xl">
                <div className="px-6 py-5 border-b border-slate-200 dark:border-gray-800 flex items-center justify-between bg-gradient-to-r from-amber-600/10 to-orange-600/10">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-amber-100 dark:bg-amber-500/20 rounded-lg">
                            <Ticket className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                        </div>
                        <h3 className="text-xl font-bold text-slate-900 dark:text-white">Reabrir {itemLabel}</h3>
                    </div>
                    <button
                        onClick={handleClose}
                        className="p-1 hover:bg-slate-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
                    >
                        <X className="h-5 w-5 text-slate-600 dark:text-gray-400" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 dark:text-gray-300 mb-2">
                            Número de Ticket
                        </label>
                        <input
                            type="text"
                            value={ticketNumber}
                            onChange={(e) => {
                                setTicketNumber(e.target.value);
                                setError('');
                            }}
                            placeholder="Ej: INC-12345, TASK-678"
                            className="block w-full rounded-lg bg-slate-50 dark:bg-gray-800 border-slate-300 dark:border-gray-700 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-gray-500 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 text-sm p-3 border transition-all"
                            autoFocus
                        />
                        {error && (
                            <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>
                        )}
                        <p className="mt-2 text-xs text-slate-500 dark:text-gray-500">
                            Se requiere un ticket para reabrir {itemLabel}s completados
                        </p>
                    </div>

                    <div className="flex gap-3 pt-2">
                        <button
                            type="button"
                            onClick={handleClose}
                            className="flex-1 px-4 py-2.5 border border-gray-700 light:border-slate-300 text-gray-300 light:text-slate-700 rounded-lg hover:bg-gray-800 light:hover:bg-slate-100 transition-colors font-medium"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            className="flex-1 px-4 py-2.5 bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-lg hover:from-amber-500 hover:to-orange-500 transition-all font-medium shadow-lg shadow-amber-500/20"
                        >
                            Reabrir
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
