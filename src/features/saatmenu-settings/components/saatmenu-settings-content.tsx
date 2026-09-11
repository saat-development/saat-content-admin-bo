'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import axios from 'axios';
import {
  Check,
  CheckCircle2,
  CircleSlash,
  Loader2,
  RefreshCw,
  ShieldAlert,
  TriangleAlert,
  XCircle,
  Zap,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PROJECTS, type ProjectSlug } from '@/lib/projects';
import { cn } from '@/lib/utils';

import {
  useSaatMenuSettings,
  useTestSaatMenuConnection,
  useUpdateSaatMenuSettings,
} from '../hooks/use-saatmenu-settings';
import type {
  SaatMenuConnectionStatus,
  SaatMenuSettings,
  UpdateSaatMenuSettingsInput,
} from '../types';

type FormValues = {
  merchantId: string;
  apiBaseUrl: string;
};

const STATUS_META: Record<
  SaatMenuConnectionStatus,
  { label: string; icon: typeof CheckCircle2; iconWrap: string; pill: string; dot: string }
> = {
  CONNECTED: {
    label: 'Connected',
    icon: CheckCircle2,
    iconWrap: 'bg-[#EAF8F1] text-[#16865C]',
    pill: 'bg-[#EAF8F1] text-[#16865C]',
    dot: 'bg-[#23A36D]',
  },
  DEGRADED: {
    label: 'Degraded',
    icon: TriangleAlert,
    iconWrap: 'bg-[#FFF6E5] text-[#9A6700]',
    pill: 'bg-[#FFF6E5] text-[#9A6700]',
    dot: 'bg-[#E6A700]',
  },
  DISCONNECTED: {
    label: 'Disconnected',
    icon: XCircle,
    iconWrap: 'bg-[#FFF0EE] text-[#C9372C]',
    pill: 'bg-[#FFF0EE] text-[#C9372C]',
    dot: 'bg-[#C9372C]',
  },
  NOT_CONFIGURED: {
    label: 'Not Configured',
    icon: CircleSlash,
    iconWrap: 'bg-gray-100 text-gray-500',
    pill: 'bg-gray-100 text-gray-500',
    dot: 'bg-gray-400',
  },
};

const formSchema = z.object({
  merchantId: z
    .string()
    .trim()
    .min(1, 'Merchant ID is required')
    .max(255, 'Must be 255 characters or fewer'),
  apiBaseUrl: z
    .string()
    .trim()
    .min(1, 'Base URL is required')
    .max(1000, 'Must be 1000 characters or fewer')
    .refine((value) => /^https:\/\/.+/i.test(value), 'Must be a full URL starting with https://'),
});

function toFormValues(settings: SaatMenuSettings | null): FormValues {
  return {
    merchantId: settings?.merchantId ?? '',
    apiBaseUrl: settings?.apiBaseUrl ?? '',
  };
}

