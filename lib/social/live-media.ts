export function canRequestLiveMedia(): boolean {
  if (typeof navigator === 'undefined') return false;
  return Boolean(navigator.mediaDevices?.getUserMedia);
}

/**
 * Turns a getUserMedia rejection into something the host can act on.
 *
 * The distinction matters: a dismissed prompt can simply be retried, but a
 * *blocked* permission is remembered by the browser and will reject instantly
 * on every retry until the user resets it in site settings.
 */
function describeMediaError(error: unknown): string {
  const name =
    error && typeof error === 'object' && 'name' in error
      ? String((error as { name?: unknown }).name)
      : '';

  switch (name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Camera and microphone access was blocked. Click the camera icon in your browser’s address bar, allow access, then press Go live again.';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'No camera or microphone was found. Connect one and try again.';
    case 'NotReadableError':
    case 'AbortError':
      return 'Your camera or microphone is already in use by another app. Close it and try again.';
    default:
      return 'Camera/microphone access is required to go live. Please allow permissions and try again.';
  }
}

/**
 * Requests camera + mic and returns the live stream. The caller owns it and
 * must stop the tracks when finished (see stopLiveMediaStream).
 *
 * Called fresh on every attempt, so pressing "Go live" again re-prompts when
 * the previous prompt was dismissed.
 */
export async function requestLiveMediaStream(): Promise<MediaStream> {
  if (!canRequestLiveMedia()) {
    throw new Error('This browser does not support camera/microphone access.');
  }
  try {
    return await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: { echoCancellation: true, noiseSuppression: true },
    });
  } catch (error) {
    throw new Error(describeMediaError(error));
  }
}

/**
 * Verifies access without holding the devices open — used where a preview is
 * not shown. Prefer requestLiveMediaStream when the stream is needed.
 */
export async function ensureLiveCameraAndMicAccess(): Promise<void> {
  const stream = await requestLiveMediaStream();
  stopLiveMediaStream(stream);
}

export function stopLiveMediaStream(stream: MediaStream | null | undefined): void {
  stream?.getTracks().forEach((track) => track.stop());
}

/** True when the browser has a remembered "blocked" decision for the camera. */
export async function isCameraPermanentlyBlocked(): Promise<boolean> {
  try {
    const permissions = (
      navigator as Navigator & {
        permissions?: {
          query: (descriptor: { name: string }) => Promise<{ state: string }>;
        };
      }
    ).permissions;
    if (!permissions?.query) return false;
    const status = await permissions.query({ name: 'camera' });
    return status.state === 'denied';
  } catch {
    return false;
  }
}
