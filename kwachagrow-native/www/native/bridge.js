/**
 * KwachaGrow Native Bridge
 * Wires Capacitor native plugins into the app
 * Loaded after capacitor.js in index.html
 */

const { App } = Capacitor.Plugins;
const { Camera, CameraResultType, CameraSource } = Capacitor.Plugins;
const { Haptics, ImpactStyle } = Capacitor.Plugins;
const { SplashScreen } = Capacitor.Plugins;
const { StatusBar, Style } = Capacitor.Plugins;
const { PushNotifications } = Capacitor.Plugins;
const { LocalNotifications } = Capacitor.Plugins;

// ─── Status Bar ───────────────────────────────────────────────────────────────
async function initStatusBar() {
  try {
    await StatusBar.setStyle({ style: 'LIGHT' });
    await StatusBar.setBackgroundColor({ color: '#1D9E75' });
    await StatusBar.show();
  } catch (e) { /* web fallback */ }
}

// ─── Splash Screen ────────────────────────────────────────────────────────────
async function hideSplash() {
  try {
    await SplashScreen.hide({ fadeOutDuration: 400 });
  } catch (e) { /* web fallback */ }
}

// ─── Haptics ─────────────────────────────────────────────────────────────────
window.kwgHaptic = async function(type = 'light') {
  try {
    const styles = { light: 'LIGHT', medium: 'MEDIUM', heavy: 'HEAVY' };
    await Haptics.impact({ style: styles[type] || 'LIGHT' });
  } catch (e) { /* web fallback */ }
};

window.kwgHapticSuccess = async function() {
  try { await Haptics.notification({ type: 'SUCCESS' }); } catch (e) {}
};

window.kwgHapticError = async function() {
  try { await Haptics.notification({ type: 'ERROR' }); } catch (e) {}
};

// ─── Camera (KYC document upload) ────────────────────────────────────────────
window.kwgTakePhoto = async function(targetElementId) {
  try {
    const image = await Camera.getPhoto({
      quality: 90,
      allowEditing: false,
      resultType: CameraResultType.DataUrl,
      source: CameraSource.Camera,
      correctOrientation: true,
    });
    // Show preview in the kyc-box element
    const el = document.getElementById(targetElementId);
    if (el && image.dataUrl) {
      el.innerHTML = `
        <img src="${image.dataUrl}" style="width:100%;height:100%;object-fit:cover;border-radius:10px;"/>
        <div style="position:absolute;bottom:6px;right:6px;background:var(--p);color:#fff;border-radius:20px;font-size:10px;padding:3px 8px;font-weight:700">✓ Captured</div>
      `;
      el.style.position = 'relative';
      el.style.overflow = 'hidden';
      el.classList.add('done');
    }
    await kwgHapticSuccess();
    return image.dataUrl;
  } catch (e) {
    if (e.message !== 'User cancelled photos app') {
      console.warn('[Camera]', e.message);
    }
    return null;
  }
};

// Gallery picker for document upload
window.kwgPickPhoto = async function(targetElementId) {
  try {
    const image = await Camera.getPhoto({
      quality: 90,
      allowEditing: false,
      resultType: CameraResultType.DataUrl,
      source: CameraSource.Photos,
    });
    const el = document.getElementById(targetElementId);
    if (el && image.dataUrl) {
      el.innerHTML = `
        <img src="${image.dataUrl}" style="width:100%;height:100%;object-fit:cover;border-radius:10px;"/>
        <div style="position:absolute;bottom:6px;right:6px;background:var(--p);color:#fff;border-radius:20px;font-size:10px;padding:3px 8px;font-weight:700">✓ Uploaded</div>
      `;
      el.style.position = 'relative';
      el.style.overflow = 'hidden';
      el.classList.add('done');
    }
    await kwgHapticSuccess();
    return image.dataUrl;
  } catch (e) {
    return null;
  }
};

// ─── Push Notifications ───────────────────────────────────────────────────────
async function initPushNotifications() {
  try {
    const result = await PushNotifications.requestPermissions();
    if (result.receive === 'granted') {
      await PushNotifications.register();
    }

    PushNotifications.addListener('registration', (token) => {
      console.log('[Push] Device token:', token.value);
      // Send to backend: POST /api/devices/register { token, platform }
      if (window.KWG_API_BASE) {
        fetch(window.KWG_API_BASE + '/api/devices/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: token.value, platform: Capacitor.getPlatform() })
        }).catch(() => {});
      }
    });

    PushNotifications.addListener('pushNotificationReceived', (notification) => {
      console.log('[Push] Received:', notification);
      // Show in-app banner
      if (window.showNotif) {
        showNotif(notification.body || notification.title, 'info');
      }
    });

    PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
      console.log('[Push] Action:', action);
      // Deep link — route to relevant screen
      const data = action.notification.data;
      if (data.screen && window.goTab) goTab(data.screen);
    });
  } catch (e) {
    console.log('[Push] Not available on this platform:', e.message);
  }
}

