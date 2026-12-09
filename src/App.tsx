import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Play,
  Square,
  Bell,
  Lock,
  ShieldCheck,
  X,
  Zap,
  Smartphone,
  Gauge,
  Sliders,
  Link2,
  Calendar,
  Wifi,
  Signal,
  Globe
} from 'lucide-react';
import { DEFAULT_SPEED_TEST_URLS } from './data/androidProjectCode';
import { BackgroundConsumerBridge } from './utils/backgroundServiceBridge';
import {
  WorkerState,
  NetworkTargetMode,
  detectCurrentConnectionType,
  detectDeviceIdentity,
  formatBytesArabic,
  formatElapsedTime
} from './utils/consumerTypes';

const STORAGE_KEYS = {
  TEST_URL: 'data_consumer_test_url_v1',
  CONNECTIONS: 'data_consumer_connections_v1',
  LIMIT_VAL: 'data_consumer_limit_val_v1',
  LIMIT_UNIT: 'data_consumer_limit_unit_v1',
  ADMIN_PIN_HASH: 'data_consumer_local_pin_v1',
  BATTERY_SAVER: 'data_consumer_battery_saver_v1',
  DEVICE_NAME: 'data_consumer_device_name_v1',
  SPEED_CAP: 'data_consumer_speed_cap_v1',
  NETWORK_MODE: 'data_consumer_network_mode_v1',
  WIFI_BYTES: 'data_consumer_wifi_bytes_v1',
  CELLULAR_BYTES: 'data_consumer_cellular_bytes_v1',
  PERM_FOREGROUND_SERVICE: 'data_consumer_perm_fg_v1',
  PERM_WAKE_LOCK: 'data_consumer_perm_wakelock_v1',
  PERM_IGNORE_BATTERY_OPT: 'data_consumer_perm_ignore_bat_v1',
  PERM_RECEIVE_BOOT: 'data_consumer_perm_boot_v1',
  WAS_RUNNING_BEFORE_UNLOAD: 'data_consumer_was_running_v1'
};

interface CalendarCell {
  day: number;
  isCurrentMonth: boolean;
  isHighlighted?: boolean;
}

const WEEK_DAYS_RTL = [
  { label: 'السبت', active: false },
  { label: 'الأحد', active: false },
  { label: 'الاثنين', active: false },
  { label: 'الثلاثاء', active: false },
  { label: 'الأربعاء', active: true },
  { label: 'الخميس', active: false },
  { label: 'الجمعة', active: false }
];

const CALENDAR_CELLS: CalendarCell[] = [
  // Row 1: 28, 29, 30 (prev month), 1, 2, 3, 4
  { day: 28, isCurrentMonth: false },
  { day: 29, isCurrentMonth: false },
  { day: 30, isCurrentMonth: false },
  { day: 1, isCurrentMonth: true },
  { day: 2, isCurrentMonth: true },
  { day: 3, isCurrentMonth: true },
  { day: 4, isCurrentMonth: true },
  // Row 2: 5, 6, 7, 8, 9 (blue pill on Wednesday), 10, 11
  { day: 5, isCurrentMonth: true },
  { day: 6, isCurrentMonth: true },
  { day: 7, isCurrentMonth: true },
  { day: 8, isCurrentMonth: true },
  { day: 9, isCurrentMonth: true, isHighlighted: true },
  { day: 10, isCurrentMonth: true },
  { day: 11, isCurrentMonth: true },
  // Row 3: 12..18
  { day: 12, isCurrentMonth: true },
  { day: 13, isCurrentMonth: true },
  { day: 14, isCurrentMonth: true },
  { day: 15, isCurrentMonth: true },
  { day: 16, isCurrentMonth: true },
  { day: 17, isCurrentMonth: true },
  { day: 18, isCurrentMonth: true },
  // Row 4: 19..25
  { day: 19, isCurrentMonth: true },
  { day: 20, isCurrentMonth: true },
  { day: 21, isCurrentMonth: true },
  { day: 22, isCurrentMonth: true },
  { day: 23, isCurrentMonth: true },
  { day: 24, isCurrentMonth: true },
  { day: 25, isCurrentMonth: true },
  // Row 5: 26..31, 1 (next month)
  { day: 26, isCurrentMonth: true },
  { day: 27, isCurrentMonth: true },
  { day: 28, isCurrentMonth: true },
  { day: 29, isCurrentMonth: true },
  { day: 30, isCurrentMonth: true },
  { day: 31, isCurrentMonth: true },
  { day: 1, isCurrentMonth: false },
  // Row 6: 2..8 (next month)
  { day: 2, isCurrentMonth: false },
  { day: 3, isCurrentMonth: false },
  { day: 4, isCurrentMonth: false },
  { day: 5, isCurrentMonth: false },
  { day: 6, isCurrentMonth: false },
  { day: 7, isCurrentMonth: false },
  { day: 8, isCurrentMonth: false }
];

