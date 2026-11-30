// @ts-nocheck
// Installable app (PWA) support: service worker, the "Install app" prompt and
// system notifications for alerts and fills.
import { useEffect, useState } from "react";

let deferredPrompt = null;
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());

export function initPwa() {
  if (typeof window === "undefined") return;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // we show our own button instead of the mini-infobar
    deferredPrompt = e;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    try { localStorage.setItem("pr_installed", "1"); } catch { /* ignore */ }
    emit();
  });
  if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch((err) => console.warn("service worker registration failed", err));
    });
  }
}

export function isStandalone() {
  try {
    return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  } catch { return false; }
}

export function isIos() {
  const ua = navigator.userAgent || "";
  return /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

// Which install instructions to show when the browser has no native install prompt.
export function installPlatform() {
  const ua = navigator.userAgent || "";
  if (/FBAN|FBAV|Instagram|WhatsApp|Line\/|Snapchat|LinkedInApp|Twitter|; wv\)/i.test(ua)) return "inapp";
  if (isIos()) return /CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua) ? "ios-other" : "ios-safari";
  if (/SamsungBrowser/i.test(ua)) return "samsung";
  if (/Firefox/i.test(ua) && /Android/i.test(ua)) return "firefox";
  if (/Android/i.test(ua)) return "android";
  return "desktop";
}

export function canPromptInstall() { return !!deferredPrompt && !isStandalone(); }

export async function promptInstall() {
  if (!deferredPrompt) return "unavailable";
  deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.userChoice;
  deferredPrompt = null;
  emit();
  return outcome; // "accepted" | "dismissed"
}

// React hook: re-renders when the install prompt becomes available or is used.
export function useInstallPrompt() {
  const [, force] = useState(0);
  useEffect(() => {
    const fn = () => force((n) => n + 1);
    listeners.add(fn);
    return () => { listeners.delete(fn); };
  }, []);
  return { canInstall: canPromptInstall(), standalone: isStandalone(), ios: isIos(), platform: installPlatform(), promptInstall };
}

/* ---------------- notifications ---------------- */
export function notificationsSupported() { return typeof window !== "undefined" && "Notification" in window; }
export function notificationPermission() { return notificationsSupported() ? Notification.permission : "unsupported"; }
export async function requestNotifications() {
  if (!notificationsSupported()) return "unsupported";
  try { return await Notification.requestPermission(); } catch { return Notification.permission; }
}

// Shows a system notification when permission is granted and the app isn't in front.
// On Android this has to go through the service worker.
export async function notify(title, body, { tag, force = false } = {}) {
  if (!notificationsSupported() || Notification.permission !== "granted") return;
  if (!force && document.visibilityState === "visible") return; // the in-app toast already covers it
  const opts = { body, tag, icon: "/icons/icon-192.png", badge: "/icons/icon-192.png" };
  try {
    const reg = await navigator.serviceWorker?.getRegistration?.();
    if (reg) return reg.showNotification(title, opts);
    new Notification(title, opts);
  } catch (e) { /* notifications blocked or unsupported here */ }
}

/* ---------------- morning reminders (web push) ---------------- */
// Public half of the VAPID key pair; the private half lives only in the push_config table.
export const VAPID_PUBLIC_KEY = "BI6nKzXDWrLzw-WD9zBuCxLYtAumcAsKB4aSJXG9icTaeQN78sZwbrbsMU9H-7fgUV3mgc4mpAp96Mrw8p3sRFM";

export function pushSupported() {
  return typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && notificationsSupported();
}

function b64ToBytes(b64) {
  const s = atob((b64 + "=".repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

async function swReg() {
  const reg = (await navigator.serviceWorker.getRegistration()) || (await navigator.serviceWorker.register("/sw.js"));
  return navigator.serviceWorker.ready.then(() => reg);
}

// Is this phone already signed up for reminders?
export async function reminderOn() {
  if (!pushSupported() || Notification.permission !== "granted") return false;
  try { return !!(await (await swReg()).pushManager.getSubscription()); } catch { return false; }
}

// Ask permission, subscribe this phone and save it for the user. Returns "on" | "denied" | "unsupported" | "error".
export async function turnOnReminders(supabase, userId, lang = "en") {
  if (!pushSupported()) return "unsupported";
  const perm = await requestNotifications();
  if (perm !== "granted") return perm === "denied" ? "denied" : "error";
  try {
    const reg = await swReg();
    const sub = (await reg.pushManager.getSubscription())
      || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(VAPID_PUBLIC_KEY) }));
    const j = sub.toJSON();
    const { error } = await supabase.from("push_subscriptions").upsert({
      endpoint: j.endpoint, user_id: userId, p256dh: j.keys.p256dh, auth: j.keys.auth, lang: ["en", "hi", "kn"].includes(lang) ? lang : "en",
    });
    if (error) throw error;
    return "on";
  } catch (e) { console.warn("reminder signup failed", e); return "error"; }
}

export async function turnOffReminders(supabase) {
  try {
    const sub = await (await swReg()).pushManager.getSubscription();
    if (!sub) return;
    await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
    await sub.unsubscribe();
  } catch (e) { console.warn("reminder off failed", e); }
}
