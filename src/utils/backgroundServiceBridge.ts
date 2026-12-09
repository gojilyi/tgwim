import { Capacitor } from '@capacitor/core';
import { ForegroundService } from '@capawesome-team/capacitor-android-foreground-service';

const FOREGROUND_NOTIFICATION_ID = 1001;
const STOP_BUTTON_ID = 1;

export class BackgroundConsumerBridge {
  private static worker: Worker | null = null;
  private static audioCtx: AudioContext | null = null;
  private static isNative = Capacitor.isNativePlatform();
  private static stopCallback: (() => void) | null = null;
  private static listenerInitialized = false;

  /**
   * Starts both the Capacitor Android Foreground Service notification (if on Android APK)
   * and a dedicated Web Worker timer so background consumption continues uninterrupted
   * even when the phone screen is locked or the app is minimized.
   */
  static async startBackgroundExecution(
    initialTitle: string,
    initialBody: string,
    onTick: () => void,
    onStopRequestedFromNotification: () => void
  ): Promise<void> {
    this.stopCallback = onStopRequestedFromNotification;

    // 1. Start Capacitor Android Foreground Service on native Android builds
    if (this.isNative) {
      try {
        await ForegroundService.requestPermissions();

        if (!this.listenerInitialized) {
          this.listenerInitialized = true;
          await ForegroundService.addListener('buttonClicked', (event) => {
            if (event.buttonId === STOP_BUTTON_ID && this.stopCallback) {
              this.stopCallback();
            }
          });
        }

        await ForegroundService.startForegroundService({
          id: FOREGROUND_NOTIFICATION_ID,
          title: initialTitle,
          body: initialBody,
          smallIcon: 'ic_stat_icon_config_sample',
          buttons: [
            {
              id: STOP_BUTTON_ID,
              title: 'إيقاف الاستهلاك'
            }
          ]
        });
      } catch {
        // Ignore if plugin is running in standard web browser preview
      }
    }

    // 2. Launch a dedicated background Web Worker ticker (immune to main-thread background tab throttling)
    this.stopWorker();
    try {
      const workerCode = `
        let timer = null;
        self.onmessage = function(e) {
          if (e.data && e.data.cmd === 'start') {
            if (timer) clearInterval(timer);
            timer = setInterval(function() {
              self.postMessage('tick');
            }, e.data.interval || 500);
          } else if (e.data && e.data.cmd === 'stop') {
            if (timer) clearInterval(timer);
            timer = null;
          }
        };
      `;
      const blob = new Blob([workerCode], { type: 'application/javascript' });
      const workerUrl = URL.createObjectURL(blob);
      this.worker = new Worker(workerUrl);
      this.worker.onmessage = () => {
        onTick();
      };
      this.worker.postMessage({ cmd: 'start', interval: 500 });
    } catch {
      // Fallback handled by window interval
    }

    // 3. Silent Web Audio keep-alive oscillator so mobile browsers keep network sockets awake in background
    try {
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioContextClass && !this.audioCtx) {
        this.audioCtx = new AudioContextClass();
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        gain.gain.value = 0.00001; // Completely inaudible silent keep-alive
        osc.connect(gain);
        gain.connect(this.audioCtx.destination);
        osc.start();
      } else if (this.audioCtx && this.audioCtx.state === 'suspended') {
        await this.audioCtx.resume();
      }
    } catch {
      // ignore audio context restrictions
    }
  }

  /**
   * Updates the persistent Android Foreground Service notification with live speed & MB/GB progress
   */
  static async updateForegroundNotification(title: string, body: string): Promise<void> {
    if (!this.isNative) return;
    try {
      await ForegroundService.updateForegroundService({
        id: FOREGROUND_NOTIFICATION_ID,
        title,
        body,
        smallIcon: 'ic_stat_icon_config_sample',
        buttons: [
          {
            id: STOP_BUTTON_ID,
            title: 'إيقاف الاستهلاك'
          }
        ]
      });
    } catch {
      // ignore on web
    }
  }

  /**
   * Stops the Capacitor Foreground Service, Web Worker, and background keep-alive
   */
  static async stopBackgroundExecution(): Promise<void> {
    this.stopWorker();

    if (this.audioCtx && this.audioCtx.state === 'running') {
      try {
        await this.audioCtx.suspend();
      } catch {
        // ignore
      }
    }

    if (this.isNative) {
      try {
        await ForegroundService.stopForegroundService();
      } catch {
        // ignore
      }
    }
  }

  private static stopWorker(): void {
    if (this.worker) {
      try {
        this.worker.postMessage({ cmd: 'stop' });
        this.worker.terminate();
      } catch {
        // ignore
      }
      this.worker = null;
    }
  }
}
