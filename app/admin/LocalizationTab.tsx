'use client';
import { useState } from 'react';

const LANGUAGES = [
  { code: 'en', label: 'English', native: 'English', flag: '🇬🇧', default: true },
  { code: 'sw', label: 'Kiswahili', native: 'Kiswahili', flag: '🇰🇪', default: false },
  { code: 'fr', label: 'French', native: 'Français', flag: '🇫🇷', default: false },
  { code: 'ar', label: 'Arabic', native: 'العربية', flag: '🇸🇦', default: false },
];

const TIMEZONES = [
  { value: 'Africa/Nairobi', label: 'East Africa Time (EAT)', offset: 'UTC+3' },
  { value: 'UTC', label: 'Universal Coordinated Time (UTC)', offset: 'UTC+0' },
  { value: 'Africa/Lagos', label: 'West Africa Time (WAT)', offset: 'UTC+1' },
  { value: 'Africa/Johannesburg', label: 'South Africa Standard Time (SAST)', offset: 'UTC+2' },
  { value: 'Europe/London', label: 'Greenwich Mean Time (GMT)', offset: 'UTC+0/+1' },
];

const CURRENCIES = [
  { code: 'KES', symbol: 'KSh', label: 'Kenyan Shilling' },
  { code: 'USD', symbol: '$', label: 'US Dollar' },
  { code: 'EUR', symbol: '€', label: 'Euro' },
  { code: 'GBP', symbol: '£', label: 'British Pound' },
  { code: 'UGX', symbol: 'USh', label: 'Ugandan Shilling' },
  { code: 'TZS', symbol: 'TSh', label: 'Tanzanian Shilling' },
];

export default function LocalizationTab() {
  const [activeLanguage, setActiveLanguage] = useState('en');
  const [timezone, setTimezone] = useState('Africa/Nairobi');
  const [currency, setCurrency] = useState('KES');
  const [dateFormat, setDateFormat] = useState('DD/MM/YYYY');
  const [timeFormat, setTimeFormat] = useState('24h');
  const [numberFormat, setNumberFormat] = useState('1,234.56');
  const [toast, setToast] = useState('');

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const selectedCurrency = CURRENCIES.find(c => c.code === currency);

  return (
    <div className="space-y-5">
      {toast && (
        <div className="fixed top-20 right-6 z-[100] bg-green-600 text-white px-5 py-3 rounded-xl shadow-lg flex items-center gap-2">
          <div className="w-5 h-5 flex items-center justify-center"><i className="ri-checkbox-circle-line text-lg"></i></div>
          <span className="text-sm font-medium">{toast}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
        <h3 className="font-bold text-gray-800 mb-1">Language Settings</h3>
        <p className="text-xs text-gray-500 mb-4">Configure the system display language and localization options</p>

        <div className="grid grid-cols-4 gap-3 mb-5">
          {LANGUAGES.map(lang => (
            <button key={lang.code} onClick={() => setActiveLanguage(lang.code)}
              className={`p-4 rounded-xl border-2 cursor-pointer transition-all text-left ${activeLanguage === lang.code ? 'border-pink-400 bg-pink-50' : 'border-gray-100 hover:border-gray-200 bg-gray-50'}`}>
              <div className="text-2xl mb-2">{lang.flag}</div>
              <p className="text-sm font-bold text-gray-800">{lang.label}</p>
              <p className="text-xs text-gray-500">{lang.native}</p>
              {lang.default && <span className="text-xs text-pink-600 font-medium">System Default</span>}
            </button>
          ))}
        </div>

        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800 flex items-start gap-2">
          <div className="w-5 h-5 flex items-center justify-center flex-shrink-0 mt-0.5"><i className="ri-information-line text-amber-600 text-base"></i></div>
          Kiswahili and other language translations are available for download. Contact your system administrator to install additional language packs.
        </div>
      </div>

      <div className="grid grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <h3 className="font-bold text-gray-800 mb-4">Date & Time Format</h3>
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold text-gray-600 mb-2">Date Format</p>
              <div className="flex flex-col gap-2">
                {['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD', 'DD-MMM-YYYY'].map(fmt => (
                  <label key={fmt} className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="dateFormat" value={fmt} checked={dateFormat === fmt}
                      onChange={() => setDateFormat(fmt)} className="cursor-pointer" />
                    <span className="text-sm text-gray-700">{fmt}</span>
                    <span className="text-xs text-gray-400 ml-auto">{fmt === 'DD/MM/YYYY' ? '14/04/2026' : fmt === 'MM/DD/YYYY' ? '04/14/2026' : fmt === 'YYYY-MM-DD' ? '2026-04-14' : '14-Apr-2026'}</span>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-600 mb-2">Time Format</p>
              <div className="flex gap-3">
                {[{ val: '24h', label: '24-hour (14:30)', }, { val: '12h', label: '12-hour (2:30 PM)' }].map(t => (
                  <label key={t.val} className="flex items-center gap-2 cursor-pointer flex-1 p-3 border rounded-xl" style={{ borderColor: timeFormat === t.val ? '#b828a0' : '#e5e7eb' }}>
                    <input type="radio" name="timeFormat" value={t.val} checked={timeFormat === t.val}
                      onChange={() => setTimeFormat(t.val)} className="cursor-pointer" />
                    <span className="text-sm text-gray-700">{t.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <h3 className="font-bold text-gray-800 mb-4">Currency & Numbers</h3>
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold text-gray-600 mb-2">Currency</p>
              <div className="grid grid-cols-2 gap-2">
                {CURRENCIES.map(c => (
                  <button key={c.code} onClick={() => setCurrency(c.code)}
                    className={`p-2.5 rounded-xl border-2 text-left cursor-pointer transition-all ${currency === c.code ? 'border-pink-400 bg-pink-50' : 'border-gray-100 hover:border-gray-200'}`}>
                    <span className="text-base font-bold text-gray-700">{c.symbol}</span>
                    <p className="text-xs text-gray-500">{c.label}</p>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-600 mb-2">Number Format</p>
              <div className="flex flex-col gap-2">
                {['1,234.56', '1.234,56', '1 234.56'].map(fmt => (
                  <label key={fmt} className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="numFormat" value={fmt} checked={numberFormat === fmt}
                      onChange={() => setNumberFormat(fmt)} className="cursor-pointer" />
                    <span className="text-sm text-gray-700 font-mono">{selectedCurrency?.symbol}{fmt}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
        <h3 className="font-bold text-gray-800 mb-4">Timezone</h3>
        <div className="grid grid-cols-1 gap-2">
          {TIMEZONES.map(tz => (
            <label key={tz.value} className={`flex items-center gap-3 p-3.5 rounded-xl border-2 cursor-pointer transition-all ${timezone === tz.value ? 'border-pink-400 bg-pink-50' : 'border-gray-100 hover:border-gray-200'}`}>
              <input type="radio" name="timezone" value={tz.value} checked={timezone === tz.value}
                onChange={() => setTimezone(tz.value)} className="cursor-pointer" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-gray-700">{tz.label}</p>
              </div>
              <span className="text-sm font-mono font-bold text-gray-500">{tz.offset}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <button onClick={() => showToast('Localization settings saved successfully!')} className="px-8 py-3 rounded-xl text-white text-sm font-semibold cursor-pointer whitespace-nowrap" style={{ background: '#b828a0' }}>
          Save Localization Settings
        </button>
      </div>
    </div>
  );
}