// ─── Local Notifications (loan reminders etc.) ────────────────────────────────
window.kwgScheduleLoanReminder = async function(name, amount, daysUntilDue) {
  try {
    await LocalNotifications.requestPermissions();
    const triggerDate = new Date();
    triggerDate.setDate(triggerDate.getDate() + (daysUntilDue - 3)); // 3 days before
    triggerDate.setHours(8, 0, 0, 0);
    await LocalNotifications.schedule({
      notifications: [{
        id: 1001,
        title: '💳 Loan payment due soon — KwachaGrow',
        body: `Hi ${name}, your payment of MK ${amount.toLocaleString()} is due in 3 days. Tap to pay now.`,
        schedule: { at: triggerDate },
        sound: 'beep.wav',
        actionTypeId: 'LOAN_REMINDER',
        extra: { screen: 'repayloan' },
      }]
    });
  } catch (e) {
    console.log('[LocalNotif] Scheduling failed:', e.message);
  }
};

// ─── Back Button (Android hardware back) ─────────────────────────────────────
App.addListener('backButton', ({ canGoBack }) => {
  const activeTab = document.querySelector('.tab-view.active');
  const activeTabId = activeTab ? activeTab.id : '';
  
  // If on home tab or a top-level screen, ask to exit
  if (activeTabId === 'tv-home') {
    // Show exit confirm
    if (window.showNotif) showNotif('Press back again to exit KwachaGrow', 'info');
    let exitTimeout = setTimeout(() => exitTimeout = null, 2000);
    App.addListener('backButton', () => {
      if (exitTimeout) App.exitApp();
    });
  } else if (activeTabId) {
    // Go back to home
    if (window.goTab) goTab('home');
  }
});

// ─── App lifecycle ────────────────────────────────────────────────────────────
App.addListener('appStateChange', ({ isActive }) => {
  if (isActive) {
    // App came to foreground — refresh balance silently
    if (window.loadDashboardData) loadDashboardData();
  } else {
    // App went to background — auto-lock after 5 min
    if (window._autoLockTimer) clearTimeout(window._autoLockTimer);
    window._autoLockTimer = setTimeout(() => {
      if (window.lockToPin) lockToPin();
    }, 5 * 60 * 1000);
  }
});

// ─── Override simUpload to use real camera on device ─────────────────────────
// Replaces the tap-to-simulate upload in KwachaGrow.html
if (Capacitor.isNativePlatform()) {
  window.simUpload = function(id) {
    // Show sheet: Camera or Gallery
    const el = document.getElementById(id);
    if (!el) return;

    const sheet = document.createElement('div');
    sheet.style.cssText = `
      position:fixed;bottom:0;left:0;right:0;background:var(--bg2);
      border-radius:20px 20px 0 0;padding:20px;z-index:9999;
      box-shadow:0 -4px 24px rgba(0,0,0,.2);
    `;
    sheet.innerHTML = `
      <div style="font-size:15px;font-weight:700;margin-bottom:16px;color:var(--tx)">Upload document</div>
      <button onclick="kwgTakePhoto('${id}');this.closest('[style*=position]').remove()" 
        style="width:100%;padding:14px;background:var(--p);color:#fff;border:none;border-radius:12px;font-size:14px;font-weight:700;margin-bottom:10px;cursor:pointer">
        📷 Take photo
      </button>
      <button onclick="kwgPickPhoto('${id}');this.closest('[style*=position]').remove()" 
        style="width:100%;padding:14px;background:var(--bg3);color:var(--tx);border:1px solid var(--bd);border-radius:12px;font-size:14px;font-weight:700;margin-bottom:10px;cursor:pointer">
        🖼 Choose from gallery
      </button>
      <button onclick="this.closest('[style*=position]').remove()" 
        style="width:100%;padding:12px;background:transparent;color:var(--tx3);border:none;font-size:13px;cursor:pointer">
        Cancel
      </button>
    `;
    document.body.appendChild(sheet);
    kwgHaptic('light');
  };
}

// ─── Init ─────────────────────────────────────────────────────────────────────
document.addEventListener('deviceready', async () => {
  await initStatusBar();
  await initPushNotifications();
  // Hide splash after app loads
  setTimeout(hideSplash, 1800);
}, false);

// Also run on DOMContentLoaded for web
document.addEventListener('DOMContentLoaded', async () => {
  await initStatusBar();
  setTimeout(hideSplash, 1800);
});
