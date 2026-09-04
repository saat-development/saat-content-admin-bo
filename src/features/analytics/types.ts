export type AnalyticsDateRange = '7d' | '30d' | '90d';

export type AnalyticsProject = 'WATER' | 'WASH';

export type AnalyticsOverview = {
  pageViews: KpiMetric;
  visitors: KpiMetric;
  ctaClicks: KpiMetric;
  topLanguage: LanguageMetric;
};

export type KpiMetric = {
  value: number;
  previousValue?: number;
  changePercent?: number;
  trend?: 'up' | 'down' | 'neutral';
};

export type LanguageMetric = {
  code: string;
  name: string;
  sharePercent: number;
};

export type TrafficDataPoint = {
  date: string;
  views: number;
};

export type TrafficData = {
  points: TrafficDataPoint[];
  total: number;
};

export type TopPage = {
  path: string;
  name: string;
  views: number;
  percentage: number;
};

export type TopPagesData = {
  pages: TopPage[];
};

export type ContentEvent = {
  event: string;
  eventLabel?: string;
  page: string;
  count: number;
  changePercent?: number;
  lastSeenAt: string;
};

export type TopContentEventsData = {
  events: ContentEvent[];
};

export type LanguageUsage = {
  code: string;
  name: string;
  sessions?: number;
  sharePercent: number;
};

export type LanguageUsageData = {
  languages: LanguageUsage[];
};

export type AnalyticsHealth = {
  trackingStatus: 'active' | 'delayed' | 'inactive' | 'unavailable';
  lastEventAt?: string;
};

export type AnalyticsHealthData = AnalyticsHealth;

export type AnalyticsDashboardResponse = {
  project: AnalyticsProject;
  dateRange: AnalyticsDateRange;
  overview: AnalyticsOverview;
  traffic: TrafficData;
  topPages: TopPagesData;
  topEvents: TopContentEventsData;
  languageUsage: LanguageUsageData;
  health: AnalyticsHealthData;
};

export type AnalyticsExportRequest = {
  project: AnalyticsProject;
  dateRange: AnalyticsDateRange;
  format: 'csv' | 'json';
};

export type AnalyticsExportResponse = {
  url?: string;
  data?: string;
  filename: string;
};

export type AnalyticsDashboardParams = {
  project: AnalyticsProject;
  dateRange: AnalyticsDateRange;
};
