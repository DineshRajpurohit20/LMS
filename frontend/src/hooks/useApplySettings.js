/**
 * useApplySettings
 * ─────────────────────────────────────────────────────────────
 * Reads the current user's settings from localStorage and
 * immediately applies them to the DOM so they take effect on
 * every page load / navigation — not just on the Settings page.
 *
 * Applies:
 *   • Theme        → document.documentElement data-theme attribute
 *   • Font size    → class on <html>  (font-small/medium/large/xlarge)
 *   • High contrast→ class on <html>  (high-contrast)
 *   • Reduce motion→ class on <html>  (reduce-motion)
 */
import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

function loadAll(userId) {
  try {
    return JSON.parse(localStorage.getItem(`lms_settings_${userId || 'guest'}`) || '{}');
  } catch {
    return {};
  }
}

function get(all, key, def) {
  return key in all ? all[key] : def;
}

export function useApplySettings() {
  const { user } = useAuth();
  const userId = user?._id || user?.email || 'guest';

  useEffect(() => {
    const all = loadAll(userId);
    const root = document.documentElement;

    // ── Theme ─────────────────────────────────────────────────
    const theme = get(all, 'app_theme', null) || get(all, 'sapp_theme', 'light');
    root.setAttribute('data-theme', theme);

    // ── Font size ─────────────────────────────────────────────
    const fontSize = get(all, 'app_fontSize', null) || get(all, 'sapp_fontSize', 'medium');
    root.classList.remove('font-small', 'font-medium', 'font-large', 'font-xlarge');
    root.classList.add(`font-${fontSize}`);

    // ── High contrast (student only, but harmless for librarian) ─
    const highContrast = get(all, 'sapp_highContrast', false);
    root.classList.toggle('high-contrast', !!highContrast);

    // ── Reduce motion ─────────────────────────────────────────
    const reducedMotion = get(all, 'sapp_reducedMotion', false);
    root.classList.toggle('reduce-motion', !!reducedMotion);

    // ── Compact sidebar / dense layout ─────────────────────────
    const compactSidebar = get(all, 'app_compactSidebar', false);
    root.classList.toggle('compact-sidebar', !!compactSidebar);

    const denseLayout = get(all, 'app_denseLayout', false);
    root.classList.toggle('dense-layout', !!denseLayout);

  }, [userId]);
}

/**
 * applySettingNow — call this immediately after a settings change
 * so the user sees the effect without needing a page reload.
 */
export function applySettingNow(userId, key, value) {
  const root = document.documentElement;

  if (key === 'app_theme' || key === 'sapp_theme') {
    root.setAttribute('data-theme', value);
  }
  if (key === 'app_fontSize' || key === 'sapp_fontSize') {
    root.classList.remove('font-small', 'font-medium', 'font-large', 'font-xlarge');
    root.classList.add(`font-${value}`);
  }
  if (key === 'sapp_highContrast') {
    root.classList.toggle('high-contrast', !!value);
  }
  if (key === 'sapp_reducedMotion') {
    root.classList.toggle('reduce-motion', !!value);
  }
  if (key === 'app_compactSidebar') {
    root.classList.toggle('compact-sidebar', !!value);
  }
  if (key === 'app_denseLayout') {
    root.classList.toggle('dense-layout', !!value);
  }
}
