'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Maximize2, Pause, Play, Share2, X } from 'lucide-react';

interface StageVideoProps {
  src: string;
  isActive?: boolean;
  id?: string;
  className?: string;
  label?: string;
}

/**
 * Production footage clip with real controls:
 * - click the clip to play/pause
 * - top-right buttons open the browser fullscreen player, or a lightbox
 *   player with play/pause, share and close
 * Only transforms and one small modal are added, so it stays light.
 */
export default function StageVideo({ src, isActive = true, id, className, label }: StageVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const modalVideoRef = useRef<HTMLVideoElement>(null);
  const wasPlayingRef = useRef(true);

  const [playing, setPlaying] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [open, setOpen] = useState(false);
  const [modalPlaying, setModalPlaying] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => setMounted(true), []);

  // Start the clip only when it is near the viewport, and stop it when the
  // card is not the active slide on mobile.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let visible = false;

    const sync = () => {
      if (!isActive || !visible) {
        video.pause();
        return;
      }
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise.catch((err) => console.warn('Playback deferred/blocked:', err));
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        sync();
      },
      { rootMargin: '300px 0px' }
    );
    observer.observe(video);

    return () => {
      observer.disconnect();
      video.pause();
    };
  }, [isActive, src]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);
    setPlaying(!video.paused);
    return () => {
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onPause);
    };
  }, []);

  useEffect(() => {
    const onChange = () => setIsFullscreen(document.fullscreenElement === videoRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }
      if (video.requestFullscreen) {
        await video.requestFullscreen();
      } else if ((video as HTMLVideoElement & { webkitEnterFullscreen?: () => void }).webkitEnterFullscreen) {
        (video as HTMLVideoElement & { webkitEnterFullscreen: () => void }).webkitEnterFullscreen();
      } else {
        setOpen(true);
      }
    } catch {
      // Some browsers refuse the fullscreen call (iOS inline clips). The
      // lightbox is the fallback so the button never does nothing.
      setOpen(true);
    }
  }, []);

  const openPlayer = useCallback(() => {
    const video = videoRef.current;
    wasPlayingRef.current = video ? !video.paused : false;
    video?.pause();
    setOpen(true);
  }, []);

  // Start the modal clip when it opens. The click that opened it counts as the
  // gesture, so sound is allowed; if the browser still blocks it, the player
  // simply starts paused with a visible play button.
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      const video = modalVideoRef.current;
      if (!video) return;
      video.play().then(() => setModalPlaying(true)).catch(() => setModalPlaying(false));
    }, 30);
    return () => clearTimeout(timer);
  }, [open]);

  const closePlayer = useCallback(() => {
    setOpen(false);
    setCopied(false);
    if (wasPlayingRef.current) {
      videoRef.current?.play().catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closePlayer();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, closePlayer]);

  const shareVideo = useCallback(async () => {
    const url = src.startsWith('http') ? src : `${window.location.origin}${src}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: label || 'Kadam Production footage', url });
        return;
      } catch (error) {
        // Closed the share sheet on purpose: stop here. Any other failure falls
        // through to copying, so the button always does something.
        if ((error as Error)?.name === 'AbortError') return;
      }
    }

    // No share sheet: copy the direct link instead, with a legacy fallback for
    // browsers that block the async clipboard.
    let done = false;
    try {
      await navigator.clipboard.writeText(url);
      done = true;
    } catch {
      try {
        const field = document.createElement('textarea');
        field.value = url;
        field.setAttribute('readonly', '');
        field.style.position = 'fixed';
        field.style.opacity = '0';
        document.body.appendChild(field);
        field.select();
        done = document.execCommand('copy');
        field.remove();
      } catch {
        done = false;
      }
    }
    setCopied(done);
    if (done) setTimeout(() => setCopied(false), 2000);
  }, [src, label]);

  const modal = open && mounted
    ? createPortal(
        <div
          className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/95 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={label ? `${label} video player` : 'Video player'}
          onClick={closePlayer}
        >
          <button
            onClick={closePlayer}
            aria-label="Close video player"
            className="absolute top-5 right-5 z-10 p-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-white cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>

          <video
            ref={modalVideoRef}
            src={src}
            loop
            playsInline
            onClick={(event) => {
              event.stopPropagation();
              const video = modalVideoRef.current;
              if (!video) return;
              if (video.paused) {
                video.play().catch(() => {});
              } else {
                video.pause();
              }
            }}
            onPlay={() => setModalPlaying(true)}
            onPause={() => setModalPlaying(false)}
            className="max-h-[80vh] max-w-full rounded-2xl border border-white/10 shadow-2xl cursor-pointer bg-black"
          />

          <div
            className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              onClick={() => {
                const video = modalVideoRef.current;
                if (!video) return;
                if (video.paused) {
                  video.play().catch(() => {});
                } else {
                  video.pause();
                }
              }}
              aria-label={modalPlaying ? 'Pause video' : 'Play video'}
              className="w-12 h-12 rounded-full bg-white text-black flex items-center justify-center cursor-pointer hover:bg-zinc-200 transition-colors"
            >
              {modalPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            </button>

            <button
              onClick={shareVideo}
              aria-label="Share video link"
              className="h-12 px-4 rounded-full bg-white/10 border border-white/15 text-white flex items-center gap-2 text-xs font-bold uppercase tracking-wider cursor-pointer hover:bg-white/20 transition-colors"
            >
              <Share2 className="w-4 h-4" />
              {copied ? 'Link copied' : 'Share'}
            </button>
          </div>
        </div>,
        document.body
      )
    : null;

  return (
    <div className="relative w-full">
      <video
        ref={videoRef}
        id={id}
        src={src}
        muted
        playsInline
        loop
        preload="none"
        disablePictureInPicture
        controlsList="nodownload noplaybackrate noremoteplayback"
        onClick={togglePlay}
        aria-label={label ? `${label} video, click to play or pause` : 'Click to play or pause'}
        className={`${className || ''} cursor-pointer`}
      />

      {/* Paused state: a clear play target sits over the clip. */}
      {!playing && (
        <button
          onClick={togglePlay}
          aria-label={`Play ${label || 'video'}`}
          className="absolute inset-0 flex items-center justify-center cursor-pointer bg-black/20"
        >
          <span className="w-14 h-14 rounded-full bg-black/70 border border-white/20 backdrop-blur-md flex items-center justify-center text-white">
            <Play className="w-6 h-6 translate-x-[1px]" />
          </span>
        </button>
      )}

      {/* Working controls, top area of the clip as before. */}
      <div className="absolute top-3 right-3 flex items-center gap-2 z-10">
        <button
          onClick={toggleFullscreen}
          aria-label={isFullscreen ? 'Exit fullscreen' : 'Watch in fullscreen'}
          title="Fullscreen"
          className="h-9 w-9 rounded-full bg-black/60 border border-white/15 backdrop-blur-md text-white flex items-center justify-center cursor-pointer hover:bg-black/80 transition-colors"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
        <button
          onClick={openPlayer}
          aria-label="Open video player"
          title="Open player"
          className="h-9 w-9 rounded-full bg-black/60 border border-white/15 backdrop-blur-md text-white flex items-center justify-center cursor-pointer hover:bg-black/80 transition-colors"
        >
          <Play className="w-4 h-4 translate-x-[1px]" />
        </button>
      </div>

      {modal}
    </div>
  );
}
