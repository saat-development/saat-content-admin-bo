export type SaatMenuConnectionStatus = 'NOT_CONFIGURED' | 'CONNECTED' | 'DEGRADED' | 'DISCONNECTED';

export type SaatMenuSettings = {
  id: string;
  project: 'WATER' | 'WASH';
  merchantId: string;
  apiKeyMasked: string;
  hasApiKey: boolean;
  apiBaseUrl: string;
  webhookUrl: string | null;
  checkoutReturnUrl: string | null;
  isEnabled: boolean;
  latestConnectionStatus: SaatMenuConnectionStatus;
  lastCheckedAt: string | null;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
};

// webhookUrl/checkoutReturnUrl are intentionally omitted here: the settings
// page has no UI for them (not currently consumed by the integration layer),
// so this feature never sends them and never changes their stored value.
export type UpdateSaatMenuSettingsInput = Partial<{
  merchantId: string;
  apiKey: string;
  apiBaseUrl: string;
}>;

export type SaatMenuConnectionTestResult = {
  status: SaatMenuConnectionStatus;
  provider: string;
  lastChecked: string;
  responseTimeMs?: number;
  message?: string;
};
