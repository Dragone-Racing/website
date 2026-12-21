// The video is only inserted when the dialog opens: nothing loads from YouTube before a click.
const dialog = document.getElementById('reel') as HTMLDialogElement | null;

if (dialog) {
  const frame = dialog.querySelector('.reel-frame')!;
  const src = dialog.dataset.src!;

  const open = () => {
    if (dialog.dataset.kind === 'youtube') {
      const iframe = document.createElement('iframe');
      iframe.src = src;
      iframe.title = dialog.getAttribute('aria-label') ?? '';
      iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      iframe.allowFullscreen = true;
      frame.replaceChildren(iframe);
    } else {
      const video = document.createElement('video');
      video.src = src;
      video.controls = true;
      video.autoplay = true;
      video.playsInline = true;
      frame.replaceChildren(video);
    }
    dialog.showModal();
  };

  document.querySelectorAll('[data-reel-open]').forEach((button) => button.addEventListener('click', open));
  dialog.querySelector('[data-reel-close]')!.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  // Esc closes the dialog natively; removing the player stops playback.
  dialog.addEventListener('close', () => frame.replaceChildren());
}
