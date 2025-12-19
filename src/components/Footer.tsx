import React from 'react';

export default function Footer() {
    return (
        <footer className="border-t mt-auto bg-white dark:bg-black border-slate-200 dark:border-slate-800">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                <div className="flex flex-col md:flex-row justify-between items-center gap-2">
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                        © {new Date().getFullYear()} <span className="font-semibold text-cyan-600 dark:text-cyan-400">ClearQA 360°</span>. Todos los derechos reservados.
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-500 mt-2 md:mt-0">
                        Desarrollado por SPEED SOLUTIONS
                    </p>
                </div>
            </div>
        </footer>
    );
}
