import { describe, it, expect } from 'vitest';
import { withBase, instagramHandle, youtubeId } from '../../src/lib/url';

describe('withBase', () => {
  it('joins base and path', () => {
    expect(withBase('en/', '/website/')).toBe('/website/en/');
    expect(withBase('/media/video/reel.mp4', '/website/')).toBe('/website/media/video/reel.mp4');
    expect(withBase('', '/')).toBe('/');
    expect(withBase('en/', '/')).toBe('/en/');
    expect(withBase('', '/website')).toBe('/website/');
  });
});

describe('instagramHandle', () => {
  it('takes the last path segment', () => {
    expect(instagramHandle('https://www.instagram.com/dragoneracing/')).toBe('@dragoneracing');
    expect(instagramHandle('https://instagram.com/dragoneracing')).toBe('@dragoneracing');
  });
});

describe('youtubeId', () => {
  it('parses the usual URL shapes', () => {
    expect(youtubeId('https://www.youtube.com/watch?v=abcDEF12345')).toBe('abcDEF12345');
    expect(youtubeId('https://youtu.be/abcDEF12345')).toBe('abcDEF12345');
    expect(youtubeId('https://www.youtube.com/shorts/abcDEF12345')).toBe('abcDEF12345');
    expect(youtubeId('https://www.youtube.com/embed/abcDEF12345')).toBe('abcDEF12345');
    expect(youtubeId('https://vimeo.com/123')).toBeUndefined();
  });
});
