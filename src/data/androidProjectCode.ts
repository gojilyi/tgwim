export interface AndroidSourceFile {
  path: string;
  title: string;
  description: string;
  language: 'kotlin' | 'xml' | 'gradle';
  content: string;
}

export const DEFAULT_SPEED_TEST_URLS = [
  {
    id: 'cloudflare-100mb',
    label: 'Cloudflare Speed Test (100 MB)',
    url: 'https://speed.cloudflare.com/__down?bytes=104857600',
    description: 'خادم سحابي عالمي عالي السرعة (يدعم التحميل المتوازي المباشر)'
  },
  {
    id: 'cloudflare-25mb',
    label: 'Cloudflare Speed Test (25 MB)',
    url: 'https://speed.cloudflare.com/__down?bytes=26214400',
    description: 'حزم متوسطة مثالية للاتصالات المتعددة المستمرة'
  },
  {
    id: 'hetzner-100mb',
    label: 'Hetzner Cloud (100MB.bin)',
    url: 'https://nbg1-speed.hetzner.com/100MB.bin',
    description: 'ملف اختبار قياسي 100 ميجابايت من مراكز بيانات Hetzner'
  },
  {
    id: 'tele2-100mb',
    label: 'Tele2 Speedtest (100MB.zip)',
    url: 'http://speedtest.tele2.net/100MB.zip',
    description: 'خادم اختبار سرعة مفتوح لاختبار استقرار التدفق'
  },
  {
    id: 'ovh-100mb',
    label: 'OVH Cloud Speedtest (100Mb.dat)',
    url: 'https://proof.ovh.net/files/100Mb.dat',
    description: 'خادم اختبار OVH الأوروبي للسرعات العالية'
  }
];

export const ANDROID_PROJECT_FILES: AndroidSourceFile[] = [
  {
    path: 'app/src/main/AndroidManifest.xml',
    title: 'AndroidManifest.xml',
    description: 'أذونات الإنترنت، الخدمة الأمامية (Foreground Service dataSync)، الإشعارات، ودعم RTL بدون قيود على نوع الشبكة.',
    language: 'xml',
    content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools">

    <!-- يعمل على Wi-Fi وبيانات الجوال بنفس الطريقة دون أي تمييز -->
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_DATA_SYNC" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.WAKE_LOCK" />
    <uses-permission android:name="android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS" />
    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />

    <application
        android:allowBackup="true"
        android:label="مستهلك"
        android:supportsRtl="true"
        android:usesCleartextTraffic="true"
        android:theme="@style/Theme.Material3.DayNight.NoActionBar"
        tools:targetApi="34">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTop"
            android:windowSoftInputMode="adjustResize">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <!-- Foreground Service لاستهلاك البيانات في الخلفية مع WakeLock وإشعار دائم -->
        <service
            android:name=".service.DataConsumerService"
            android:enabled="true"
            android:exported="false"
            android:foregroundServiceType="dataSync" />

        <!-- مستقبل إعادة تشغيل الجهاز لاستئناف الخدمة التلقائية عند تفعيلها -->
        <receiver
            android:name=".service.BootCompletedReceiver"
            android:enabled="true"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.QUICKBOOT_POWERON" />
            </intent-filter>
        </receiver>

    </application>
</manifest>`
  },
  {
    path: 'app/build.gradle.kts',
    title: 'app/build.gradle.kts',
    description: 'إعدادات Gradle مع Jetpack Compose Material 3 و OkHttp 4 و Room Database و Coroutines.',
    language: 'gradle',
    content: `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("com.google.devtools.ksp")
}

android {
    namespace = "com.personal.dataconsumer"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.personal.dataconsumer"
        minSdk = 26
        targetSdk = 34
        versionCode = 1
        versionName = "1.0.0"
    }

    buildFeatures {
        compose = true
    }

    composeOptions {
        kotlinCompilerExtensionVersion = "1.5.14"
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    // Jetpack Compose & Material 3
    val composeBom = platform("androidx.compose:compose-bom:2024.06.00")
    implementation(composeBom)
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    implementation("androidx.activity:activity-compose:1.9.0")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.8.2")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.2")

    // Kotlin Coroutines
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.8.1")

    // OkHttp - محرك التحميل المتوازي بدون تخزين على القرص
    implementation("com.squareup.okhttp3:okhttp:4.12.0")

    // Room Database - سجل الجلسات السابقة
    val roomVersion = "2.6.1"
    implementation("androidx.room:room-runtime:\$roomVersion")
    implementation("androidx.room:room-ktx:\$roomVersion")
    ksp("androidx.room:room-compiler:\$roomVersion")
}`
  },
  {
    path: 'app/src/main/java/com/personal/dataconsumer/data/SessionDatabase.kt',
    title: 'SessionDatabase.kt (Room)',
    description: 'كيان الجلسة SessionEntity، واجهة الوصول SessionDao، وقاعدة بيانات Room لحفظ سجل الجلسات.',
    language: 'kotlin',
    content: `package com.personal.dataconsumer.data

