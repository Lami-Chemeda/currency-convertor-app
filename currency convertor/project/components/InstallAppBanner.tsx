import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { useCurrencyContext } from '@/hooks/useCurrencyContext';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<unknown>;
}

// Set by the inline script in public/index.html.
type InstallWindow = Window & { deferredInstallPrompt?: InstallPromptEvent | null };

const DISMISSED_KEY = 'install-banner-dismissed';

function wasDismissed() {
  try {
    return localStorage.getItem(DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

function isInstalled() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isAppleMobile() {
  return (
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    // iPads identify themselves as Macs.
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
  );
}

/** Offers to install the web version of the app. Renders nothing when that isn't possible. */
export function InstallAppBanner() {
  const { palette } = useCurrencyContext();
  // 'prompt': the browser can install it. 'manual': iPhone/iPad, where only the user can.
  const [mode, setMode] = useState<'prompt' | 'manual' | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'web' || isInstalled() || wasDismissed()) return;

    const showPrompt = () => setMode('prompt');
    const hide = () => setMode(null);

    if ((window as InstallWindow).deferredInstallPrompt) {
      showPrompt();
    } else if (isAppleMobile()) {
      setMode('manual');
    }

    window.addEventListener('installpromptready', showPrompt);
    window.addEventListener('appinstalled', hide);
    return () => {
      window.removeEventListener('installpromptready', showPrompt);
      window.removeEventListener('appinstalled', hide);
    };
  }, []);

  if (!mode) return null;

  const install = async () => {
    const installWindow = window as InstallWindow;
    const event = installWindow.deferredInstallPrompt;
    // The browser allows each event to be used only once.
    installWindow.deferredInstallPrompt = null;
    setMode(null);
    await event?.prompt();
  };

  const dismiss = () => {
    setMode(null);
    try {
      localStorage.setItem(DISMISSED_KEY, '1');
    } catch {
      // Storage is blocked: the banner comes back on the next visit.
    }
  };

  return (
    <View
      style={[
        styles.banner,
        { backgroundColor: palette.accentSoft, borderColor: palette.accent },
      ]}
    >
      <Ionicons name="download-outline" size={20} color={palette.accent} />
      <View style={styles.textBox}>
        <Text style={[styles.title, { color: palette.text }]}>Install this app</Text>
        <Text style={[styles.body, { color: palette.textMuted }]}>
          {mode === 'prompt'
            ? 'Open it from your home screen.'
            : 'Tap Share, then "Add to Home Screen".'}
        </Text>
      </View>
      {mode === 'prompt' && (
        <Pressable
          onPress={install}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.installBtn,
            { backgroundColor: palette.accent, opacity: pressed ? 0.8 : 1 },
          ]}
        >
          <Text style={[styles.installText, { color: palette.accentText }]}>Install</Text>
        </Pressable>
      )}
      <Pressable
        onPress={dismiss}
        accessibilityRole="button"
        accessibilityLabel="Hide install message"
        hitSlop={10}
      >
        <Ionicons name="close" size={18} color={palette.textMuted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  textBox: {
    flex: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
  },
  body: {
    fontSize: 12,
    marginTop: 1,
  },
  installBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  installText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