function formatSavedAt(isoDate: string): string {
  const date = new Date(isoDate);
  return `${date.toLocaleDateString()} at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

function timeAgo(isoDate?: string | null): string {
  if (!isoDate) return 'Never';

  const seconds = Math.floor((Date.now() - new Date(isoDate).getTime()) / 1000);
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function extractErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<{ message?: string | string[] }>(error)) {
    const message = error.response?.data?.message;
    if (typeof message === 'string') return message;
    if (Array.isArray(message) && message.length > 0) return String(message[0]);
  }
  return error instanceof Error ? error.message : fallback;
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-[10px] font-medium text-red-600">{message}</p>;
}

function ContentError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex min-h-[400px] items-center justify-center">
      <div className="flex max-w-md flex-col items-center gap-3 text-center">
        <div className="flex size-11 items-center justify-center rounded-full bg-red-50 text-red-600">
          <TriangleAlert className="size-5" />
        </div>
        <h2 className="text-saat-ink text-lg font-semibold">
          Couldn&apos;t load SaatMenu settings
        </h2>
        <p className="text-saat-muted text-sm">Check that the API is running and try again.</p>
        <Button variant="outline" onClick={onRetry}>
          <RefreshCw className="size-4" />
          Retry
        </Button>
      </div>
    </div>
  );
}

export function SaatMenuSettingsContent({ slug }: { slug: ProjectSlug }) {
  const project = PROJECTS[slug];
  const { data: settings, isLoading, isError, refetch } = useSaatMenuSettings(project.code);
  const updateSettings = useUpdateSaatMenuSettings(project.code);
  const testConnection = useTestSaatMenuConnection(project.code);

  const [isReplacingApiKey, setIsReplacingApiKey] = useState(false);
  const [apiKeyDraft, setApiKeyDraft] = useState('');
  const [apiKeyError, setApiKeyError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting, isDirty: isFormDirty, dirtyFields },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: toFormValues(null),
  });

  const isCreating = !settings;
  const apiKeyEditing = isCreating || isReplacingApiKey;
  const apiKeyDirty = apiKeyEditing && apiKeyDraft.trim().length > 0;
  const isDirty = isFormDirty || apiKeyDirty;

  const isDirtyRef = useRef(isDirty);
  useEffect(() => {
    isDirtyRef.current = isDirty;
  });

  useEffect(() => {
    if (settings === undefined) return;
    if (isDirtyRef.current) return;

    reset(toFormValues(settings));
    setIsReplacingApiKey(false);
    setApiKeyDraft('');
    setApiKeyError(null);
  }, [settings, reset]);

  // React Hook Form's watch function is intentionally used for this render snapshot.
  // eslint-disable-next-line react-hooks/incompatible-library
  const values = watch();

  function discardChanges() {
    reset(toFormValues(settings ?? null));
    setIsReplacingApiKey(false);
    setApiKeyDraft('');
    setApiKeyError(null);
  }

  function startReplaceApiKey() {
    setIsReplacingApiKey(true);
    setApiKeyDraft('');
    setApiKeyError(null);
  }

  function cancelReplaceApiKey() {
    setIsReplacingApiKey(false);
    setApiKeyDraft('');
    setApiKeyError(null);
  }

  async function onSubmit(formValues: FormValues) {
    const trimmedApiKey = apiKeyDraft.trim();

    if (apiKeyEditing && trimmedApiKey.length === 0) {
      setApiKeyError(
        isCreating
          ? 'An API key is required to set up this merchant.'
          : 'Enter a new API key or cancel the replacement.',
      );
      return;
    }

    const payload: UpdateSaatMenuSettingsInput = {};

    if (isCreating || dirtyFields.merchantId) {
      payload.merchantId = formValues.merchantId.trim();
    }
    if (isCreating || dirtyFields.apiBaseUrl) {
      payload.apiBaseUrl = formValues.apiBaseUrl.trim();
    }
    if (apiKeyEditing) {
      payload.apiKey = trimmedApiKey;
    }

    try {
      const saved = await updateSettings.mutateAsync(payload);
      reset(toFormValues(saved));
      setIsReplacingApiKey(false);
      setApiKeyDraft('');
      setApiKeyError(null);
      toast.success('SaatMenu settings saved');
    } catch (error) {
      toast.error(
        extractErrorMessage(error, 'Failed to save SaatMenu settings. Please try again.'),
      );
    }
  }

  function handleTestConnection() {
    testConnection.mutate(undefined, {
      onSuccess: (result) => {
        if (result.status === 'CONNECTED') {
          toast.success('SaatMenu connection succeeded');
        } else {
          toast.error(result.message ?? 'SaatMenu connection failed');
        }
      },
      onError: (error) => {
        toast.error(extractErrorMessage(error, 'Connection test failed. Please try again.'));
      },
    });
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="mb-1 h-8 w-56 animate-pulse rounded-md bg-slate-200/80" />
        <div className="grid grid-cols-1 gap-[18px] lg:grid-cols-[minmax(0,1fr)_330px]">
          <div className="h-[380px] animate-pulse rounded-[11px] bg-slate-200/60" />
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-[150px] animate-pulse rounded-[11px] bg-slate-200/60" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (isError) {
    return <ContentError onRetry={() => void refetch()} />;
  }

  const status = settings?.latestConnectionStatus ?? 'NOT_CONFIGURED';
  const statusMeta = STATUS_META[status];
  const StatusIcon = statusMeta.icon;
  const testResult = testConnection.data;
  const merchantIdConfigured = values.merchantId.trim().length > 0;
  const baseUrlConfigured = values.apiBaseUrl.trim().length > 0;
  const apiKeyConfigured = Boolean(settings?.hasApiKey) || apiKeyDirty;

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <header className="mb-5 flex flex-col items-start justify-between gap-4 sm:flex-row">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-saat-ink text-[25px] font-semibold">SaatMenu Settings</h1>
            <span className="border-saat-border inline-flex items-center gap-1.5 rounded-full border bg-white px-2 py-1 text-xs">
              <span className="size-[7px] rounded-full" style={{ background: project.accent }} />
              {project.label}
            </span>
          </div>
          <p className="text-saat-muted mt-1.5 text-xs">
            Manage protected merchant configuration used by the shared SaatMenu integration.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            className="h-10"
            onClick={discardChanges}
            disabled={!isDirty || isSubmitting}
          >
            Discard Changes
          </Button>
          <Button type="submit" className="h-10 gap-2" disabled={!isDirty || isSubmitting}>
            {isSubmitting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Check className="size-4" />
            )}
            Save Settings
          </Button>
        </div>
      </header>

      <div className="mb-4 flex items-start gap-2.5 rounded-[9px] border border-[#F0D9A8] bg-[#FFF9EA] px-3.5 py-3 text-[10px] leading-relaxed text-[#6F5B24]">
        <ShieldAlert className="mt-0.5 size-4 shrink-0 text-[#8A6100]" />
        <div>
          <strong className="mb-0.5 block text-[#654B08]">Protected configuration</strong>
          SaatMenu credentials are sensitive. The full API key is never sent to this browser &mdash;
          the admin UI only ever shows a masked placeholder and never exposes it to public clients
          or public API responses.
        </div>
      </div>

      <div className="grid grid-cols-1 gap-[18px] lg:grid-cols-[minmax(0,1fr)_330px] lg:items-start">
        <section>
          <article className="border-saat-border rounded-[11px] border bg-white">
            <div className="border-b border-[#EDF0F4] px-[18px] py-4">
              <h3 className="text-saat-ink text-sm font-semibold">Merchant Configuration</h3>
              <p className="text-saat-muted mt-1 text-[10px]">
                Separate SaatMenu merchant settings are stored for each project workspace.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-[15px] p-[18px]">
              <div>
                <Label
                  htmlFor="saatmenu-merchant-id"
                  className="mb-1.5 text-[11px] font-bold text-[#44546F]"
                >
                  Merchant ID <span className="text-red-600">*</span>
                </Label>
                <Input
                  id="saatmenu-merchant-id"
                  {...register('merchantId')}
                  className="h-10 border-[#CAD2DE] text-[11px]"
                />
                <FieldError message={errors.merchantId?.message} />
                <span className="mt-1.5 block text-[9px] leading-relaxed text-[#8A96A8]">
                  Merchant identifier used for the {project.label} SaatMenu integration.
                </span>
              </div>

              <div>
                <Label
                  htmlFor="saatmenu-api-key"
                  className="mb-1.5 text-[11px] font-bold text-[#44546F]"
                >
                  API Key {apiKeyEditing && <span className="text-red-600">*</span>}
                </Label>

                {apiKeyEditing ? (
                  <>
                    <Input
                      id="saatmenu-api-key"
                      autoFocus={isReplacingApiKey}
                      type="text"
                      value={apiKeyDraft}
                      onChange={(event) => {
                        setApiKeyDraft(event.target.value);
                        if (apiKeyError) setApiKeyError(null);
                      }}
                      placeholder={
                        isCreating ? 'Enter the SaatMenu API key' : 'Paste the new SaatMenu API key'
                      }
                      className="h-10 border-[#CAD2DE] font-mono text-[11px] tracking-wide"
                    />
                    <FieldError message={apiKeyError ?? undefined} />
                    <div className="mt-1.5 flex items-center justify-between gap-3">
                      <span className="text-[9px] leading-relaxed text-[#8A96A8]">
                        {isCreating
                          ? 'Required to activate the SaatMenu integration for this workspace.'
                          : 'This key will replace the stored credential when saved.'}
                      </span>
                      {isReplacingApiKey && (
                        <button
                          type="button"
                          onClick={cancelReplaceApiKey}
                          className="shrink-0 text-[9px] font-bold text-[#526176] underline underline-offset-2"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="relative">
                      <Input
                        id="saatmenu-api-key"
                        readOnly
                        value={settings?.apiKeyMasked ?? '********'}
                        className="h-10 border-[#CAD2DE] pr-[82px] font-mono text-[11px] tracking-wide text-[#8A96A8]"
                      />
                      <button
                        type="button"
                        onClick={startReplaceApiKey}
                        className="absolute top-1.5 right-1.5 h-7 rounded-md border border-[#D8DEE7] bg-white px-2.5 text-[9px] font-bold text-[#526176]"
                      >
                        Replace
                      </button>
                    </div>
                    <span className="mt-1.5 block text-[9px] leading-relaxed text-[#8A96A8]">
                      Existing key stays masked. Use Replace only when rotating the credential.
                    </span>
                  </>
                )}
              </div>

              <div>
                <Label
                  htmlFor="saatmenu-api-base-url"
                  className="mb-1.5 text-[11px] font-bold text-[#44546F]"
                >
                  Base URL <span className="text-red-600">*</span>
                </Label>
                <Input
                  id="saatmenu-api-base-url"
                  {...register('apiBaseUrl')}
                  placeholder="https://api.saatmenu.example"
                  className="h-10 border-[#CAD2DE] text-[11px]"
                />
                <FieldError message={errors.apiBaseUrl?.message} />
                <span className="mt-1.5 block text-[9px] leading-relaxed text-[#8A96A8]">
                  Base address used by the backend SaatMenu API client.
                </span>
              </div>
            </div>

            <div className="mx-[18px] mb-[18px] rounded-lg border border-[#DCE7F7] bg-[#F4F8FE] p-3 text-[9px] leading-relaxed text-[#526176]">
              <strong className="mb-1 block text-[10px] text-[#344054]">Security boundary</strong>
              These settings are backend-managed. The public {project.label} website never receives
              the secret API key directly; it communicates through the shared backend integration
              layer.
            </div>
          </article>

          <div className="border-saat-border mt-4 flex flex-col items-start justify-between gap-3 rounded-[10px] border bg-white p-3.5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2 text-[10px] text-[#667085]">
              <span className="size-[7px] rounded-full bg-[#23A36D]" />
              {settings
                ? `Settings last saved on ${formatSavedAt(settings.updatedAt)}`
                : 'These settings have not been saved yet.'}
            </div>
            <div className="flex items-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={discardChanges}
                disabled={!isDirty || isSubmitting}
              >
                Discard Changes
              </Button>
              <Button type="submit" disabled={!isDirty || isSubmitting}>
                Save Settings
              </Button>
            </div>
          </div>
        </section>

        <aside className="space-y-4">
          <article className="border-saat-border rounded-[11px] border bg-white p-[18px]">
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  'grid size-11 shrink-0 place-items-center rounded-[11px]',
                  statusMeta.iconWrap,
                )}
              >
                <StatusIcon className="size-[21px]" />
              </div>
              <div>
                <strong className="block text-[13px] text-[#344054]">
                  SaatMenu {statusMeta.label}
                </strong>
                <span className="text-saat-muted mt-1 block text-[9px]">
                  {settings?.lastCheckedAt
                    ? `Last tested ${timeAgo(settings.lastCheckedAt)}.`
                    : 'Not tested yet.'}
                </span>
              </div>
            </div>
            <span
              className={cn(
                'mt-[11px] inline-flex items-center gap-1.5 rounded-full px-2 py-[5px] text-[9px] font-extrabold',
                statusMeta.pill,
              )}
            >
              <span className={cn('size-[7px] rounded-full', statusMeta.dot)} />
              {status.replace(/_/g, ' ')}
            </span>
          </article>

          <article className="border-saat-border rounded-[11px] border bg-white">
            <div className="border-b border-[#EDF0F4] px-[18px] py-4">
              <h3 className="text-saat-ink text-sm font-semibold">Configuration Summary</h3>
            </div>
            <div className="p-[18px]">
              {[
                { label: 'Workspace', value: project.label },
                {
                  label: 'Merchant ID',
                  value: merchantIdConfigured ? 'Configured' : 'Not configured',
                },
                { label: 'API Key', value: apiKeyConfigured ? 'Configured' : 'Not configured' },
                { label: 'Base URL', value: baseUrlConfigured ? 'Configured' : 'Not configured' },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between gap-3 border-b border-[#EDF0F4] py-2.5 text-[10px] last:border-0"
                >
                  <span className="text-saat-muted">{row.label}</span>
                  <strong className="max-w-[60%] truncate text-right text-[#344054]">
                    {row.value}
                  </strong>
                </div>
              ))}
            </div>
          </article>

          <article className="border-saat-border rounded-[11px] border bg-white">
            <div className="border-b border-[#EDF0F4] px-[18px] py-4">
              <h3 className="text-saat-ink text-sm font-semibold">Test Connection</h3>
              <p className="text-saat-muted mt-1 text-[10px]">
                Verify the saved merchant configuration before relying on it.
              </p>
            </div>
            <div className="p-[18px]">
              <div className="mb-3 rounded-lg border border-[#DCE7F7] bg-[#F4F8FE] p-3 text-[9px] leading-relaxed text-[#526176]">
                <strong className="mb-1 block text-[10px] text-[#344054]">Last test</strong>
                {testResult
                  ? `${testResult.status === 'CONNECTED' ? 'Successful' : 'Failed'} · ${
                      testResult.responseTimeMs != null ? `${testResult.responseTimeMs} ms` : '—'
                    } · Just now`
                  : settings?.lastCheckedAt
                    ? `${statusMeta.label} · ${timeAgo(settings.lastCheckedAt)}`
                    : 'No test has been run yet.'}
              </div>

              <Button
                type="button"
                className="h-10 w-full gap-2"
                onClick={handleTestConnection}
                disabled={testConnection.isPending || isDirty}
              >
                <Zap className={cn('size-4', testConnection.isPending && 'animate-pulse')} />
                {testConnection.isPending ? 'Testing…' : 'Test Connection'}
              </Button>
              {isDirty && (
                <p className="mt-1.5 text-[9px] text-[#8A96A8]">
                  Save or discard your changes before testing.
                </p>
              )}

              <Link
                href={`/admin/${slug}/integration-status`}
                className={cn(buttonVariants({ variant: 'outline' }), 'mt-2 h-10 w-full')}
              >
                View Integration Status
              </Link>
            </div>
          </article>
        </aside>
      </div>
    </form>
  );
}