import android.content.Context
import androidx.room.*
import kotlinx.coroutines.flow.Flow

@Entity(tableName = "consumption_sessions")
data class SessionEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val startTimeMillis: Long,
    val durationSeconds: Long,
    val bytesConsumed: Long,
    val targetBytes: Long,
    val averageSpeedMbps: Double,
    val peakSpeedMbps: Double,
    val connectionsCount: Int,
    val testUrl: String,
    val completedByLimit: Boolean
)

@Dao
interface SessionDao {
    @Query("SELECT * FROM consumption_sessions ORDER BY startTimeMillis DESC")
    fun observeAllSessions(): Flow<List<SessionEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertSession(session: SessionEntity)

    @Delete
    suspend fun deleteSession(session: SessionEntity)

    @Query("DELETE FROM consumption_sessions")
    suspend fun clearAllSessions()
}

@Database(entities = [SessionEntity::class], version = 1, exportSchema = false)
abstract class AppDatabase : RoomDatabase() {
    abstract fun sessionDao(): SessionDao

    companion object {
        @Volatile
        private var INSTANCE: AppDatabase? = null

        fun getInstance(context: Context): AppDatabase {
            return INSTANCE ?: synchronized(this) {
                Room.databaseBuilder(
                    context.applicationContext,
                    AppDatabase::class.java,
                    "data_consumer_sessions.db"
                ).build().also { INSTANCE = it }
            }
        }
    }
}`
  },
  {
    path: 'app/src/main/java/com/personal/dataconsumer/service/DataConsumerService.kt',
    title: 'DataConsumerService.kt (OkHttp + Coroutines + Foreground Service)',
    description: 'الخدمة الأمامية التي تدير من 1 إلى 16 اتصالاً متوازياً عبر OkHttp، تعيد التحميل تلقائياً، وتتوقف فور بلوغ الحد المحدد مع تحديث الإشعار الدائم.',
    language: 'kotlin',
    content: `package com.personal.dataconsumer.service

import android.app.*
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat
import com.personal.dataconsumer.MainActivity
import com.personal.dataconsumer.data.AppDatabase
import com.personal.dataconsumer.data.SessionEntity
import kotlinx.coroutines.*
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import okhttp3.ConnectionPool
import okhttp3.Dispatcher
import okhttp3.OkHttpClient
import okhttp3.Request
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicLong

data class LiveTelemetryState(
    val isRunning: Boolean = false,
    val bytesConsumed: Long = 0L,
    val targetBytes: Long = 1024L * 1024L * 500L, // 500 MB default
    val currentSpeedMbps: Double = 0.0,
    val peakSpeedMbps: Double = 0.0,
    val elapsedSeconds: Long = 0L,
    val activeConnections: Int = 4,
    val currentUrl: String = "https://speed.cloudflare.com/__down?bytes=104857600",
    val statusMessage: String = "جاهز للبدء"
)

class DataConsumerService : Service() {

    companion object {
        const val ACTION_START = "com.personal.dataconsumer.ACTION_START"
        const val ACTION_STOP = "com.personal.dataconsumer.ACTION_STOP"
        const val EXTRA_URL = "extra_url"
        const val EXTRA_CONNECTIONS = "extra_connections"
        const val EXTRA_TARGET_BYTES = "extra_target_bytes"

        private const val CHANNEL_ID = "data_consumer_foreground_channel"
        private const val NOTIFICATION_ID = 1001

        private val _telemetry = MutableStateFlow(LiveTelemetryState())
        val telemetry: StateFlow<LiveTelemetryState> = _telemetry.asStateFlow()
    }

    private val serviceScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private var downloadJob: Job? = null
    private var tickerJob: Job? = null

