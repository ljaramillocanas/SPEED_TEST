'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import AuthGuard from '@/components/AuthGuard';
import Navbar from '@/components/Navbar';
import Link from 'next/link';
import { PlusCircle, Sparkles } from 'lucide-react';
import { DashboardMetrics, TrendDataPoint, StatusDistribution, ApplicationStats, RecentActivity } from '@/types/dashboardTypes';

// Components
import DashboardMetricsCards from '@/components/DashboardMetrics';
import TestTrendsChart from '@/components/TestTrendsChart';
import StatusDistributionChart from '@/components/StatusDistributionChart';
import ApplicationBreakdownChart from '@/components/ApplicationBreakdownChart';
import RecentActivityFeed from '@/components/RecentActivityFeed';

export default function Dashboard() {
  const [loading, setLoading] = useState(true);

  // State for all metrics
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    totalTests: 0,
    activeTests: 0,
    completedTests: 0,
    escalatedTests: 0,
    successRate: 0
  });
  const [trendsData, setTrendsData] = useState<TrendDataPoint[]>([]);
  const [statusData, setStatusData] = useState<StatusDistribution[]>([]);
  const [appData, setAppData] = useState<ApplicationStats[]>([]);
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([]);

  useEffect(() => {
    fetchDashboardData();

    // Optional: Refresh every minute
    const interval = setInterval(fetchDashboardData, 60000);
    return () => clearInterval(interval);
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      // 1. Fetch raw data needed for aggregations
      // Limit to last 30 days for trends to optimize
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const { data: allTests, error } = await supabase
        .from('tests')
        .select(`
                    id,
                    created_at,
                    test_date,
                    test_name,
                    application,
                    status_id,
                    test_result,
                    test_statuses ( id, name, color, is_active )
                `)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Supabase query error:', JSON.stringify(error, null, 2));
        throw error;
      }
      if (!allTests) return;

      // --- CALCULATE METRICS ---

      // Counters
      const total = allTests.length;

      const getStatus = (t: any) => {
        const s = t.test_statuses;
        return Array.isArray(s) ? s[0] : s;
      };

      const completedTests = allTests.filter(t => {
        const s = getStatus(t);
        return s?.name?.toLowerCase().includes('completada');
      }).length;

      // Assuming 'escalado_a_desarrollo' is the value for escalated results, OR check status if you have a specific status
      // Checking test_result column AND status
      const escalated = allTests.filter(t => t.test_result === 'escalated_to_dev').length;

      // Active tests: Not completed
      const active = total - completedTests;

      // Success Rate: (Satisfactory / Total Finished) * 100
      // Assuming 'satisfactory' is for success
      const satisfactory = allTests.filter(t => t.test_result === 'satisfactory').length;
      const finished = satisfactory + escalated;
      const successRate = finished > 0 ? Math.round((satisfactory / finished) * 100) : 0;

      setMetrics({
        totalTests: total,
        activeTests: active,
        completedTests: completedTests,
        escalatedTests: escalated,
        successRate: successRate
      });

      // --- STATUS DISTRIBUTION ---
      const statusCounts: Record<string, { count: number, color: string }> = {};
      allTests.forEach((test: any) => {
        const s = getStatus(test);
        const statusName = s?.name || 'Unknown';
        const statusColor = s?.color || '#6b7280';

        if (!statusCounts[statusName]) {
          statusCounts[statusName] = { count: 0, color: statusColor };
        }
        statusCounts[statusName].count++;
      });

      const statusDist: StatusDistribution[] = Object.entries(statusCounts).map(([name, data]) => ({
        name,
        value: data.count,
        color: data.color
      }));
      setStatusData(statusDist);

      // --- APPLICATION STATS ---
      const appCounts: Record<string, number> = { SFL: 0, SPL: 0, SCA: 0 };
      allTests.forEach(test => {
        if (appCounts[test.application] !== undefined) {
          appCounts[test.application]++;
        }
      });

      const appStats: ApplicationStats[] = [
        { name: 'SFL', value: appCounts.SFL, color: '#3b82f6' },
        { name: 'SPL', value: appCounts.SPL, color: '#8b5cf6' },
        { name: 'SCA', value: appCounts.SCA, color: '#10b981' }
      ];
      setAppData(appStats);

      // --- TRENDS (Last 30 Days) ---
      const trendsMap = new Map<string, { total: number, completed: number }>();

      // Initialize last 30 days with 0
      for (let i = 29; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        trendsMap.set(dateStr, { total: 0, completed: 0 });
      }

      allTests.forEach((test: any) => {
        const dateStr = test.created_at.split('T')[0];
        if (trendsMap.has(dateStr)) {
          const curr = trendsMap.get(dateStr)!;
          curr.total++;
          const s = getStatus(test);
          if (s?.name?.toLowerCase().includes('completada')) {
            curr.completed++;
          }
        }
      });

      const trends: TrendDataPoint[] = Array.from(trendsMap.entries()).map(([date, counts]) => ({
        date: new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        total: counts.total,
        completed: counts.completed,
        escalated: 0 // Simplification for now
      }));
      setTrendsData(trends);

      // --- RECENT ACTIVITY ---
      const recent = allTests.slice(0, 7).map((test: any) => {
        const s = getStatus(test);
        return {
          id: test.id,
          test_name: test.test_name,
          application: test.application,
          status: s?.name || 'Unknown',
          status_color: s?.color || '#6b7280',
          updated_at: test.created_at,
          user_name: 'Usuario'
        };
      });
      setRecentActivity(recent);

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthGuard>
      <div className="min-h-screen bg-slate-50 dark:bg-black transition-colors duration-200">
        <Navbar />

        <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">

          {/* Hero Section */}
          <div className="mb-8 bg-gradient-to-br from-cyan-500 to-cyan-600 dark:from-cyan-600 dark:to-cyan-700 rounded-2xl shadow-lg p-8 md:p-10">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between">
              <div>
                <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
                  ClearQA 360°
                </h1>
                <p className="text-cyan-50 text-base max-w-2xl">
                  Panel de control integral para gestión y análisis de pruebas de software.
                </p>
              </div>
              <Link
                href="/tests/new"
                className="mt-6 md:mt-0 inline-flex items-center px-6 py-3 bg-white text-cyan-700 font-semibold rounded-lg hover:bg-cyan-50 transition-all shadow-md hover:shadow-lg"
              >
                <PlusCircle className="h-5 w-5 mr-2" />
                Nueva Prueba
              </Link>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-20">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyan-400"></div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Key Metrics Cards */}
              <DashboardMetricsCards metrics={metrics} />

              {/* Main Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 min-h-[400px]">
                  <TestTrendsChart data={trendsData} />
                </div>
                <div className="min-h-[400px]">
                  <StatusDistributionChart data={statusData} />
                </div>
              </div>

              {/* Secondary Row */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="min-h-[400px]">
                  <ApplicationBreakdownChart data={appData} />
                </div>
                <div className="min-h-[400px]">
                  <RecentActivityFeed activities={recentActivity} />
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </AuthGuard>
  );
}