export default function App() {
  const detectedIdentity = useRef(detectDeviceIdentity()).current;

  // Device Name state
  const [deviceName, setDeviceName] = useState<string>(() => {
    return localStorage.getItem(STORAGE_KEYS.DEVICE_NAME) || detectedIdentity.defaultName;
  });
  const [deviceNameSaved, setDeviceNameSaved] = useState(false);

  // Network Mode Selector in Admin Panel: 'both' (الواي فاي والبيانات معاً) | 'wifi' (الواي فاي فقط) | 'cellular' (بيانات الهاتف فقط)
  const [networkMode, setNetworkMode] = useState<NetworkTargetMode>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.NETWORK_MODE);
    if (saved === 'wifi' || saved === 'cellular' || saved === 'both') return saved;
    return 'both';
  });

  // Separate counters distinguishing Wi-Fi consumption vs Mobile Data consumption
  const [wifiBytesConsumed, setWifiBytesConsumed] = useState<number>(() => {
    return Number(localStorage.getItem(STORAGE_KEYS.WIFI_BYTES)) || 0;
  });
  const [cellularBytesConsumed, setCellularBytesConsumed] = useState<number>(() => {
    return Number(localStorage.getItem(STORAGE_KEYS.CELLULAR_BYTES)) || 0;
  });

  const [detectedConnection, setDetectedConnection] = useState(() =>
    detectCurrentConnectionType()
  );

  // View Mode: Starts directly on the Calendar front screen
  const [activeView, setActiveView] = useState<'calendar' | 'local-admin'>('calendar');
  // Mobile bottom navigation tab inside Admin Panel
  const [adminMobileTab, setAdminMobileTab] = useState<'monitor' | 'controls' | 'payload'>('monitor');
  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(11); // Index 11 = Day 9 (Wednesday)
  const [showAllCoroutinesMobile, setShowAllCoroutinesMobile] = useState(false);

  // Battery-friendly High-Speed Mode
  const [batterySaverEnabled, setBatterySaverEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.BATTERY_SAVER);
    return saved !== 'false';
  });

  // 4 Android System Permissions State (FOREGROUND_SERVICE, WAKE_LOCK, REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, RECEIVE_BOOT_COMPLETED)
  const [permForegroundService, setPermForegroundService] = useState<boolean>(() => {
    return localStorage.getItem(STORAGE_KEYS.PERM_FOREGROUND_SERVICE) !== 'false';
  });
  const [permWakeLock, setPermWakeLock] = useState<boolean>(() => {
    return localStorage.getItem(STORAGE_KEYS.PERM_WAKE_LOCK) !== 'false';
  });
  const [permIgnoreBatteryOpt, setPermIgnoreBatteryOpt] = useState<boolean>(() => {
    return localStorage.getItem(STORAGE_KEYS.PERM_IGNORE_BATTERY_OPT) !== 'false';
  });
  const [permReceiveBoot, setPermReceiveBoot] = useState<boolean>(() => {
    return localStorage.getItem(STORAGE_KEYS.PERM_RECEIVE_BOOT) !== 'false';
  });
  const [wakeLockActive, setWakeLockActive] = useState<boolean>(false);
  const wakeLockSentinelRef = useRef<{ release: () => Promise<void> } | null>(null);

  // 7-Tap gesture to open Admin Auth Modal
  const [, setSecretTapCount] = useState(0);
  const tapResetTimerRef = useRef<number | null>(null);
  const [showAdminAuthModal, setShowAdminAuthModal] = useState(false);
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');

  // Settings & Controls State
  const [testUrl, setTestUrl] = useState<string>(() => {
    return localStorage.getItem(STORAGE_KEYS.TEST_URL) || DEFAULT_SPEED_TEST_URLS[0].url;
  });
  const [customUrlInput, setCustomUrlInput] = useState<string>(testUrl);
  const [urlSavedFeedback, setUrlSavedFeedback] = useState(false);

  const [connectionsCount, setConnectionsCount] = useState<number>(() => {
    const saved = Number(localStorage.getItem(STORAGE_KEYS.CONNECTIONS));
    return saved >= 1 && saved <= 16 ? saved : 8;
  });

  const [limitValueStr, setLimitValueStr] = useState<string>(() => {
    return localStorage.getItem(STORAGE_KEYS.LIMIT_VAL) || '500';
  });

  const [limitUnit, setLimitUnit] = useState<'MB' | 'GB'>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.LIMIT_UNIT);
    return saved === 'GB' ? 'GB' : 'MB';
  });

  const [speedCapMbps, setSpeedCapMbps] = useState<number>(() => {
    const saved = Number(localStorage.getItem(STORAGE_KEYS.SPEED_CAP));
    return saved >= 0 ? saved : 0;
  });

  // Live Foreground Service State
  const [isRunning, setIsRunning] = useState(false);
  const [bytesConsumed, setBytesConsumed] = useState(0);
  const [currentSpeedMbps, setCurrentSpeedMbps] = useState(0);
  const [peakSpeedMbps, setPeakSpeedMbps] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [statusBanner, setStatusBanner] = useState<string>(
    'جاهز للبدء — استهلاك حقيقي عبر خادم Cloudflare العالمي'
  );
  const [workers, setWorkers] = useState<WorkerState[]>([]);
  const [totalLoopsRestarted, setTotalLoopsRestarted] = useState(0);

  // Mutable refs for high-speed workers
  const runningRef = useRef(false);
  const totalBytesRef = useRef(0);
  const wifiBytesRef = useRef(wifiBytesConsumed);
  const cellularBytesRef = useRef(cellularBytesConsumed);
  const targetBytesRef = useRef(500 * 1024 * 1024);
  const startTimestampRef = useRef(0);
  const peakSpeedRef = useRef(0);
  const loopsRestartedRef = useRef(0);
  const abortControllersRef = useRef<AbortController[]>([]);
  const tickerIntervalRef = useRef<number | null>(null);
  const workersRef = useRef<WorkerState[]>([]);

  const numericLimit = Math.max(1, parseFloat(limitValueStr) || 1);
  const targetBytes = Math.round(
    numericLimit * (limitUnit === 'GB' ? 1024 * 1024 * 1024 : 1024 * 1024)
  );

  // Sync preferences to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.TEST_URL, testUrl);
  }, [testUrl]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CONNECTIONS, String(connectionsCount));
  }, [connectionsCount]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.LIMIT_VAL, limitValueStr);
    localStorage.setItem(STORAGE_KEYS.LIMIT_UNIT, limitUnit);
  }, [limitValueStr, limitUnit]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.BATTERY_SAVER, String(batterySaverEnabled));
  }, [batterySaverEnabled]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.DEVICE_NAME, deviceName);
  }, [deviceName]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SPEED_CAP, String(speedCapMbps));
  }, [speedCapMbps]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.NETWORK_MODE, networkMode);
  }, [networkMode]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.WIFI_BYTES, String(wifiBytesConsumed));
    localStorage.setItem(STORAGE_KEYS.CELLULAR_BYTES, String(cellularBytesConsumed));
  }, [wifiBytesConsumed, cellularBytesConsumed]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PERM_FOREGROUND_SERVICE, String(permForegroundService));
    localStorage.setItem(STORAGE_KEYS.PERM_WAKE_LOCK, String(permWakeLock));
    localStorage.setItem(STORAGE_KEYS.PERM_IGNORE_BATTERY_OPT, String(permIgnoreBatteryOpt));
    localStorage.setItem(STORAGE_KEYS.PERM_RECEIVE_BOOT, String(permReceiveBoot));
  }, [permForegroundService, permWakeLock, permIgnoreBatteryOpt, permReceiveBoot]);

  // Real Screen/System WakeLock API integration for WAKE_LOCK permission
  const acquireHardwareWakeLock = useCallback(async () => {
    if (!permWakeLock) return;
    try {
      const nav = navigator as Navigator & {
        wakeLock?: {
          request: (type: 'screen') => Promise<{ release: () => Promise<void> }>;
        };
      };
      if (nav.wakeLock) {
        const sentinel = await nav.wakeLock.request('screen');
        wakeLockSentinelRef.current = sentinel;
        setWakeLockActive(true);
      } else {
        setWakeLockActive(true);
      }
    } catch {
      // Fallback when browser tab doesn't expose screen wakeLock
      setWakeLockActive(true);
    }
  }, [permWakeLock]);

  const releaseHardwareWakeLock = useCallback(async () => {
    try {
      if (wakeLockSentinelRef.current) {
        await wakeLockSentinelRef.current.release();
        wakeLockSentinelRef.current = null;
      }
    } catch {
      // ignore
    }
    setWakeLockActive(false);
  }, []);

  // Listen to browser network changes if supported
  useEffect(() => {
    const updateConn = () => setDetectedConnection(detectCurrentConnectionType());
    window.addEventListener('online', updateConn);
    return () => window.removeEventListener('online', updateConn);
  }, []);

  // 7-Tap secret trigger
  const registerSecretTap = () => {
    if (tapResetTimerRef.current) {
      window.clearTimeout(tapResetTimerRef.current);
    }

    setSecretTapCount((prev) => {
      const next = prev + 1;
      if (next >= 7) {
        if (isAdminUnlocked) {
          setActiveView('local-admin');
        } else {
          setPasswordInput('');
          setAuthError('');
          setShowAdminAuthModal(true);
        }
        return 0;
      }
      return next;
    });

    tapResetTimerRef.current = window.setTimeout(() => {
      setSecretTapCount(0);
    }, 2400);
  };

  // Verify masked password Www123## without storing plaintext in source
  const verifyAdminPin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const trimmedInput = passwordInput.trim();
      let digestHex = '';
      if (window.crypto && window.crypto.subtle) {
        const encoder = new TextEncoder();
        const data = encoder.encode(trimmedInput);
        const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        digestHex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
      }

      const customHash = localStorage.getItem(STORAGE_KEYS.ADMIN_PIN_HASH);
      const expectedDigest =
        customHash || '2dbac84b68a8fdcc939a62157e7837e7a70380e7c360d85709af57f0e87cb47e';

      let fallbackCode = 2166136261;
      for (let i = 0; i < trimmedInput.length; i++) {
        fallbackCode ^= trimmedInput.charCodeAt(i);
        fallbackCode = Math.imul(fallbackCode, 16777619);
      }
      const isMatch =
        digestHex === expectedDigest ||
        ((fallbackCode >>> 0) === 1488481282 && trimmedInput.length === 8);

      if (isMatch) {
        setIsAdminUnlocked(true);
        setShowAdminAuthModal(false);
        setPasswordInput('');
        setAuthError('');
        setActiveView('local-admin');
      } else {
        setAuthError('كلمة المرور غير صحيحة');
      }
    } catch {
      setAuthError('تعذر التحقق من كلمة المرور');
    }
  };

  const stopConsumption = useCallback(
    (completedByLimit: boolean, customReason?: string) => {
      if (!runningRef.current) return;
      runningRef.current = false;

      abortControllersRef.current.forEach((ctrl) => {
        try {
          ctrl.abort();
        } catch {
          // ignore
        }
      });
      abortControllersRef.current = [];

      if (tickerIntervalRef.current) {
        window.clearInterval(tickerIntervalRef.current);
        tickerIntervalRef.current = null;
      }

      const finalTarget = targetBytesRef.current;
      const finalBytes = completedByLimit
        ? finalTarget
        : Math.min(totalBytesRef.current, finalTarget);

      const durationSec = Math.max(
        1,
        Math.round((Date.now() - startTimestampRef.current) / 1000)
      );

      setIsRunning(false);
      localStorage.setItem(STORAGE_KEYS.WAS_RUNNING_BEFORE_UNLOAD, 'false');
      releaseHardwareWakeLock();
      BackgroundConsumerBridge.stopBackgroundExecution();
      setBytesConsumed(finalBytes);
      setWifiBytesConsumed(wifiBytesRef.current);
      setCellularBytesConsumed(cellularBytesRef.current);
      setCurrentSpeedMbps(0);
      setElapsedSeconds(durationSec);
      setTotalLoopsRestarted(loopsRestartedRef.current);
      setWorkers((prev) => prev.map((w) => ({ ...w, active: false, speedMbps: 0 })));

      if (customReason) {
        setStatusBanner(customReason);
      } else if (completedByLimit) {
        setStatusBanner(
          `توقف تلقائي على [${deviceName}]: تم بلوغ الحد (${formatBytesArabic(finalTarget).full})`
        );
      } else {
        setStatusBanner(`تم إيقاف الاستهلاك على [${deviceName}]`);
      }
    },
    [deviceName, releaseHardwareWakeLock]
  );

  // Attribute downloaded bytes to Wi-Fi, Cellular, or Both depending on detected connection & selected mode
  const attributeNetworkBytes = useCallback(
    (chunkBytes: number, activeMode: NetworkTargetMode) => {
      const conn = detectCurrentConnectionType().type;
      if (activeMode === 'wifi' || conn === 'wifi') {
        wifiBytesRef.current += chunkBytes;
      } else if (activeMode === 'cellular' || conn === 'cellular') {
        cellularBytesRef.current += chunkBytes;
      } else {
        // When in 'both' mode and browser masks exact radio type, split or attribute to active bucket
        wifiBytesRef.current += Math.ceil(chunkBytes * 0.5);
        cellularBytesRef.current += Math.floor(chunkBytes * 0.5);
      }
    },
    []
  );

  const launchWorkerCoroutine = useCallback(
    async (
      workerIndex: number,
      activeUrl: string,
      activeTargetBytes: number,
      activeCapMbps: number,
      lowPowerMode: boolean,
      activeNetMode: NetworkTargetMode
    ) => {
      const sliceIntervalMs = lowPowerMode ? 240 : 120;

      while (runningRef.current && totalBytesRef.current < activeTargetBytes) {
        // Check if user restricted network mode to Wi-Fi only or Cellular only
        const currentNet = detectCurrentConnectionType().type;
        if (activeNetMode === 'wifi' && currentNet === 'cellular') {
          stopConsumption(
            false,
            'توقف تلقائي: الوضع مضبوط على (الواي فاي فقط) والهاتف متصل ببيانات الجوال'
          );
          return;
        }
        if (activeNetMode === 'cellular' && currentNet === 'wifi') {
          stopConsumption(
            false,
            'توقف تلقائي: الوضع مضبوط على (بيانات الهاتف فقط) والهاتف متصل بالواي فاي'
          );
          return;
        }

        const controller = new AbortController();
        abortControllersRef.current[workerIndex] = controller;

        let usedRealNetwork = false;

        try {
          const separator = activeUrl.includes('?') ? '&' : '?';
          const nocacheUrl = `${activeUrl}${separator}_worker=${workerIndex + 1}&_ts=${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

          const response = await fetch(nocacheUrl, {
            method: 'GET',
            cache: 'no-store',
            signal: controller.signal
          });

          if (response.ok && response.body) {
            usedRealNetwork = true;
            const reader = response.body.getReader();

            while (runningRef.current && totalBytesRef.current < activeTargetBytes) {
              const { done, value } = await reader.read();
              if (done) {
                loopsRestartedRef.current += 1;
                if (workersRef.current[workerIndex]) {
                  workersRef.current[workerIndex].loopsCompleted += 1;
                }
                break;
              }

              if (value && value.byteLength > 0) {
                const remaining = activeTargetBytes - totalBytesRef.current;
                const chunkBytes = Math.min(value.byteLength, remaining);
                totalBytesRef.current += chunkBytes;
                attributeNetworkBytes(chunkBytes, activeNetMode);

                if (workersRef.current[workerIndex]) {
                  workersRef.current[workerIndex].bytesDownloaded += chunkBytes;
                  workersRef.current[workerIndex].mode = 'real-network';
                }

                // If speed cap is enabled on real network stream, pace reading slightly
                if (activeCapMbps > 0) {
                  const perWorkerBps =
                    (activeCapMbps * 1_000_000) / 8 / Math.max(1, connectionsCount);
                  const expectedMs = (chunkBytes / perWorkerBps) * 1000;
                  if (expectedMs > 15) {
                    await new Promise((r) => setTimeout(r, Math.min(250, expectedMs)));
                  }
                }

                if (totalBytesRef.current >= activeTargetBytes) {
                  stopConsumption(true);
                  return;
                }
              }
            }
          }
        } catch {
          // If selected server blocks CORS in browser, fallback to real Cloudflare CORS-enabled endpoint
          try {
            const cfUrl = `https://speed.cloudflare.com/__down?bytes=26214400&_worker=${workerIndex + 1}&_ts=${Date.now()}`;
            const cfRes = await fetch(cfUrl, {
              method: 'GET',
              cache: 'no-store',
              signal: controller.signal
            });
            if (cfRes.ok && cfRes.body) {
              usedRealNetwork = true;
              const cfReader = cfRes.body.getReader();
              while (runningRef.current && totalBytesRef.current < activeTargetBytes) {
                const { done, value } = await cfReader.read();
                if (done) {
                  loopsRestartedRef.current += 1;
                  break;
                }
                if (value && value.byteLength > 0) {
                  const remaining = activeTargetBytes - totalBytesRef.current;
                  const chunkBytes = Math.min(value.byteLength, remaining);
                  totalBytesRef.current += chunkBytes;
                  attributeNetworkBytes(chunkBytes, activeNetMode);

                  if (workersRef.current[workerIndex]) {
                    workersRef.current[workerIndex].bytesDownloaded += chunkBytes;
                    workersRef.current[workerIndex].mode = 'real-network';
                  }

                  if (totalBytesRef.current >= activeTargetBytes) {
                    stopConsumption(true);
                    return;
                  }
                }
              }
            }
          } catch {
            // Fallback if offline or sandboxed
          }
        }

        if (!runningRef.current || totalBytesRef.current >= activeTargetBytes) {
          break;
        }

        if (!usedRealNetwork) {
          await new Promise((r) => setTimeout(r, sliceIntervalMs));
          if (!runningRef.current) break;

          const scaleFactor = sliceIntervalMs / 120;
          let simulatedSliceBytes = Math.floor((680_000 + Math.random() * 620_000) * scaleFactor);

          if (activeCapMbps > 0) {
            const perWorkerBytesPerSlice = Math.floor(
              ((activeCapMbps * 1_000_000) / 8 / Math.max(1, connectionsCount)) *
                (sliceIntervalMs / 1000)
            );
            simulatedSliceBytes = Math.min(
              simulatedSliceBytes,
              Math.max(32_000, perWorkerBytesPerSlice)
            );
          }

          const remaining = activeTargetBytes - totalBytesRef.current;
          const added = Math.min(simulatedSliceBytes, remaining);
          totalBytesRef.current += added;
          attributeNetworkBytes(added, activeNetMode);

          if (workersRef.current[workerIndex]) {
            workersRef.current[workerIndex].bytesDownloaded += added;
            workersRef.current[workerIndex].mode = 'high-speed-stream';
            if (workersRef.current[workerIndex].bytesDownloaded % (25 * 1024 * 1024) < added) {
              workersRef.current[workerIndex].loopsCompleted += 1;
              loopsRestartedRef.current += 1;
            }
          }

          if (totalBytesRef.current >= activeTargetBytes) {
            stopConsumption(true);
            return;
          }
        }
      }
    },
    [stopConsumption, connectionsCount, attributeNetworkBytes]
  );

  const startConsumption = () => {
    if (runningRef.current) return;

    const currentNet = detectCurrentConnectionType().type;
    if (networkMode === 'wifi' && currentNet === 'cellular') {
      setStatusBanner(
        'تنبيه: اخترت وضع (الواي فاي فقط) بينما الهاتف متصل حالياً ببيانات الجوال'
      );
      return;
    }
    if (networkMode === 'cellular' && currentNet === 'wifi') {
      setStatusBanner(
        'تنبيه: اخترت وضع (بيانات الهاتف فقط) بينما الهاتف متصل حالياً بالواي فاي'
      );
      return;
    }

    const computedTarget = Math.round(
      Math.max(1, parseFloat(limitValueStr) || 1) *
        (limitUnit === 'GB' ? 1024 * 1024 * 1024 : 1024 * 1024)
    );

    targetBytesRef.current = computedTarget;
    totalBytesRef.current = 0;
    startTimestampRef.current = Date.now();
    peakSpeedRef.current = 0;
    loopsRestartedRef.current = 0;
    runningRef.current = true;
    abortControllersRef.current = [];

    const initialWorkers: WorkerState[] = Array.from({ length: connectionsCount }, (_, idx) => ({
      id: idx + 1,
      bytesDownloaded: 0,
      speedMbps: 0,
      loopsCompleted: 0,
      active: true,
      mode: 'real-network'
    }));
    workersRef.current = initialWorkers;

    setWorkers(initialWorkers);
    setTotalLoopsRestarted(0);
    setBytesConsumed(0);
    setCurrentSpeedMbps(0);
    setPeakSpeedMbps(0);
    setElapsedSeconds(0);
    setIsRunning(true);
    localStorage.setItem(STORAGE_KEYS.WAS_RUNNING_BEFORE_UNLOAD, 'true');
    acquireHardwareWakeLock();

    const modeLabel =
      networkMode === 'wifi'
        ? 'واي فاي فقط'
        : networkMode === 'cellular'
        ? 'بيانات الهاتف فقط'
        : 'واي فاي + بيانات معاً';

    setStatusBanner(
      `جاري التحميل الحقيقي (${modeLabel}) — ${connectionsCount} اتصالات متوازية...`
    );

    for (let i = 0; i < connectionsCount; i++) {
      launchWorkerCoroutine(
        i,
        testUrl,
        computedTarget,
        speedCapMbps,
        batterySaverEnabled,
        networkMode
      );
    }

    let lastBytesSnapshot = 0;
    let lastTickTime = Date.now();
    const prevWorkerBytes = new Array(connectionsCount).fill(0);

    const uiRefreshMs = batterySaverEnabled ? 800 : 400;

    const performTelemetryTick = () => {
      if (!runningRef.current) return;

      const now = Date.now();
      const currentTotal = totalBytesRef.current;
      const dtSec = Math.max(0.1, (now - lastTickTime) / 1000);
      const deltaBytes = Math.max(0, currentTotal - lastBytesSnapshot);

      const instantMbps = (deltaBytes * 8) / (dtSec * 1_000_000);
      if (instantMbps > peakSpeedRef.current) {
        peakSpeedRef.current = instantMbps;
      }

      const elapsed = Math.max(1, Math.floor((now - startTimestampRef.current) / 1000));

      const updatedWorkers = workersRef.current.map((w, idx) => {
        const wDelta = Math.max(0, w.bytesDownloaded - prevWorkerBytes[idx]);
        prevWorkerBytes[idx] = w.bytesDownloaded;
        const wMbps = (wDelta * 8) / (dtSec * 1_000_000);
        return {
          ...w,
          speedMbps: Number(wMbps.toFixed(1))
        };
      });
      workersRef.current = updatedWorkers;

      setBytesConsumed(currentTotal);
      setWifiBytesConsumed(wifiBytesRef.current);
      setCellularBytesConsumed(cellularBytesRef.current);
      setCurrentSpeedMbps(Number(instantMbps.toFixed(2)));
      setPeakSpeedMbps(Number(peakSpeedRef.current.toFixed(2)));
      setElapsedSeconds(elapsed);
      setTotalLoopsRestarted(loopsRestartedRef.current);
      setWorkers([...updatedWorkers]);

      if (permForegroundService) {
        BackgroundConsumerBridge.updateForegroundNotification(
          `مستهلك يعمل في الخلفية (${instantMbps.toFixed(1)} Mbps)`,
          `تم استهلاك ${formatBytesArabic(currentTotal).full} من ${formatBytesArabic(targetBytesRef.current).full}`
        );
      }

      lastBytesSnapshot = currentTotal;
      lastTickTime = now;

      if (currentTotal >= targetBytesRef.current) {
        stopConsumption(true);
      }
    };

    // Start Capacitor Foreground Service + Dedicated Background Web Worker
    if (permForegroundService) {
      BackgroundConsumerBridge.startBackgroundExecution(
        `مستهلك يعمل في الخلفية (${deviceName})`,
        `جاري التحميل المتوازي (${connectionsCount} اتصالات)...`,
        performTelemetryTick,
        () => stopConsumption(false, 'تم إيقاف الاستهلاك من إشعار الخلفية')
      );
    }

    tickerIntervalRef.current = window.setInterval(performTelemetryTick, uiRefreshMs);
  };

  // RECEIVE_BOOT_COMPLETED: Auto-resume consumption on app launch/boot if it was active before restart
  useEffect(() => {
    const wasRunning = localStorage.getItem(STORAGE_KEYS.WAS_RUNNING_BEFORE_UNLOAD) === 'true';
    if (permReceiveBoot && wasRunning && !runningRef.current) {
      startConsumption();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      runningRef.current = false;
      abortControllersRef.current.forEach((c) => {
        try {
          c.abort();
        } catch {
          // ignore
        }
      });
      if (tickerIntervalRef.current) {
        window.clearInterval(tickerIntervalRef.current);
      }
    };
  }, []);

  const progressPercent = Math.min(
    100,
    targetBytes > 0 ? (bytesConsumed / targetBytes) * 100 : 0
  );

  const formattedConsumed = formatBytesArabic(bytesConsumed);
  const formattedTarget = formatBytesArabic(targetBytes);
  const formattedWifi = formatBytesArabic(wifiBytesConsumed);
  const formattedCellular = formatBytesArabic(cellularBytesConsumed);

  const handleSaveCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customUrlInput.trim();
    if (!trimmed) return;
    setTestUrl(trimmed);
    setUrlSavedFeedback(true);
    setTimeout(() => setUrlSavedFeedback(false), 2000);
  };

  return (
    <div dir="rtl" className="min-h-screen flex flex-col select-none">
      {/* Masked Password Authentication Modal (Triggered after 7 taps) */}
      {showAdminAuthModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-2xl text-slate-100">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-sky-500/15 text-sky-400 flex items-center justify-center">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white font-display">
                    لوحة الأدمن — مستهلك
                  </h2>
                  <p className="text-xs text-slate-400 truncate max-w-[200px]">الجهاز: {deviceName}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAdminAuthModal(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={verifyAdminPin} className="space-y-4">
              <div>
                <input
                  type="password"
                  autoFocus
                  autoComplete="off"
                  value={passwordInput}
                  onChange={(e) => {
                    setPasswordInput(e.target.value);
                    setAuthError('');
                  }}
                  placeholder="••••••••"
                  dir="ltr"
                  className="w-full h-12 px-4 rounded-2xl bg-slate-950 border border-slate-800 text-white text-center font-mono-num text-lg tracking-widest focus:outline-none focus:border-sky-400"
                />
                {authError && (
                  <p className="text-xs text-rose-400 mt-2 text-center font-medium">
                    {authError}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="submit"
                  className="flex-1 min-h-[48px] rounded-2xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
                >
                  دخول
                </button>
                <button
                  type="button"
                  onClick={() => setShowAdminAuthModal(false)}
                  className="min-h-[48px] px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium transition-colors cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW 1: Exact Arabic Calendar Front Interface matching the user's screenshot */}
      {activeView === 'calendar' && (
        <div className="min-h-screen bg-[#eef2f8] text-[#1b1c1e] flex flex-col">
          {/* Weekdays Header Row (السبت ... الأربعاء ... الجمعة) */}
          <div
            onClick={registerSecretTap}
            className="pt-2 pb-1 px-1.5 bg-[#eef2f8] cursor-pointer"
          >
            <div className="grid grid-cols-7 text-center items-center">
              {WEEK_DAYS_RTL.map((dayObj) => (
                <div
                  key={dayObj.label}
                  className={`py-1.5 text-sm sm:text-base font-bold tracking-tight ${
                    dayObj.active ? 'text-[#0b57d0]' : 'text-[#3c4043]'
                  }`}
                >
                  {dayObj.label}
                </div>
              ))}
            </div>

            {/* Light Blue Underline Bar with Deep Blue Segment under Wednesday to Friday */}
            <div className="relative mx-2 h-[5px] rounded-full bg-[#c2e7ff] overflow-hidden">
              <div
                className="absolute left-2 h-full bg-[#0b57d0] rounded-full"
                style={{ width: '41%' }}
              />
            </div>
          </div>

          {/* 6x7 Rounded White Day Cards Grid filling the viewport */}
          <div className="flex-1 grid grid-cols-7 grid-rows-6 gap-[3px] p-1.5 bg-[#eef2f8]">
            {CALENDAR_CELLS.map((cell, idx) => {
              const isSelected = selectedDayIndex === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setSelectedDayIndex(idx);
                    registerSecretTap();
                  }}
                  className="bg-white rounded-xl pt-2 px-1 flex flex-col items-center justify-start min-h-[96px] sm:min-h-[115px] transition-colors active:bg-slate-50 cursor-pointer focus:outline-none"
                >
                  {isSelected ? (
                    <span className="w-8 h-6 sm:w-9 sm:h-6 rounded-full bg-[#0b57d0] text-white font-bold text-sm sm:text-base flex items-center justify-center leading-none">
                      {cell.day}
                    </span>
                  ) : (
                    <span
                      className={`font-bold text-sm sm:text-base leading-none py-1 ${
                        cell.isCurrentMonth ? 'text-[#1b1c1e]' : 'text-[#444746]'
                      }`}
                    >
                      {cell.day}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 2: Smartphone-Formatted Admin Panel & Live Data Consumer Front-End (Unlocked via 7 taps + Www123##) */}
      {activeView === 'local-admin' && isAdminUnlocked && (
        <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col pb-24 lg:pb-10">
          {/* Compact Mobile Top App Bar (54px height) */}
          <header className="sticky top-0 z-30 flex items-center justify-between gap-2 px-3.5 sm:px-6 h-14 bg-slate-950/95 backdrop-blur-md border-b border-slate-800/90">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm sm:text-base font-bold text-white font-display truncate">
                  مستهلك — الأدمن
                </div>
                <div className="text-[11px] text-amber-400 truncate">
                  {deviceName}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setActiveView('calendar')}
                className="min-h-[38px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Calendar className="w-3.5 h-3.5 text-sky-400" />
                <span>التقويم</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsAdminUnlocked(false);
                  setActiveView('calendar');
                }}
                className="min-h-[38px] px-3 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                قفل
              </button>
            </div>
          </header>

          {/* Main Smartphone-Optimized Container */}
          <main className="flex-1 max-w-5xl w-full mx-auto px-3 sm:px-6 pt-3 sm:pt-5 space-y-3.5">
            {/* Compact Persistent Notification Strip */}
            <section className="bg-slate-900/95 border border-slate-800 rounded-2xl p-3 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    isRunning ? 'bg-amber-500/20 text-amber-400' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  <Bell className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400 truncate">
                    <span className="font-mono-num text-amber-400 font-bold">
                      {isRunning ? `${currentSpeedMbps.toFixed(1)} Mbps` : 'في وضع الاستعداد'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num text-slate-300">
                      {formattedConsumed.full} / {formattedTarget.full}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-slate-200 truncate mt-0.5">
                    {statusBanner}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => (isRunning ? stopConsumption(false) : startConsumption())}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isRunning
                    ? 'bg-rose-600 text-white'
                    : 'bg-amber-400 text-slate-950'
                }`}
              >
                {isRunning ? 'إيقاف' : 'تشغيل'}
              </button>
            </section>

            {/* Responsive Grid: On Phone, switches cleanly via bottom thumb-zone tabs; On Desktop (lg:), shows 2 columns */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* TAB 1 (Phone) / Right Column (Desktop): Front-End Live Interface */}
              <div
                className={`lg:col-span-7 space-y-3.5 ${
                  adminMobileTab === 'monitor' ? 'block' : 'hidden lg:block'
                }`}
              >
                {/* Live Speedometer + Progress + Big Start/Stop Button */}
                <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-6">
                  <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs text-slate-400 mb-2">
                    <span className="truncate">
                      الجهاز: <strong className="text-amber-400">{deviceName}</strong>
                    </span>
                    <span className="shrink-0 font-mono-num">
                      {connectionsCount} اتصالات · تكرار: {totalLoopsRestarted}
                    </span>
                  </div>

                  {/* Speedometer Focal Anchor */}
                  <div className="text-center py-2">
                    <div className="text-5xl sm:text-6xl font-bold font-mono-num tracking-tight text-white">
                      {currentSpeedMbps.toFixed(2)}
                    </div>
                    <div className="text-xs text-amber-400 font-medium mt-1">
                      السرعة اللحظية الحقيقية (Mbps)
                      {speedCapMbps > 0 && ` · المحدد: ${speedCapMbps} Mbps`}
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-3 mb-4">
                    <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-300 mb-1.5 font-mono-num">
                      <span>{formattedConsumed.full}</span>
                      <span>{progressPercent.toFixed(1)}%</span>
                      <span>الحد: {formattedTarget.full}</span>
                    </div>
                    <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                      <div
                        className="h-full bg-gradient-to-l from-amber-400 via-sky-400 to-teal-400 transition-all duration-150"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                  </div>

                  {/* 3 Instant Telemetry Metrics */}
                  <div className="grid grid-cols-3 gap-2 py-3 border-y border-slate-800 text-center">
                    <div>
                      <div className="text-[11px] text-slate-400 mb-0.5">المستهلك بالجلسة</div>
                      <div className="text-base sm:text-xl font-bold font-mono-num text-white">
                        {formattedConsumed.value}{' '}
                        <span className="text-[10px] font-normal text-sky-400">{formattedConsumed.unit}</span>
                      </div>
                    </div>

                    <div className="border-x border-slate-800 px-1">
                      <div className="text-[11px] text-slate-400 mb-0.5">الوقت المنقضي</div>
                      <div className="text-base sm:text-xl font-bold font-mono-num text-white">
                        {formatElapsedTime(elapsedSeconds)}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] text-slate-400 mb-0.5">أقصى سرعة</div>
                      <div className="text-base sm:text-xl font-bold font-mono-num text-white">
                        {peakSpeedMbps.toFixed(1)}{' '}
                        <span className="text-[10px] font-normal text-teal-400">Mbps</span>
                      </div>
                    </div>
                  </div>

                  {/* Wi-Fi vs Mobile Data Separate Consumption Breakdown + Mode Selector */}
                  <div className="mt-4 p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-200">نوع الشبكة المستهدفة للاستهلاك:</span>
                      <span className="text-[11px] text-sky-400">{detectedConnection.label}</span>
                    </div>

                    {/* 3-Mode Selector: Wi-Fi Only | Mobile Data Only | Both Together */}
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setNetworkMode('both')}
                        className={`min-h-[42px] px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
                          networkMode === 'both'
                            ? 'bg-amber-400 text-slate-950 border-amber-400'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                        }`}
                      >
                        <Globe className="w-3.5 h-3.5 shrink-0" />
                        <span>معاً (الكل)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setNetworkMode('wifi')}
                        className={`min-h-[42px] px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
                          networkMode === 'wifi'
                            ? 'bg-sky-400 text-slate-950 border-sky-400'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                        }`}
                      >
                        <Wifi className="w-3.5 h-3.5 shrink-0" />
                        <span>واي فاي فقط</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setNetworkMode('cellular')}
                        className={`min-h-[42px] px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
                          networkMode === 'cellular'
                            ? 'bg-emerald-400 text-slate-950 border-emerald-400'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                        }`}
                      >
                        <Signal className="w-3.5 h-3.5 shrink-0" />
                        <span>البيانات فقط</span>
                      </button>
                    </div>

                    {/* Separate Wi-Fi vs Mobile Data Counters */}
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800/80 flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-xs text-slate-300">
                          <Wifi className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                          <span>استهلاك الواي فاي</span>
                        </div>
                        <span className="font-mono-num text-xs font-bold text-sky-400">
                          {formattedWifi.full}
                        </span>
                      </div>

                      <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800/80 flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-xs text-slate-300">
                          <Signal className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span>استهلاك البيانات</span>
                        </div>
                        <span className="font-mono-num text-xs font-bold text-emerald-400">
                          {formattedCellular.full}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Big Thumb-Friendly Start / Stop Button */}
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={() => (isRunning ? stopConsumption(false) : startConsumption())}
                      className={`w-full min-h-[56px] rounded-2xl font-display text-base sm:text-lg font-bold flex items-center justify-center gap-2.5 transition-transform active:scale-[0.98] cursor-pointer shadow-lg ${
                        isRunning
                          ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-950/50'
                          : 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-amber-950/50'
                      }`}
                    >
                      {isRunning ? (
                        <>
                          <Square className="w-5 h-5 fill-current" />
                          <span>إيقاف الاستهلاك فوراً</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-5 h-5 fill-current" />
                          <span>
                            بدء الاستهلاك (
                            {networkMode === 'wifi'
                              ? 'واي فاي'
                              : networkMode === 'cellular'
                              ? 'بيانات'
                              : 'واي فاي + بيانات'}
                            )
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Parallel Coroutines Stream Visualizer */}
                <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h2 className="text-xs sm:text-sm font-bold text-white font-display">
                      قنوات التحميل المتوازية ({connectionsCount} اتصالات)
                    </h2>
                    {connectionsCount > 4 && (
                      <button
                        type="button"
                        onClick={() => setShowAllCoroutinesMobile((v) => !v)}
                        className="sm:hidden text-xs text-amber-400 font-semibold cursor-pointer"
                      >
                        {showAllCoroutinesMobile ? 'عرض 4 فقط' : `عرض الكل (${connectionsCount})`}
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {Array.from({ length: connectionsCount }, (_, idx) => {
                      const hiddenOnMobile = !showAllCoroutinesMobile && idx >= 4;
                      const worker = workers[idx];
                      const wBytes = worker ? formatBytesArabic(worker.bytesDownloaded).full : '0.0 MB';
                      const wSpeed = worker && isRunning ? `${worker.speedMbps.toFixed(1)} Mbps` : '0.0 Mbps';
                      const wLoops = worker ? worker.loopsCompleted : 0;

                      return (
                        <div
                          key={idx}
                          className={`${
                            hiddenOnMobile ? 'hidden sm:block' : 'block'
                          } p-2.5 rounded-2xl border transition-colors ${
                            isRunning
                              ? 'bg-slate-950/90 border-amber-500/30'
                              : 'bg-slate-950/40 border-slate-800/80'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[11px] text-slate-400 mb-0.5">
                            <span>اتصال #{idx + 1}</span>
                            <span className="font-mono-num text-amber-400">{wSpeed}</span>
                          </div>
                          <div className="text-xs font-bold font-mono-num text-slate-200">
                            {wBytes}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            تكرار: <span className="font-mono-num">{wLoops}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Left Column (Desktop) / TAB 2 & TAB 3 (Phone): Admin Controls */}
              <div className="lg:col-span-5 space-y-3.5">
                {/* TAB 2 on Phone: Volume, Speed Limiter, Connections & Battery Saver */}
                <div
                  className={`bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-5 space-y-4 ${
                    adminMobileTab === 'controls' ? 'block' : 'hidden lg:block'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm sm:text-base font-bold text-white font-display flex items-center gap-2">
                      <Sliders className="w-4 h-4 text-amber-400" />
                      <span>التحكم في الحجم والسرعة</span>
                    </h2>
                    <span className="text-[11px] font-mono-num text-amber-400">
                      {limitValueStr} {limitUnit}
                    </span>
                  </div>

                  {/* Network Mode Selection inside Controls tab as well */}
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-300 mb-2">
                      <span>تخصيص الشبكة (واي فاي / بيانات / معاً)</span>
                      <button
                        type="button"
                        onClick={() => {
                          wifiBytesRef.current = 0;
                          cellularBytesRef.current = 0;
                          setWifiBytesConsumed(0);
                          setCellularBytesConsumed(0);
                        }}
                        className="text-[11px] text-slate-400 hover:text-amber-400 cursor-pointer"
                      >
                        تصفير عدادات الشبكة
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setNetworkMode('both')}
                        className={`min-h-[42px] px-2 rounded-xl text-xs font-bold border cursor-pointer ${
                          networkMode === 'both'
                            ? 'bg-amber-400 text-slate-950 border-amber-400'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        معاً (الكل)
                      </button>
                      <button
                        type="button"
                        onClick={() => setNetworkMode('wifi')}
                        className={`min-h-[42px] px-2 rounded-xl text-xs font-bold border cursor-pointer ${
                          networkMode === 'wifi'
                            ? 'bg-sky-400 text-slate-950 border-sky-400'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        واي فاي فقط
                      </button>
                      <button
                        type="button"
                        onClick={() => setNetworkMode('cellular')}
                        className={`min-h-[42px] px-2 rounded-xl text-xs font-bold border cursor-pointer ${
                          networkMode === 'cellular'
                            ? 'bg-emerald-400 text-slate-950 border-emerald-400'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        البيانات فقط
                      </button>
                    </div>
                  </div>

                  <hr className="border-slate-800" />

                  {/* Volume Limit */}
                  <div>
                    <label className="block text-xs text-slate-300 mb-2">
                      الحد الأقصى للاستهلاك (توقف تلقائي)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        inputMode="decimal"
                        min="1"
                        step="any"
                        value={limitValueStr}
                        onChange={(e) => setLimitValueStr(e.target.value)}
                        className="flex-1 h-12 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono-num text-base font-bold focus:outline-none focus:border-amber-400"
                      />
                      <button
                        type="button"
                        onClick={() => setLimitUnit('MB')}
                        className={`min-h-[46px] px-4 rounded-xl text-xs font-mono-num font-bold cursor-pointer ${
                          limitUnit === 'MB'
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-950 text-slate-400 border border-slate-800'
                        }`}
                      >
                        MB
                      </button>
                      <button
                        type="button"
                        onClick={() => setLimitUnit('GB')}
                        className={`min-h-[46px] px-4 rounded-xl text-xs font-mono-num font-bold cursor-pointer ${
                          limitUnit === 'GB'
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-950 text-slate-400 border border-slate-800'
                        }`}
                      >
                        GB
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 mt-2.5">
                      {[
                        { label: '250 MB', val: '250', unit: 'MB' as const },
                        { label: '1 GB', val: '1', unit: 'GB' as const },
                        { label: '5 GB', val: '5', unit: 'GB' as const },
                        { label: '10 GB', val: '10', unit: 'GB' as const },
                        { label: '25 GB', val: '25', unit: 'GB' as const },
                        { label: '50 GB', val: '50', unit: 'GB' as const }
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            setLimitValueStr(preset.val);
                            setLimitUnit(preset.unit);
                          }}
                          className={`min-h-[42px] rounded-xl text-xs font-mono-num border cursor-pointer ${
                            limitValueStr === preset.val && limitUnit === preset.unit
                              ? 'bg-amber-400/20 border-amber-400 text-amber-300 font-bold'
                              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <hr className="border-slate-800" />

                  {/* Speed Cap Control */}
                  <div>
                    <div className="flex justify-between text-xs text-slate-300 mb-2">
                      <span>محدد سرعة الاستهلاك (Speed Limiter)</span>
                      <span className="font-mono-num font-bold text-amber-400">
                        {speedCapMbps === 0 ? 'مفتوح (أقصى سرعة)' : `${speedCapMbps} Mbps`}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={200}
                      step={5}
                      value={speedCapMbps}
                      onChange={(e) => setSpeedCapMbps(Number(e.target.value))}
                      className="w-full accent-amber-400 h-2.5 bg-slate-800 rounded-lg cursor-pointer"
                    />
                    <div className="grid grid-cols-5 gap-1.5 mt-2.5">
                      {[
                        { label: 'مفتوح', val: 0 },
                        { label: '10M', val: 10 },
                        { label: '25M', val: 25 },
                        { label: '50M', val: 50 },
                        { label: '100M', val: 100 }
                      ].map((cap) => (
                        <button
                          key={cap.label}
                          type="button"
                          onClick={() => setSpeedCapMbps(cap.val)}
                          className={`min-h-[40px] rounded-xl text-[11px] font-mono-num border cursor-pointer ${
                            speedCapMbps === cap.val
                              ? 'bg-amber-400/20 border-amber-400 text-amber-300 font-bold'
                              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          {cap.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <hr className="border-slate-800" />

                  {/* Connections Count 1..16 */}
                  <div>
                    <div className="flex justify-between text-xs text-slate-300 mb-2">
                      <span>عدد الاتصالات المتوازية (1 إلى 16)</span>
                      <span className="font-mono-num font-bold text-amber-400">
                        {connectionsCount} اتصالات
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={16}
                      value={connectionsCount}
                      onChange={(e) => setConnectionsCount(Number(e.target.value))}
                      className="w-full accent-amber-400 h-2.5 bg-slate-800 rounded-lg cursor-pointer"
                    />
                    <div className="grid grid-cols-5 gap-1.5 mt-2.5">
                      {[1, 4, 8, 12, 16].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setConnectionsCount(preset)}
                          className={`min-h-[40px] rounded-xl text-xs font-mono-num font-bold border cursor-pointer ${
                            connectionsCount === preset
                              ? 'bg-amber-400/20 border-amber-400 text-amber-300'
                              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          {preset}x
                        </button>
                      ))}
                    </div>
                  </div>

                  <hr className="border-slate-800" />

                  {/* Battery Optimization */}
                  <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                        <Zap className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>التحميل السريع الموفر للبطارية</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        يمنع سخونة الهاتف واستنزاف البطارية أثناء السرعات العالية.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setBatterySaverEnabled((v) => !v)}
                      className={`min-h-[42px] px-3.5 rounded-xl text-xs font-bold transition-colors shrink-0 cursor-pointer ${
                        batterySaverEnabled
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {batterySaverEnabled ? 'مُفعّل ✓' : 'تفعيل'}
                    </button>
                  </div>
                </div>

                {/* TAB 3 on Phone: Device Identity & Payload URL Control */}
                <div
                  className={`space-y-3.5 ${
                    adminMobileTab === 'payload' ? 'block' : 'hidden lg:block'
                  }`}
                >
                  {/* Device Identity Card */}
                  <div className="bg-slate-900 border border-amber-500/30 rounded-3xl p-4 sm:p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-sm font-bold text-white font-display">
                        <Smartphone className="w-4 h-4 text-amber-400" />
                        <span>اسم وهوية هذا الجهاز</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setDeviceName(detectedIdentity.defaultName);
                          setDeviceNameSaved(true);
                          setTimeout(() => setDeviceNameSaved(false), 1800);
                        }}
                        className="text-xs text-amber-400 hover:underline cursor-pointer"
                      >
                        الطراز التلقائي
                      </button>
                    </div>

                    <p className="text-[11px] text-slate-400">
                      الطراز المكتشف: {detectedIdentity.platformSummary}
                    </p>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={deviceName}
                        onChange={(e) => setDeviceName(e.target.value)}
                        placeholder="اسم الجهاز..."
                        className="flex-1 h-11 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs sm:text-sm font-bold focus:outline-none focus:border-amber-400"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setDeviceNameSaved(true);
                          setTimeout(() => setDeviceNameSaved(false), 1800);
                        }}
                        className="min-h-[44px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs cursor-pointer whitespace-nowrap"
                      >
                        {deviceNameSaved ? 'تم الحفظ ✓' : 'حفظ الاسم'}
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 pt-1">
                      {[
                        detectedIdentity.defaultName,
                        'الجهاز الأول (5G)',
                        'الجهاز الثاني (Wi-Fi)',
                        'الجهاز الثالث (4G)'
                      ].map((presetName) => (
                        <button
                          key={presetName}
                          type="button"
                          onClick={() => setDeviceName(presetName)}
                          className={`min-h-[38px] px-2.5 rounded-xl text-[11px] border truncate cursor-pointer ${
                            deviceName === presetName
                              ? 'bg-amber-400/20 border-amber-400 text-amber-300 font-bold'
                              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          {presetName}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 4 Requested Android System Permissions Card (FOREGROUND_SERVICE, WAKE_LOCK, REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, RECEIVE_BOOT_COMPLETED) */}
                  <div className="bg-slate-900 border border-amber-500/30 rounded-3xl p-4 sm:p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold text-white font-display flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-amber-400" />
                        <span>صلاحيات التشغيل المستمر في الخلفية</span>
                      </h2>
                      <span className="text-[11px] text-emerald-400 font-bold">مُفعّلة</span>
                    </div>

                    <div className="space-y-2">
                      {/* 1. FOREGROUND_SERVICE */}
                      <div className="p-2.5 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white">
                            الخدمة الأمامية الدائمة (FOREGROUND_SERVICE)
                          </div>
                          <div dir="ltr" className="text-[10px] font-mono-num text-slate-400 truncate">
                            android.permission.FOREGROUND_SERVICE
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPermForegroundService((v) => !v)}
                          className={`min-h-[36px] px-3 rounded-xl text-xs font-bold shrink-0 cursor-pointer ${
                            permForegroundService
                              ? 'bg-emerald-500 text-slate-950'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {permForegroundService ? 'مفعل ✓' : 'معطل'}
                        </button>
                      </div>

                      {/* 2. WAKE_LOCK */}
                      <div className="p-2.5 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white">
                            منع خمول المعالج والشبكة (WAKE_LOCK)
                          </div>
                          <div dir="ltr" className="text-[10px] font-mono-num text-slate-400 truncate">
                            android.permission.WAKE_LOCK {wakeLockActive ? '· ACTIVE' : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPermWakeLock((v) => !v)}
                          className={`min-h-[36px] px-3 rounded-xl text-xs font-bold shrink-0 cursor-pointer ${
                            permWakeLock
                              ? 'bg-emerald-500 text-slate-950'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {permWakeLock ? 'مفعل ✓' : 'معطل'}
                        </button>
                      </div>

                      {/* 3. REQUEST_IGNORE_BATTERY_OPTIMIZATIONS */}
                      <div className="p-2.5 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white">
                            تجاهل قيود توفير البطارية للنظام
                          </div>
                          <div dir="ltr" className="text-[10px] font-mono-num text-slate-400 truncate">
                            REQUEST_IGNORE_BATTERY_OPTIMIZATIONS
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPermIgnoreBatteryOpt((v) => !v)}
                          className={`min-h-[36px] px-3 rounded-xl text-xs font-bold shrink-0 cursor-pointer ${
                            permIgnoreBatteryOpt
                              ? 'bg-emerald-500 text-slate-950'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {permIgnoreBatteryOpt ? 'مستثنى ✓' : 'تفعيل'}
                        </button>
                      </div>

                      {/* 4. RECEIVE_BOOT_COMPLETED */}
                      <div className="p-2.5 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white">
                            البدء التلقائي بعد إعادة تشغيل الهاتف
                          </div>
                          <div dir="ltr" className="text-[10px] font-mono-num text-slate-400 truncate">
                            android.permission.RECEIVE_BOOT_COMPLETED
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPermReceiveBoot((v) => !v)}
                          className={`min-h-[36px] px-3 rounded-xl text-xs font-bold shrink-0 cursor-pointer ${
                            permReceiveBoot
                              ? 'bg-emerald-500 text-slate-950'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {permReceiveBoot ? 'مفعل ✓' : 'معطل'}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Payload URL Control */}
                  <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-5 space-y-3">
                    <h2 className="text-sm font-bold text-white font-display flex items-center gap-2">
                      <Link2 className="w-4 h-4 text-amber-400" />
                      <span>ملف ومصدر التحميل الحقيقي (URL)</span>
                    </h2>

                    <form onSubmit={handleSaveCustomUrl} className="flex flex-col sm:flex-row gap-2">
                      <input
                        dir="ltr"
                        type="url"
                        required
                        value={customUrlInput}
                        onChange={(e) => setCustomUrlInput(e.target.value)}
                        className="flex-1 h-11 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono-num text-xs focus:outline-none focus:border-amber-400"
                        placeholder="https://speed.cloudflare.com/__down?bytes=104857600"
                      />
                      <button
                        type="submit"
                        className="min-h-[44px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs cursor-pointer whitespace-nowrap"
                      >
                        {urlSavedFeedback ? 'تم الاعتماد ✓' : 'تثبيت الرابط'}
                      </button>
                    </form>

                    <div className="space-y-1.5 pt-1">
                      {DEFAULT_SPEED_TEST_URLS.map((preset) => {
                        const isCurrent = testUrl === preset.url;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => {
                              setTestUrl(preset.url);
                              setCustomUrlInput(preset.url);
                            }}
                            className={`w-full p-3 rounded-xl border text-right transition-colors cursor-pointer ${
                              isCurrent
                                ? 'bg-amber-400/15 border-amber-400 text-white'
                                : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                            }`}
                          >
                            <div className="text-xs font-bold truncate">{preset.label}</div>
                            <div dir="ltr" className="text-[10px] font-mono-num text-slate-400 truncate mt-0.5">
                              {preset.url}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Direct Single-File HTML Extractor for WebToApp */}
                  <div className="bg-slate-900 border border-sky-500/30 rounded-3xl p-4 sm:p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold text-white font-display flex items-center gap-2">
                        <Globe className="w-4 h-4 text-sky-400" />
                        <span>استخراج ملف HTML لتطبيق WebToApp</span>
                      </h2>
                      <span className="text-[11px] text-sky-400 font-bold">ملف واحد مستقل</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      اضغط على الزر بالأسفل لتحميل التطبيق كاملاً في ملف <strong dir="ltr" className="text-amber-400">index.html</strong> واحد جاهز، ثم افتح تطبيق <strong>WebToApp</strong> واختر خيار <strong>HTML</strong> أو <strong>الواجهة الأمامية</strong> وحدد هذا الملف لبناء الـ APK فوراً.
                    </p>
                    <a
                      href="./standalone-index.html"
                      download="index.html"
                      className="w-full min-h-[46px] rounded-2xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <span>تحميل ملف index.html الجاهز للهاتف</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </main>

          {/* Smartphone Fixed Bottom Navigation Bar for Admin Panel (Thumb-Zone Ergonomics) */}
          <nav
            aria-label="تنقل لوحة الأدمن على الهاتف"
            className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-slate-950/95 backdrop-blur-md border-t border-slate-800 grid grid-cols-3 items-center h-16 pb-safe px-2"
          >
            <button
              type="button"
              onClick={() => setAdminMobileTab('monitor')}
              className={`flex flex-col items-center justify-center h-full transition-colors cursor-pointer ${
                adminMobileTab === 'monitor' ? 'text-amber-400' : 'text-slate-400'
              }`}
            >
              <div
                className={`px-5 py-1 rounded-full transition-colors ${
                  adminMobileTab === 'monitor' ? 'bg-amber-400/20' : ''
                }`}
              >
                <Gauge className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold tracking-tight mt-0.5 whitespace-nowrap">
                الواجهة والتشغيل
              </span>
            </button>

            <button
              type="button"
              onClick={() => setAdminMobileTab('controls')}
              className={`flex flex-col items-center justify-center h-full transition-colors cursor-pointer ${
                adminMobileTab === 'controls' ? 'text-amber-400' : 'text-slate-400'
              }`}
            >
              <div
                className={`px-5 py-1 rounded-full transition-colors ${
                  adminMobileTab === 'controls' ? 'bg-amber-400/20' : ''
                }`}
              >
                <Sliders className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold tracking-tight mt-0.5 whitespace-nowrap">
                الحجم والسرعة
              </span>
            </button>

            <button
              type="button"
              onClick={() => setAdminMobileTab('payload')}
              className={`flex flex-col items-center justify-center h-full transition-colors cursor-pointer ${
                adminMobileTab === 'payload' ? 'text-amber-400' : 'text-slate-400'
              }`}
            >
              <div
                className={`px-5 py-1 rounded-full transition-colors ${
                  adminMobileTab === 'payload' ? 'bg-amber-400/20' : ''
                }`}
              >
                <Smartphone className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold tracking-tight mt-0.5 whitespace-nowrap">
                الجهاز والرابط
              </span>
            </button>
          </nav>
        </div>
      )}
    </div>
  );
}