    private val totalBytesAtom = AtomicLong(0L)
    private val isStoppingAtom = AtomicBoolean(false)
    private var startTimestampMillis: Long = 0L
    private var peakSpeedRecorded: Double = 0.0

    // إعداد OkHttp ليسمح بـ 16 اتصالاً متوازياً لنفس المضيف دون أي تقييد لشبكة الجوال أو Wi-Fi
    private val okHttpClient: OkHttpClient by lazy {
        val dispatcher = Dispatcher().apply {
            maxRequests = 32
            maxRequestsPerHost = 16
        }
        OkHttpClient.Builder()
            .dispatcher(dispatcher)
            .connectionPool(ConnectionPool(16, 5, TimeUnit.MINUTES))
            .connectTimeout(15, TimeUnit.SECONDS)
            .readTimeout(30, TimeUnit.SECONDS)
            .retryOnConnectionFailure(true)
            .cache(null) // منع التخزين المؤقت لضمان استهلاك حقيقي للبيانات
            .build()
    }

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_START -> {
                val url = intent.getStringExtra(EXTRA_URL) ?: _telemetry.value.currentUrl
                val connections = intent.getIntExtra(EXTRA_CONNECTIONS, 4).coerceIn(1, 16)
                val targetBytes = intent.getLongExtra(EXTRA_TARGET_BYTES, 500L * 1024 * 1024)
                startConsumption(url, connections, targetBytes)
            }
            ACTION_STOP -> {
                stopConsumption(completedByLimit = false)
            }
        }
        return START_NOT_STICKY
    }

    private fun startConsumption(url: String, connections: Int, targetBytes: Long) {
        if (_telemetry.value.isRunning) return

        totalBytesAtom.set(0L)
        isStoppingAtom.set(false)
        startTimestampMillis = System.currentTimeMillis()
        peakSpeedRecorded = 0.0

        _telemetry.value = LiveTelemetryState(
            isRunning = true,
            bytesConsumed = 0L,
            targetBytes = targetBytes,
            currentSpeedMbps = 0.0,
            peakSpeedMbps = 0.0,
            elapsedSeconds = 0L,
            activeConnections = connections,
            currentUrl = url,
            statusMessage = "جاري التحميل المتوازي ($connections اتصالات)..."
        )

        val notification = buildNotification(0L, targetBytes, 0.0)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(
                NOTIFICATION_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC
            )
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }

        // إطلاق Coroutines متوازية بعدد الاتصالات المختار (1 إلى 16)
        downloadJob = serviceScope.launch {
            val workers = (1..connections).map { workerId ->
                launch(Dispatchers.IO) {
                    runDownloadLoop(workerId, url, targetBytes)
                }
            }
            workers.joinAll()
        }

        // مراقب السرعة اللحظية وتحديث الإشعار كل 500 مللي ثانية
        tickerJob = serviceScope.launch {
            var lastBytes = 0L
            var lastTickTime = System.currentTimeMillis()

            while (isActive && !isStoppingAtom.get()) {
                delay(500L)
                val now = System.currentTimeMillis()
                val currentBytes = totalBytesAtom.get()
                val deltaBytes = (currentBytes - lastBytes).coerceAtLeast(0L)
                val deltaTimeSec = ((now - lastTickTime) / 1000.0).coerceAtLeast(0.1)

                // تحويل البايت في الثانية إلى Mbps (ميجابت في الثانية)
                val speedMbps = (deltaBytes * 8.0) / (deltaTimeSec * 1_000_000.0)
                if (speedMbps > peakSpeedRecorded) {
                    peakSpeedRecorded = speedMbps
                }

                val elapsedSec = ((now - startTimestampMillis) / 1000L).coerceAtLeast(1L)

                _telemetry.value = _telemetry.value.copy(
                    bytesConsumed = currentBytes,
                    currentSpeedMbps = speedMbps,
                    peakSpeedMbps = peakSpeedRecorded,
                    elapsedSeconds = elapsedSec
                )

                updateNotification(currentBytes, targetBytes, speedMbps)

                lastBytes = currentBytes
                lastTickTime = now

                if (currentBytes >= targetBytes) {
                    stopConsumption(completedByLimit = true)
                    break
                }
            }
        }
    }

    /**
     * حلقة التحميل لكل اتصال: تعيد تحميل الملف تلقائياً بشكل متكرر
     * وتتخلص من البايتات في الذاكرة مباشرة دون كتابتها على تخزين الجهاز.
     */
    private suspend fun CoroutineScope.runDownloadLoop(
        workerId: Int,
        url: String,
        targetBytes: Long
    ) {
        val buffer = ByteArray(64 * 1024) // 64 KB buffer

        while (isActive && !isStoppingAtom.get() && totalBytesAtom.get() < targetBytes) {
            try {
                val separator = if (url.contains("?")) "&" else "?"
                val nocacheUrl = "\${url}\${separator}_worker=\$workerId&_ts=\${System.nanoTime()}"

                val request = Request.Builder()
                    .url(nocacheUrl)
                    .header("Cache-Control", "no-cache, no-store, must-revalidate")
                    .header("Pragma", "no-cache")
                    .header("Accept-Encoding", "identity")
                    .build()

                okHttpClient.newCall(request).execute().use { response ->
                    if (!response.isSuccessful) {
                        delay(500L)
                        return@use
                    }

                    val source = response.body?.byteStream() ?: return@use
                    while (isActive && !isStoppingAtom.get()) {
                        val currentTotal = totalBytesAtom.get()
                        if (currentTotal >= targetBytes) break

                        val remaining = (targetBytes - currentTotal).coerceAtMost(buffer.size.toLong()).toInt()
                        val bytesRead = source.read(buffer, 0, remaining)
                        if (bytesRead == -1) break // انتهى الملف، سيتم إعادة التحميل فوراً في الدورة التالية

                        val updatedTotal = totalBytesAtom.addAndGet(bytesRead.toLong())
                        if (updatedTotal >= targetBytes) {
                            stopConsumption(completedByLimit = true)
                            break
                        }
                    }
                }
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                // في حال انقطاع مؤقت، ينتظر ثانية واحدة ويعاود التحميل تلقائياً
                delay(1000L)
            }
        }
    }

    private fun stopConsumption(completedByLimit: Boolean) {
        if (!isStoppingAtom.compareAndSet(false, true)) return

        downloadJob?.cancel()
        tickerJob?.cancel()

        val finalBytes = totalBytesAtom.get().coerceAtMost(_telemetry.value.targetBytes.takeIf { completedByLimit } ?: Long.MAX_VALUE)
        val durationSec = ((System.currentTimeMillis() - startTimestampMillis) / 1000L).coerceAtLeast(1L)
        val avgSpeedMbps = (finalBytes * 8.0) / (durationSec * 1_000_000.0)
        val snap = _telemetry.value

        _telemetry.value = snap.copy(
            isRunning = false,
            bytesConsumed = finalBytes,
            currentSpeedMbps = 0.0,
            elapsedSeconds = durationSec,
            statusMessage = if (completedByLimit) {
                "اكتمل الاستهلاك وتوقف تلقائياً عند الحد المحدد"
            } else {
                "تم إيقاف الجلسة يدوياً"
            }
        )

        // حفظ الجلسة في قاعدة بيانات Room
        if (finalBytes > 0L) {
            serviceScope.launch {
                val dao = AppDatabase.getInstance(applicationContext).sessionDao()
                dao.insertSession(
                    SessionEntity(
                        startTimeMillis = startTimestampMillis,
                        durationSeconds = durationSec,
                        bytesConsumed = finalBytes,
                        targetBytes = snap.targetBytes,
                        averageSpeedMbps = avgSpeedMbps,
                        peakSpeedMbps = peakSpeedRecorded,
                        connectionsCount = snap.activeConnections,
                        testUrl = snap.currentUrl,
                        completedByLimit = completedByLimit
                    )
                )
            }
        }

        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    private fun buildNotification(consumedBytes: Long, targetBytes: Long, speedMbps: Double): Notification {
        val openAppIntent = Intent(this, MainActivity::class.java)
        val openPendingIntent = PendingIntent.getActivity(
            this, 0, openAppIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val stopIntent = Intent(this, DataConsumerService::class.java).apply {
            action = ACTION_STOP
        }
        val stopPendingIntent = PendingIntent.getService(
            this, 1, stopIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val consumedMb = consumedBytes / (1024.0 * 1024.0)
        val targetMb = targetBytes / (1024.0 * 1024.0)
        val progress = ((consumedBytes.toDouble() / targetBytes.toDouble()) * 100).toInt().coerceIn(0, 100)

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.stat_sys_download)
            .setContentTitle("مستهلك قيد التشغيل (\${String.format("%.1f", speedMbps)} Mbps)")
            .setContentText("تم استهلاك \${String.format("%.1f", consumedMb)} MB من \${String.format("%.0f", targetMb)} MB")
            .setProgress(100, progress, false)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setContentIntent(openPendingIntent)
            .addAction(
                android.R.drawable.ic_media_pause,
                "إيقاف الاستهلاك",
                stopPendingIntent
            )
            .build()
    }

    private fun updateNotification(consumedBytes: Long, targetBytes: Long, speedMbps: Double) {
        val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        manager.notify(NOTIFICATION_ID, buildNotification(consumedBytes, targetBytes, speedMbps))
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "خدمة استهلاك البيانات النشطة",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "إشعار دائم يعرض معدل استهلاك البيانات اللحظي وزر الإيقاف"
            }
            val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            manager.createNotificationChannel(channel)
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onDestroy() {
        downloadJob?.cancel()
        tickerJob?.cancel()
        serviceScope.cancel()
        super.onDestroy()
    }
}`
  },
  {
    path: 'app/src/main/java/com/personal/dataconsumer/MainActivity.kt',
    title: 'MainActivity.kt (Jetpack Compose Material 3 RTL)',
    description: 'الواجهة العربية الكاملة بتصميم Material 3 و RTL، مع شريط عدد الاتصالات (1-16)، حقل الحد الأقصى (MB/GB)، العدادات اللحظية، وسجل الجلسات.',
    language: 'kotlin',
    content: `package com.personal.dataconsumer

import android.Manifest
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import com.personal.dataconsumer.data.AppDatabase
import com.personal.dataconsumer.data.SessionEntity
import com.personal.dataconsumer.service.DataConsumerService
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.*
import kotlin.math.roundToInt

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            // فرض اتجاه الواجهة العربية RTL وتصميم Material 3 الداكن
            CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
                MaterialTheme(
                    colorScheme = darkColorScheme()
                ) {
                    Surface(
                        modifier = Modifier.fillMaxSize(),
                        color = MaterialTheme.colorScheme.background
                    ) {
                        DataConsumerScreen()
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DataConsumerScreen() {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val dao = remember { AppDatabase.getInstance(context).sessionDao() }

    val telemetry by DataConsumerService.telemetry.collectAsState()
    val sessions by dao.observeAllSessions().collectAsState(initial = emptyList())

    val prefs = remember { context.getSharedPreferences("consumer_prefs", Context.MODE_PRIVATE) }
    var testUrl by remember {
        mutableStateOf(
            prefs.getString(
                "test_url",
                "https://speed.cloudflare.com/__down?bytes=104857600"
            ) ?: "https://speed.cloudflare.com/__down?bytes=104857600"
        )
    }
    var connectionsCount by remember { mutableIntStateOf(prefs.getInt("connections", 4)) }
    var limitInputText by remember { mutableStateOf(prefs.getString("limit_val", "500") ?: "500") }
    var limitUnit by remember { mutableStateOf(prefs.getString("limit_unit", "MB") ?: "MB") }
    var showSettingsDialog by remember { mutableStateOf(false) }

    val notificationPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { /* يستمر التطبيق بالعمل حتى لو تم رفض إذن الإشعارات */ }

    LaunchedEffect(Unit) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
    }

    val targetBytes = remember(limitInputText, limitUnit) {
        val numericVal = limitInputText.toDoubleOrNull()?.coerceAtLeast(1.0) ?: 500.0
        val multiplier = if (limitUnit == "GB") 1024.0 * 1024.0 * 1024.0 else 1024.0 * 1024.0
        (numericVal * multiplier).toLong()
    }

    val progressFraction = if (telemetry.targetBytes > 0) {
        (telemetry.bytesConsumed.toFloat() / telemetry.targetBytes.toFloat()).coerceIn(0f, 1f)
    } else 0f

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("مستهلك", fontWeight = FontWeight.Bold) },
                actions = {
                    IconButton(onClick = { showSettingsDialog = true }) {
                        Icon(Icons.Default.Settings, contentDescription = "إعدادات رابط الاختبار")
                    }
                }
            )
        }
    ) { innerPadding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .padding(horizontal = 16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
            contentPadding = PaddingValues(vertical = 16.dp)
        ) {
            // 1. بطاقة القراءات اللحظية (السرعة، المستهلك، الوقت المنقضي)
            item {
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(24.dp),
                    colors = CardDefaults.cardColors(
                        containerColor = MaterialTheme.colorScheme.surfaceVariant
                    )
                ) {
                    Column(
                        modifier = Modifier.padding(20.dp),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Text(
                            text = telemetry.statusMessage,
                            style = MaterialTheme.typography.labelLarge,
                            color = MaterialTheme.colorScheme.primary
                        )
                        Spacer(modifier = Modifier.height(8.dp))
                        Text(
                            text = String.format(Locale.US, "%.2f", telemetry.currentSpeedMbps),
                            fontSize = 48.sp,
                            fontWeight = FontWeight.Bold,
                            fontFamily = FontFamily.Monospace
                        )
                        Text(
                            text = "ميجابت / ثانية (Mbps)",
                            style = MaterialTheme.typography.bodyMedium
                        )

                        Spacer(modifier = Modifier.height(16.dp))
                        LinearProgressIndicator(
                            progress = { progressFraction },
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(10.dp),
                        )
                        Spacer(modifier = Modifier.height(16.dp))

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            MetricBox(
                                label = "إجمالي المستهلك",
                                value = formatBytes(telemetry.bytesConsumed)
                            )
                            MetricBox(
                                label = "الحد الأقصى",
                                value = formatBytes(if (telemetry.isRunning) telemetry.targetBytes else targetBytes)
                            )
                            MetricBox(
                                label = "الوقت المنقضي",
                                value = formatDuration(telemetry.elapsedSeconds)
                            )
                        }
                    }
                }
            }

            // 2. زر البدء / الإيقاف الكبير والواضح
            item {
                Button(
                    onClick = {
                        if (telemetry.isRunning) {
                            val stopIntent = Intent(context, DataConsumerService::class.java).apply {
                                action = DataConsumerService.ACTION_STOP
                            }
                            context.startService(stopIntent)
                        } else {
                            prefs.edit()
                                .putInt("connections", connectionsCount)
                                .putString("limit_val", limitInputText)
                                .putString("limit_unit", limitUnit)
                                .apply()

                            val startIntent = Intent(context, DataConsumerService::class.java).apply {
                                action = DataConsumerService.ACTION_START
                                putExtra(DataConsumerService.EXTRA_URL, testUrl)
                                putExtra(DataConsumerService.EXTRA_CONNECTIONS, connectionsCount)
                                putExtra(DataConsumerService.EXTRA_TARGET_BYTES, targetBytes)
                            }
                            ContextCompat.startForegroundService(context, startIntent)
                        }
                    },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(64.dp),
                    shape = RoundedCornerShape(18.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = if (telemetry.isRunning)
                            MaterialTheme.colorScheme.error
                        else
                            MaterialTheme.colorScheme.primary
                    )
                ) {
                    Icon(
                        imageVector = if (telemetry.isRunning) Icons.Default.Stop else Icons.Default.PlayArrow,
                        contentDescription = null
                    )
                    Spacer(modifier = Modifier.width(12.dp))
                    Text(
                        text = if (telemetry.isRunning) "إيقاف الاستهلاك فوراً" else "بدء استهلاك البيانات",
                        fontSize = 20.sp,
                        fontWeight = FontWeight.Bold
                    )
                }
            }

            // 3. إعدادات عدد الاتصالات المتوازية (1 إلى 16) والحد الأقصى للبيانات
            item {
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(20.dp)
                ) {
                    Column(
                        modifier = Modifier.padding(18.dp),
                        verticalArrangement = Arrangement.spacedBy(14.dp)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text("عدد الاتصالات المتوازية (Coroutines)", fontWeight = FontWeight.SemiBold)
                            Text(
                                text = "\$connectionsCount اتصالات",
                                fontFamily = FontFamily.Monospace,
                                fontWeight = FontWeight.Bold,
                                color = MaterialTheme.colorScheme.primary
                            )
                        }

                        Slider(
                            value = connectionsCount.toFloat(),
                            onValueChange = { connectionsCount = it.roundToInt().coerceIn(1, 16) },
                            valueRange = 1f..16f,
                            steps = 14,
                            enabled = !telemetry.isRunning
                        )

                        HorizontalDivider()

                        Text("الحد الأقصى للبيانات (إيقاف تلقائي عند البلوغ)", fontWeight = FontWeight.SemiBold)

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(12.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            OutlinedTextField(
                                value = limitInputText,
                                onValueChange = { limitInputText = it.filter { ch -> ch.isDigit() || ch == '.' } },
                                label = { Text("الكمية") },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                enabled = !telemetry.isRunning,
                                singleLine = true,
                                modifier = Modifier.weight(1f)
                            )

                            FilterChip(
                                selected = limitUnit == "MB",
                                onClick = { if (!telemetry.isRunning) limitUnit = "MB" },
                                label = { Text("MB") }
                            )
                            FilterChip(
                                selected = limitUnit == "GB",
                                onClick = { if (!telemetry.isRunning) limitUnit = "GB" },
                                label = { Text("GB") }
                            )
                        }
                    }
                }
            }

            // 4. سجل الجلسات السابقة (Room)
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "سجل الجلسات السابقة (\${sessions.size})",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold
                    )
                    if (sessions.isNotEmpty()) {
                        TextButton(onClick = { scope.launch { dao.clearAllSessions() } }) {
                            Text("مسح السجل")
                        }
                    }
                }
            }

            items(sessions, key = { it.id }) { session ->
                SessionHistoryRow(session)
            }
        }
    }

    if (showSettingsDialog) {
        AlertDialog(
            onDismissRequest = { showSettingsDialog = false },
            title = { Text("إعدادات رابط ملف الاختبار") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("يمكنك وضع أي رابط مباشر لملف اختبار سرعة كبير:")
                    OutlinedTextField(
                        value = testUrl,
                        onValueChange = { testUrl = it },
                        label = { Text("رابط التحميل المباشر (URL)") },
                        singleLine = false,
                        maxLines = 3
                    )
                }
            },
            confirmButton = {
                Button(onClick = {
                    prefs.edit().putString("test_url", testUrl).apply()
                    showSettingsDialog = false
                }) {
                    Text("حفظ الرابط")
                }
            },
            dismissButton = {
                TextButton(onClick = { showSettingsDialog = false }) {
                    Text("إلغاء")
                }
            }
        )
    }
}

