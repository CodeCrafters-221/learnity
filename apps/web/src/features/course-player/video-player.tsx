"use client";

import type { LessonVideoPlayer } from "@learnity/core";
import { Pause, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { refreshPlaybackUrlAction, saveVideoPositionAction } from "@/actions/learning";
import { lessonClock } from "@/features/catalog/format";
import { fr } from "@/messages/fr";

const t = fr.player.video;

/** LRN-04 : envoi de la position toutes les 15 s de lecture, à la pause et en quittant. */
const SAVE_EVERY_SEC = 15;

type Props = {
  courseSlug: string;
  lessonSlug: string;
  title: string;
  video: LessonVideoPlayer;
  /** Droit payant : la position est enregistrée (BR-13). Sinon, rien ne part au serveur. */
  track: boolean;
};

/**
 * LRN-01 : lecteur de la maquette « Leçon » : bouton de lecture orange au centre, puis temps,
 * barre de progression et durée. La balise `<video>` native lit le MP4 du faux hébergeur par
 * plages ; l'URL signée expire vite, le lecteur en redemande une si la lecture échoue.
 */
export function VideoPlayer({ courseSlug, lessonSlug, title, video, track }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(video.resumeAtSec);
  const [duration, setDuration] = useState(video.durationSec ?? 0);
  const [failed, setFailed] = useState(false);
  const lastSaved = useRef(video.resumeAtSec);
  // Reprise après un échec : position et lecture en cours au moment de l'erreur.
  const resume = useRef({ at: video.resumeAtSec, play: false });
  const refreshed = useRef(false);

  const save = useCallback(
    (positionSec: number) => {
      if (!track || Math.abs(positionSec - lastSaved.current) < 1) return;
      lastSaved.current = positionSec;
      // La lecture ne dépend jamais de l'enregistrement : une erreur réseau est ignorée.
      saveVideoPositionAction({ courseSlug, lessonSlug, positionSec }).catch(() => {});
    },
    [courseSlug, lessonSlug, track],
  );

  // L'URL est posée après l'hydratation : un échec de chargement arrivé avant ne serait vu par
  // aucun gestionnaire `onError`.
  useEffect(() => {
    if (ref.current) ref.current.src = video.url;
  }, [video.url]);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const onHidden = () => {
      if (document.visibilityState === "hidden") save(element.currentTime);
    };
    document.addEventListener("visibilitychange", onHidden);
    return () => document.removeEventListener("visibilitychange", onHidden);
  }, [save]);

  function toggle() {
    const element = ref.current;
    if (!element) return;
    if (element.paused) {
      element.play().catch(() => {});
    } else {
      element.pause();
    }
  }

  function seek(value: number) {
    const element = ref.current;
    if (!element) return;
    element.currentTime = value;
    setCurrent(value);
  }

  async function recover() {
    const element = ref.current;
    if (!element || refreshed.current) {
      setFailed(true);
      return;
    }
    refreshed.current = true;
    resume.current = { at: element.currentTime || current, play: !element.paused || playing };
    const url = await refreshPlaybackUrlAction({ courseSlug, lessonSlug }).catch(() => null);
    if (url) element.src = url;
    else setFailed(true);
  }

  // Durée encore inconnue (certains WebM) : barre vide, curseur jusqu'à la position lue.
  const known = duration > 0;
  const max = known ? duration : Math.max(current, 1);
  const percent = known ? Math.min((current / duration) * 100, 100) : 0;

  return (
    <div className="relative -mx-4 -mt-5 aspect-video overflow-hidden bg-ink text-on-ink md:mx-0 md:mt-0 md:rounded-[20px]">
      <video
        ref={ref}
        aria-label={title}
        playsInline
        preload="metadata"
        className="absolute inset-0 size-full"
        onClick={toggle}
        onDurationChange={(event) => {
          const length = event.currentTarget.duration;
          if (Number.isFinite(length)) setDuration(length);
        }}
        onLoadedMetadata={(event) => {
          const element = event.currentTarget;
          if (resume.current.at > 0) element.currentTime = resume.current.at;
          if (resume.current.play) element.play().catch(() => {});
        }}
        onTimeUpdate={(event) => {
          const time = event.currentTarget.currentTime;
          setCurrent(time);
          if (Math.abs(time - lastSaved.current) >= SAVE_EVERY_SEC) save(time);
        }}
        onPlay={() => {
          setPlaying(true);
          // Une lecture qui repart après une URL renouvelée remet le compteur d'essais à zéro.
          refreshed.current = false;
        }}
        onPause={(event) => {
          setPlaying(false);
          save(event.currentTarget.currentTime);
        }}
        onEnded={(event) => save(event.currentTarget.duration)}
        onError={() => void recover()}
      />

      {failed ? (
        <p
          role="alert"
          className="absolute inset-0 m-0 flex items-center justify-center p-6 text-center text-[15px] leading-[1.5]"
        >
          {t.failed}
        </p>
      ) : (
        <button
          type="button"
          aria-label={playing ? t.pause : t.play}
          onClick={toggle}
          className={
            "absolute top-1/2 left-1/2 flex size-[60px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-ink bg-declic text-ink motion-safe:transition-opacity md:size-20 " +
            (playing ? "opacity-0 focus-visible:opacity-100" : "opacity-100")
          }
        >
          {playing ? (
            <Pause aria-hidden="true" fill="currentColor" className="size-[22px] md:size-7" />
          ) : (
            <Play aria-hidden="true" fill="currentColor" className="size-[22px] md:size-7" />
          )}
        </button>
      )}

      <div className="absolute inset-x-0 bottom-0 flex items-center gap-2.5 bg-linear-to-b from-transparent to-ink/60 px-3.5 pt-6 pb-1 md:gap-3.5 md:px-5 md:pb-2">
        <span className="font-mono text-[11px] leading-none font-medium md:text-[12px]">
          {lessonClock(current)}
        </span>
        <div className="relative flex h-11 flex-1 items-center rounded-full has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-declic">
          <div aria-hidden="true" className="h-1 w-full rounded-full bg-on-ink/25">
            <div className="h-full rounded-full bg-declic" style={{ width: `${percent}%` }} />
          </div>
          <input
            type="range"
            min={0}
            max={max}
            step={1}
            value={Math.min(current, max)}
            aria-label={t.seek}
            aria-valuetext={known ? t.position(current, duration) : t.positionOnly(current)}
            disabled={failed}
            onChange={(event) => seek(Number(event.currentTarget.value))}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          />
        </div>
        <span className="font-mono text-[11px] leading-none font-medium md:text-[12px]">
          {known ? lessonClock(duration) : "--:--"}
        </span>
      </div>
    </div>
  );
}
