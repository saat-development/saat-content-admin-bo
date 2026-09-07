export type ConnectionStatus = 'NOT_CONFIGURED' | 'CONNECTED' | 'DEGRADED' | 'DISCONNECTED';

export type IntegrationResult = 'SUCCESS' | 'FAILURE';

export type IntegrationHealth = {
  status: ConnectionStatus;
  provider: string;
  lastChecked: string;
  responseTimeMs?: number;
  message?: string;
};

export type IntegrationLog = {
  id: string;
  project: 'WATER' | 'WASH';
  operation: string;
  result: IntegrationResult;
  connectionStatus: ConnectionStatus | null;
  httpStatus: number | null;
  externalCode: string | null;
  message: string | null;
  responseTimeMs: number | null;
  createdAt: string;
};

export type IntegrationLogsResponse = {
  data: IntegrationLog[];
  total: number;
  page: number;
  limit: number;
};

export type SaatMenuConnectionConfig = {
  id: string;
  project: 'WATER' | 'WASH';
  merchantId: string;
  apiKeyMasked: string;
  hasApiKey: boolean;
  apiBaseUrl: string;
  webhookUrl: string | null;
  checkoutReturnUrl: string | null;
  isEnabled: boolean;
  latestConnectionStatus: ConnectionStatus;
  lastCheckedAt: string | null;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
};
