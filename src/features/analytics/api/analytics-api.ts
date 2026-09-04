import { api } from '@/lib/api/axios-client';
import type { AnalyticsDashboardResponse } from '../types';

const API_BASE = '/admin/analytics';

interface BackendHealth {
  status: string;
  lastEventAt?: string;
}

interface BackendDashboardResponse {
  project: string;
  dateRange: string;
  overview: {
    pageViews: {
      value: number;
      previousValue?: number;
      changePercent?: number;
      trend?: 'up' | 'down' | 'neutral';
    };
    visitors: {
      value: number;
      previousValue?: number;
      changePercent?: number;
      trend?: 'up' | 'down' | 'neutral';
    };
    ctaClicks: {
      value: number;
      previousValue?: number;
      changePercent?: number;
      trend?: 'up' | 'down' | 'neutral';
    };
    topLanguage: { code: string; name: string; sharePercent: number };
  };
  traffic: {
    points: Array<{ date: string; views: number }>;
    total: number;
  };
  topPages: {
    pages: Array<{ path: string; name: string; views: number; percentage: number }>;
  };
  topEvents: {
    events: Array<{
      event: string;
      eventLabel: string;
      page: string;
      count: number;
      changePercent?: number;
      lastSeenAt: string;
    }>;
  };
  languageUsage: {
    languages: Array<{ code: string; name: string; sessions?: number; sharePercent: number }>;
  };
  health: BackendHealth;
}

function mapHealthStatus(backend: BackendHealth): {
  trackingStatus: 'active' | 'delayed' | 'inactive' | 'unavailable';
  lastEventAt?: string;
} {
  return {
    trackingStatus: backend.status as 'active' | 'delayed' | 'inactive' | 'unavailable',
    lastEventAt: backend.lastEventAt,
  };
}

function mapDashboardResponse(backend: BackendDashboardResponse): AnalyticsDashboardResponse {
  return {
    ...backend,
    project: backend.project as 'WATER' | 'WASH',
    dateRange: backend.dateRange as '7d' | '30d' | '90d',
    health: mapHealthStatus(backend.health),
  };
}

export async function fetchAnalyticsDashboard(params: {
  project: string;
  dateRange?: string;
  fromDate?: string;
  toDate?: string;
}): Promise<AnalyticsDashboardResponse> {
  const queryParams = new URLSearchParams();
  if (params.dateRange) queryParams.set('dateRange', params.dateRange);
  if (params.fromDate) queryParams.set('fromDate', params.fromDate);
  if (params.toDate) queryParams.set('toDate', params.toDate);
  if (params.project) queryParams.set('project', params.project);

  const { data } = await api.get(`${API_BASE}?${queryParams.toString()}`);
  return mapDashboardResponse(data);
}

export async function exportAnalyticsReport(request: {
  project: string;
  dateRange: string;
  format?: 'csv' | 'json';
}): Promise<{ data: string; filename: string }> {
  const queryParams = new URLSearchParams();
  queryParams.set('project', request.project);
  queryParams.set('dateRange', request.dateRange);
  if (request.format) queryParams.set('format', request.format);

  const { data } = await api.get(`${API_BASE}/export?${queryParams.toString()}`, {
    responseType: 'blob',
  });

  return {
    data: await data.text(),
    filename: `analytics-${request.project.toLowerCase()}-${request.dateRange}.${request.format === 'csv' ? 'csv' : 'json'}`,
  };
}

export interface AnalyticsProvider {
  fetchDashboard(params: {
    project: string;
    dateRange?: string;
    fromDate?: string;
    toDate?: string;
  }): Promise<AnalyticsDashboardResponse>;
  exportReport(request: {
    project: string;
    dateRange: string;
    format?: 'csv' | 'json';
  }): Promise<{ data: string; filename: string }>;
}

export const realAnalyticsProvider: AnalyticsProvider = {
  fetchDashboard: fetchAnalyticsDashboard,
  exportReport: exportAnalyticsReport,
};

let currentProvider: AnalyticsProvider = realAnalyticsProvider;

export function setAnalyticsProvider(provider: AnalyticsProvider): void {
  currentProvider = provider;
}

export function getAnalyticsProvider(): AnalyticsProvider {
  return currentProvider;
}
