"use client";

import { useEffect, useRef, useState } from "react";

const musicSource = "/musics/Death%20Stranding%202%20-%20One%20Last%20Fight%20OST.mp3";

export default function MusicPlayer() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.8);

  useEffect(() => {
    const player = audioRef.current;
    if (!player) return;

    player.volume = volume;
  }, [volume]);

  useEffect(() => {
    const player = audioRef.current;
    if (!player) return;

    const attemptAutoplay = () => {
      if (!player.paused) {
        setIsPlaying(true);
        return;
      }

      void player
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {
          // O navegador pode bloquear autoplay com áudio até uma interação.
          setIsPlaying(false);
        });
    };

    if (player.readyState >= 2) {
      attemptAutoplay();
    } else {
      player.addEventListener("canplay", attemptAutoplay, { once: true });
    }

    return () => player.removeEventListener("canplay", attemptAutoplay);
  }, []);

  return (
    <aside className="music-player" aria-label="Player de música">
      <audio
        ref={audioRef}
        autoPlay
        preload="metadata"
        src={musicSource}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => setIsPlaying(false)}
      />

      <div className="music-player__topline">
        <span className="music-player__eyebrow">trilha sonora</span>
        <span className="music-player__status" aria-live="polite">
          {isPlaying ? "tocando" : "pausado"}
        </span>
      </div>

      <div className="music-player__main">
        <button
          className="music-player__play"
          type="button"
          aria-label={isPlaying ? "Pausar música" : "Tocar música"}
          onClick={() => {
            const player = audioRef.current;

            if (!player) return;

            if (player.paused) {
              void player
                .play()
                .then(() => setIsPlaying(true))
                .catch(() => setIsPlaying(false));
            } else {
              player.pause();
            }
          }}
        >
          <span aria-hidden="true">{isPlaying ? "Ⅱ" : "▶"}</span>
        </button>

        <div className="music-player__details">
          <strong>One Last Fight</strong>
          <span>Death Stranding 2 OST</span>
        </div>

        <label className="music-player__volume" title="Volume">
          <span aria-hidden="true">
            {volume === 0 ? "🔇" : volume < 0.5 ? "🔉" : "🔊"}
          </span>
          <input
            aria-label="Volume"
            max="1"
            min="0"
            step="0.01"
            type="range"
            value={volume}
            onChange={(event) => {
              setVolume(Number(event.target.value));
            }}
          />
        </label>
      </div>
    </aside>
  );
}
