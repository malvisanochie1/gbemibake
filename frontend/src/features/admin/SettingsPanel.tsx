'use client';

import { CalendarX2, LoaderCircle, LogOut, X } from 'lucide-react';
import { useEffect, useState } from 'react';

import { ApiError } from '@/lib/api/http';
import { fetchSettings, saveSettings, type ShopSettings } from '@/lib/api/admin.api';
import { formatDay } from '@/lib/utils/dates';
import { cn } from '@/lib/utils/format';

interface SettingsPanelProps {
  whatsappAlerts: string;
  onSaved: () => void;
  onSignOut: () => void;
}

export function SettingsPanel({ whatsappAlerts, onSaved, onSignOut }: SettingsPanelProps) {
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [newClosedDate, setNewClosedDate] = useState('');
  const [message, setMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchSettings()
      .then(setSettings)
      .catch(() => setMessage('Could not load your settings.'));
  }, []);

  if (!settings) {
    return <LoaderCircle className="mx-auto mt-16 size-7 animate-spin text-berry-500" />;
  }

  const persist = async (update: Partial<ShopSettings>) => {
    setIsSaving(true);
    setMessage('');
    try {
      setSettings(await saveSettings(update));
      setMessage('Saved.');
      onSaved();
    } catch (saveError) {
      setMessage(saveError instanceof ApiError ? saveError.message : 'Could not save.');
    } finally {
      setIsSaving(false);
    }
  };

  const numberField = (
    key: 'dailyOrderLimit' | 'minLeadDays' | 'maxAdvanceDays',
    label: string,
    hint: string,
  ) => (
    <label className="block rounded-2xl bg-white p-5">
      <span className="font-semibold text-berry-950">{label}</span>
      <span className="mt-0.5 block text-sm text-berry-900/55">{hint}</span>
      <input
        type="number"
        inputMode="numeric"
        min={key === 'minLeadDays' ? 0 : 1}
        value={settings[key]}
        onChange={(event) => setSettings({ ...settings, [key]: Number(event.target.value) })}
        onBlur={() => void persist({ [key]: settings[key] })}
        className="mt-3 w-28 rounded-xl border border-berry-500/15 bg-cream-50 px-4 py-2.5 font-display text-xl font-bold text-berry-950 outline-none focus:border-berry-500"
      />
    </label>
  );

  return (
    <div className="max-w-2xl space-y-4">
      <div className="flex items-center justify-between gap-4 rounded-2xl bg-white p-5">
        <div>
          <p className="font-semibold text-berry-950">Taking orders</p>
          <p className="text-sm text-berry-900/55">
            Switch off to pause all new orders on the website.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={settings.isAcceptingOrders}
          onClick={() => void persist({ isAcceptingOrders: !settings.isAcceptingOrders })}
          className={cn(
            'relative h-8 w-14 shrink-0 rounded-full transition-colors duration-300',
            settings.isAcceptingOrders ? 'bg-berry-500' : 'bg-berry-900/20',
          )}
        >
          <span
            className={cn(
              'absolute top-1 left-1 size-6 rounded-full bg-white shadow transition-transform duration-300',
              settings.isAcceptingOrders && 'translate-x-6',
            )}
          />
          <span className="sr-only">Taking orders</span>
        </button>
      </div>

      {numberField(
        'dailyOrderLimit',
        'Orders per day',
        'When a day reaches this many orders it shows as fully booked.',
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {numberField(
          'minLeadDays',
          'Earliest day',
          'Days from today a customer can order for (1 = tomorrow).',
        )}
        {numberField('maxAdvanceDays', 'Latest day', 'How many days ahead customers can book.')}
      </div>

      <div className="rounded-2xl bg-white p-5">
        <p className="font-semibold text-berry-950">Days off</p>
        <p className="text-sm text-berry-900/55">Customers can&apos;t pick these days.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <input
            type="date"
            value={newClosedDate}
            onChange={(event) => setNewClosedDate(event.target.value)}
            className="rounded-xl border border-berry-500/15 bg-cream-50 px-4 py-2.5 text-berry-950"
          />
          <button
            type="button"
            disabled={!newClosedDate}
            onClick={() => {
              void persist({ closedDates: [...settings.closedDates, newClosedDate] });
              setNewClosedDate('');
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-berry-500 px-4 py-2.5 font-bold text-cream-50 disabled:opacity-50"
          >
            <CalendarX2 className="size-4" /> Add day off
          </button>
        </div>
        {settings.closedDates.length > 0 ? (
          <ul className="mt-4 flex flex-wrap gap-2">
            {settings.closedDates.map((date) => (
              <li
                key={date}
                className="inline-flex items-center gap-2 rounded-full bg-berry-50 py-1.5 pr-1.5 pl-4 text-sm font-semibold text-berry-900"
              >
                {formatDay(date, { weekday: 'short', month: 'short' })}
                <button
                  type="button"
                  aria-label={`Remove ${date}`}
                  onClick={() =>
                    void persist({
                      closedDates: settings.closedDates.filter((closed) => closed !== date),
                    })
                  }
                  className="grid size-7 place-items-center rounded-full bg-white"
                >
                  <X className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className="rounded-2xl bg-white p-5 text-sm">
        <p className="font-semibold text-berry-950">WhatsApp alerts</p>
        <p className="mt-0.5 text-berry-900/60">
          {whatsappAlerts === 'off'
            ? 'Not switched on yet. New orders appear here; once the WhatsApp key is added, each order also arrives on your WhatsApp.'
            : `On (${whatsappAlerts === 'cloud' ? 'WhatsApp Business' : 'CallMeBot'}). Every new order is sent to your WhatsApp.`}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-4 pt-2">
        {isSaving ? <LoaderCircle className="size-5 animate-spin text-berry-500" /> : null}
        {message ? (
          <p className="text-sm font-semibold text-berry-700" aria-live="polite">
            {message}
          </p>
        ) : null}
        <button
          type="button"
          onClick={onSignOut}
          className="ml-auto inline-flex items-center gap-2 rounded-full border border-berry-500/20 px-5 py-2.5 text-sm font-bold text-berry-900"
        >
          <LogOut className="size-4" /> Sign out
        </button>
      </div>
    </div>
  );
}
