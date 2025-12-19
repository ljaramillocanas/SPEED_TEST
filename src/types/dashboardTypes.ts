export interface DashboardMetrics {
    totalTests: number;
    activeTests: number;
    completedTests: number;
    escalatedTests: number;
    successRate: number;
}

export interface TrendDataPoint {
    date: string;
    total: number;
    completed: number;
    escalated: number;
}

export interface StatusDistribution {
    name: string;
    value: number;
    color: string;
}

export interface ApplicationStats {
    name: string;
    value: number;
    color: string;
}

export interface RecentActivity {
    id: string;
    test_name: string | null;
    application: string;
    status: string;
    status_color: string;
    updated_at: string;
    user_name: string;
}