@Composable
fun MetricBox(label: String, value: String) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(text = label, style = MaterialTheme.typography.bodySmall)
        Spacer(modifier = Modifier.height(4.dp))
        Text(
            text = value,
            fontWeight = FontWeight.Bold,
            fontFamily = FontFamily.Monospace
        )
    }
}

@Composable
fun SessionHistoryRow(session: SessionEntity) {
    val dateFormat = remember { SimpleDateFormat("yyyy/MM/dd HH:mm", Locale.US) }
    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column {
                Text(
                    text = formatBytes(session.bytesConsumed),
                    fontWeight = FontWeight.Bold,
                    fontSize = 18.sp,
                    fontFamily = FontFamily.Monospace
                )
                Text(
                    text = "\${dateFormat.format(Date(session.startTimeMillis))} · \${session.connectionsCount} اتصالات · \${ if (session.completedByLimit) "اكتمل الحد" else "إيقاف يدوي" }",
                    style = MaterialTheme.typography.bodySmall
                )
            }
            Column(horizontalAlignment = Alignment.End) {
                Text(
                    text = String.format(Locale.US, "%.1f Mbps", session.averageSpeedMbps),
                    fontFamily = FontFamily.Monospace,
                    fontWeight = FontWeight.SemiBold,
                    color = MaterialTheme.colorScheme.primary
                )
                Text(
                    text = formatDuration(session.durationSeconds),
                    style = MaterialTheme.typography.bodySmall,
                    fontFamily = FontFamily.Monospace
                )
            }
        }
    }
}

fun formatBytes(bytes: Long): String {
    val mb = bytes / (1024.0 * 1024.0)
    return if (mb >= 1024.0) {
        String.format(Locale.US, "%.2f GB", mb / 1024.0)
    } else {
        String.format(Locale.US, "%.1f MB", mb)
    }
}

fun formatDuration(seconds: Long): String {
    val hrs = seconds / 3600
    val mins = (seconds % 3600) / 60
    val secs = seconds % 60
    return if (hrs > 0) {
        String.format(Locale.US, "%02d:%02d:%02d", hrs, mins, secs)
    } else {
        String.format(Locale.US, "%02d:%02d", mins, secs)
    }
}`
  }
];
