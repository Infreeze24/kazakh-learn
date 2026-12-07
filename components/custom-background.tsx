"use client";

import { useEffect, useRef, useState } from "react";
import { BG_EVENT, loadCustomBg } from "@/lib/bg-store";
import { useSetting } from "@/lib/settings";

// Показывает свой фон пользователя (фото, GIF или видео) из IndexedDB.
export function CustomBackground() {
  const bg = useSetting("bg");
  const motion = useSetting("motion");
  const [media, setMedia] = useState<{ url: string; video: boolean } | null>(null);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (bg !== "custom") return;
    let alive = true;
    let url: string | undefined;

    const load = () =>
      loadCustomBg()
        .then((stored) => {
          if (!alive) return;
          if (url) URL.revokeObjectURL(url);
          url = stored ? URL.createObjectURL(stored.blob) : undefined;
          setMedia(
            stored && url
              ? { url, video: stored.type.startsWith("video/") }
              : null,
          );
        })
        .catch(() => {
          if (alive) setMedia(null);
        });

    void load();
    window.addEventListener(BG_EVENT, load);
    return () => {
      alive = false;
      window.removeEventListener(BG_EVENT, load);
      if (url) URL.revokeObjectURL(url);
    };
  }, [bg]);

  // «Анимации» выключены — видео ставим на паузу
  useEffect(() => {
    const el = video.current;
    if (!el) return;
    if (motion === "off") el.pause();
    else el.play().catch(() => {});
  }, [motion, media]);

  if (bg !== "custom" || !media) return null;

  return (
    <div className="custom-bg" aria-hidden="true">
      {media.video ? (
        <video ref={video} src={media.url} autoPlay muted loop playsInline />
      ) : (
        <div style={{ backgroundImage: `url("${media.url}")` }} />
      )}
      <span className="custom-bg-veil" />
    </div>
  );
}
