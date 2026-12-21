/** Joins the site base path and a path, with exactly one slash between them. */
export function withBase(path: string, base: string): string {
  const head = base.endsWith('/') ? base : `${base}/`;
  return head + path.replace(/^\/+/, '');
}

/** "https://www.instagram.com/dragoneracing/" -> "@dragoneracing" */
export function instagramHandle(url: string): string {
  const segments = new URL(url).pathname.split('/').filter(Boolean);
  return `@${segments[segments.length - 1] ?? ''}`;
}

const YOUTUBE_ID = /^[\w-]{11}$/;

/** Video id from the common YouTube URL shapes, or undefined. */
export function youtubeId(url: string): string | undefined {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return undefined;
  }
  const host = parsed.hostname.replace(/^www\.|^m\./, '');
  const segments = parsed.pathname.split('/').filter(Boolean);
  let id: string | null | undefined;
  if (host === 'youtu.be') id = segments[0];
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (segments[0] === 'watch') id = parsed.searchParams.get('v');
    else if (segments[0] === 'shorts' || segments[0] === 'embed') id = segments[1];
  }
  return id && YOUTUBE_ID.test(id) ? id : undefined;
}

/** A reel uploaded from the panel: an MP4 or WebM in /media/video/. Phones often name files in capitals (REEL.MP4). */
export function isReelVideoPath(path: string): boolean {
  return /^\/media\/video\/[^/]+\.(mp4|webm)$/i.test(path);
}
