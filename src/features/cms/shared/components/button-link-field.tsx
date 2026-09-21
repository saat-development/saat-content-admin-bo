'use client';

import { useState } from 'react';

import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { ProjectSlug } from '@/lib/projects';

import { CUSTOM_LINK_VALUE, PUBLIC_LINK_OPTIONS } from '../../lib/public-link-options';

export function ButtonLinkField({
  id,
  slug,
  value,
  onChange,
  error,
}: {
  id: string;
  slug: ProjectSlug;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const options = PUBLIC_LINK_OPTIONS[slug];
  const matchedOption = options.find((option) => option.value === value);
  const selectItems: Record<string, string> = {
    ...Object.fromEntries(options.map((option) => [option.value, option.label])),
    [CUSTOM_LINK_VALUE]: 'Custom link…',
  };

  const [forceCustom, setForceCustom] = useState(false);

  const isCustom = forceCustom || (value !== '' && !matchedOption);
  const selectValue = isCustom ? CUSTOM_LINK_VALUE : (matchedOption?.value ?? '');

  return (
    <div>
      <Select
        value={selectValue}
        items={selectItems}
        onValueChange={(next) => {
          if (next === null) return;

          if (next === CUSTOM_LINK_VALUE) {
            setForceCustom(true);
            return;
          }

          setForceCustom(false);
          onChange(next);
        }}
      >
        <SelectTrigger
          id={id}
          className="text-saat-ink h-10 w-full rounded-lg border-[#CAD2DE] bg-white text-[11px]"
        >
          <SelectValue placeholder="Choose a page" />
        </SelectTrigger>
        <SelectContent align="start" alignItemWithTrigger={false}>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
          <SelectItem value={CUSTOM_LINK_VALUE}>Custom link…</SelectItem>
        </SelectContent>
      </Select>

      {isCustom && (
        <Input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="/page-or-section or https://..."
          aria-label="Custom button link"
          className="text-saat-ink mt-1.5 h-10 rounded-lg border-[#CAD2DE] bg-white text-[11px]"
        />
      )}

      {!isCustom && matchedOption && (
        <span className="mt-1 block text-[9px] leading-snug text-[#8A96A8]">
          Links to {matchedOption.value}
        </span>
      )}

      {error && <p className="mt-1 text-[10px] font-medium text-red-600">{error}</p>}
    </div>
  );
}
