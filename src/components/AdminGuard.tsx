'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Loader2 } from 'lucide-react';

export default function AdminGuard({ children }: { children: React.ReactNode }) {
    const [loading, setLoading] = useState(true);
    const [isAdmin, setIsAdmin] = useState(false);
    const router = useRouter();

    useEffect(() => {
        const checkAdmin = async () => {
            try {
                const { data: { session } } = await supabase.auth.getSession();

                if (!session) {
                    router.replace('/login');
                    return;
                }

                // Check if user is admin
                const { data: profile, error } = await supabase
                    .from('profiles')
                    .select('role, is_active')
                    .eq('id', session.user.id)
                    .single();

                if (error || !profile) {
                    router.replace('/');
                    return;
                }

                if (profile.role !== 'admin' || !profile.is_active) {
                    router.replace('/');
                    return;
                }

                setIsAdmin(true);
                setLoading(false);
            } catch (error) {
                console.error('Error checking admin:', error);
                router.replace('/');
            }
        };

        checkAdmin();

        // Listen for auth changes
        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            if (event === 'SIGNED_OUT' || !session) {
                router.replace('/login');
            }
        });

        return () => {
            subscription.unsubscribe();
        };
    }, [router]);

    if (loading) {
        return (
            <div className="flex h-screen w-full items-center justify-center bg-gray-50">
                <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            </div>
        );
    }

    if (!isAdmin) {
        return null;
    }

    return <>{children}</>;
}
