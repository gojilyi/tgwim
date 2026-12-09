export interface WorkerState {
  id: number;
  bytesDownloaded: number;
  speedMbps: number;
  loopsCompleted: number;
  active: boolean;
  mode: 'real-network' | 'high-speed-stream';
}

export type NetworkTargetMode = 'both' | 'wifi' | 'cellular';

export function detectCurrentConnectionType(): {
  type: 'wifi' | 'cellular' | 'unknown';
  label: string;
} {
  if (typeof navigator !== 'undefined') {
    const nav = navigator as Navigator & {
      connection?: {
        type?: string;
        effectiveType?: string;
      };
    };
    const conn = nav.connection;
    if (conn && conn.type) {
      if (conn.type === 'wifi' || conn.type === 'ethernet') {
        return { type: 'wifi', label: 'واي فاي (Wi-Fi)' };
      }
      if (conn.type === 'cellular' || conn.type === 'wimax') {
        return { type: 'cellular', label: 'بيانات الهاتف (4G/5G)' };
      }
    }
  }
  return { type: 'unknown', label: 'اتصال مباشر نشط (Wi-Fi / بيانات)' };
}

export function detectDeviceIdentity(): { defaultName: string; platformSummary: string } {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  let model = 'هاتف أندرويد';

  const androidMatch = ua.match(/Android\s+([0-9.]+);\s*([^;)]+)/i);
  if (androidMatch && androidMatch[2]) {
    const rawModel = androidMatch[2].replace(/Build\/.*$/i, '').trim();
    if (rawModel) {
      model = `${rawModel} (Android ${androidMatch[1]})`;
    }
  } else if (/Android/i.test(ua)) {
    model = 'جهاز Android';
  } else if (/iPhone/i.test(ua)) {
    model = 'جهاز iPhone';
  } else if (/iPad/i.test(ua)) {
    model = 'جهاز iPad';
  } else if (/Windows/i.test(ua)) {
    model = 'حاسوب Windows';
  } else if (/Mac OS X/i.test(ua)) {
    model = 'جهاز Mac';
  } else if (/Linux/i.test(ua)) {
    model = 'نظام Linux';
  }

  const cores =
    typeof navigator !== 'undefined' && navigator.hardwareConcurrency
      ? `${navigator.hardwareConcurrency} أنوية`
      : 'معالج قياسي';

  return {
    defaultName: model,
    platformSummary: `${model} · ${cores}`
  };
}

export function formatBytesArabic(bytes: number): { value: string; unit: string; full: string } {
  const mb = bytes / (1024 * 1024);
  if (mb >= 1024) {
    const gb = mb / 1024;
    return {
      value: gb.toFixed(2),
      unit: 'GB',
      full: `${gb.toFixed(2)} GB`
    };
  }
  return {
    value: mb.toFixed(1),
    unit: 'MB',
    full: `${mb.toFixed(1)} MB`
  };
}

export function formatElapsedTime(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(sec / 3600);
  const minutes = Math.floor((sec % 3600) / 60);
  const seconds = sec % 60;

  const pad = (n: number) => n.toString().padStart(2, '0');
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}
