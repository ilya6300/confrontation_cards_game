// Fullscreen & mobile address-bar collapse helpers

interface WebkitDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitFullscreenEnabled?: boolean;
  webkitExitFullscreen?: () => Promise<void> | void;
}

interface WebkitElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

let userManuallyExitedFullscreen = false;

export function isMobileOrTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  const touchPoints =
    typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
  const mobileUa =
    typeof navigator !== 'undefined' &&
    /Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(navigator.userAgent);
  return coarse || touchPoints || mobileUa;
}

export function isFullscreenSupported(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as WebkitDocument;
  const el = document.documentElement as WebkitElement;
  return Boolean(
    doc.fullscreenEnabled ||
      doc.webkitFullscreenEnabled ||
      el.requestFullscreen ||
      el.webkitRequestFullscreen
  );
}

export function isFullscreenActive(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as WebkitDocument;
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
}

export function nudgeMobileAddressBar(): void {
  if (typeof window === 'undefined') return;
  try {
    window.scrollTo(0, 1);
  } catch {
    // ignore scroll errors
  }
}

export async function enterFullscreen(): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  userManuallyExitedFullscreen = false;
  nudgeMobileAddressBar();

  if (isFullscreenActive()) return true;

  const el = document.documentElement as WebkitElement;
  try {
    if (el.requestFullscreen) {
      try {
        await el.requestFullscreen({ navigationUI: 'hide' });
        return true;
      } catch {
        await el.requestFullscreen();
        return true;
      }
    }
    if (el.webkitRequestFullscreen) {
      await el.webkitRequestFullscreen();
      return true;
    }
  } catch {
    // Browser or iframe policy denied fullscreen
  }
  return false;
}

export async function exitFullscreen(): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  userManuallyExitedFullscreen = true;
  if (!isFullscreenActive()) return true;

  const doc = document as WebkitDocument;
  try {
    if (doc.exitFullscreen) {
      await doc.exitFullscreen();
      return true;
    }
    if (doc.webkitExitFullscreen) {
      await doc.webkitExitFullscreen();
      return true;
    }
  } catch {
    // ignore exit errors
  }
  return false;
}

export async function toggleFullscreen(): Promise<boolean> {
  if (isFullscreenActive()) {
    await exitFullscreen();
    return false;
  }
  return enterFullscreen();
}

export function subscribeFullscreenChange(
  listener: (active: boolean) => void
): () => void {
  if (typeof document === 'undefined') return () => {};
  const handleChange = () => listener(isFullscreenActive());
  document.addEventListener('fullscreenchange', handleChange);
  document.addEventListener('webkitfullscreenchange', handleChange);
  return () => {
    document.removeEventListener('fullscreenchange', handleChange);
    document.removeEventListener('webkitfullscreenchange', handleChange);
  };
}

/**
 * Automatically enters fullscreen (with navigationUI: 'hide') and nudges the
 * mobile browser address bar out of view on the first user screen tap/click.
 * Respects explicit user exits via the Fullscreen button.
 */
export function setupMobileAutoFullscreenOnTap(): () => void {
  if (typeof document === 'undefined') return () => {};
  if (!isMobileOrTouchDevice()) return () => {};

  const handleFirstInteraction = (e: Event) => {
    if (userManuallyExitedFullscreen) return;
    if (isFullscreenActive()) return;

    // If the user clicked the dedicated fullscreen toggle button itself, let that button handle it
    const target = e.target as HTMLElement | null;
    if (target?.closest('[data-fullscreen-toggle="true"]')) {
      return;
    }

    void enterFullscreen();
  };

  document.addEventListener('click', handleFirstInteraction, {
    capture: true,
    passive: true,
  });

  return () => {
    document.removeEventListener('click', handleFirstInteraction, {
      capture: true,
    });
  };
}
