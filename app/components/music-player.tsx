"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";

const songs = [
  "01 Can You Feel The Sunshine.mp3",
  "02 Living In The City.mp3",
  "03 Back In Time.mp3",
  "04 Work It Out.mp3",
  "05 Diamond In The Sky.mp3",
  "06 Super Sonic Racing.mp3",
  "07 Number One (Play in Credits).mp3",
  "11 Can You Feel The Sunshine (Instrumental).mp3",
  "12 Living In The City (Instrumental).mp3",
  "13 Back In Time (Instrumental).mp3",
  "14 Work It Out (Instrumental).mp3",
  "15 Diamond In The Sky (Instrumental).mp3",
  "16 Super Sonic Racing (Instrumental).mp3",
  "17 Super Sonic Racing (Shortened Mix).mp3",
].map((file) => ({
  title: file.replace(/^\d+\s+/, "").replace(/\.mp3$/i, ""),
  src: `/audio/sonic-r/${encodeURIComponent(file)}`,
}));

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds)) return "0:00";
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

export default function MusicPlayer() {
  const pathname = usePathname();
  const audioRef = useRef<HTMLAudioElement>(null);
  const playOnLoadRef = useRef(false);
  const seekingRef = useRef(false);
  const pendingSeekRatioRef = useRef<number | null>(null);
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [volume, setVolume] = useState(0.35);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [seekPreview, setSeekPreview] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<"off" | "all" | "one">("all");
  const [queueOpen, setQueueOpen] = useState(false);
  const [minimizedOverride, setMinimizedOverride] = useState<{ pathname: string; value: boolean } | null>(null);
  const track = songs[current];
  const cover = useMemo(() => "/audio/sonic-r/cover.jpg", []);
  const normalizedPathname = pathname.replace(/\/$/, "");
  const minimized = minimizedOverride?.pathname === pathname
    ? minimizedOverride.value
    : normalizedPathname === "/letterboxd/criar";
  const setMinimized = (value: boolean) => setMinimizedOverride({ pathname, value });

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  useEffect(() => {
    const player = audioRef.current;
    if (!player || !playOnLoadRef.current) return;

    const resumePlayback = () => {
      if (!playOnLoadRef.current) return;
      playOnLoadRef.current = false;
      void player.play().catch(() => setPlaying(false));
    };

    if (player.readyState >= 2) resumePlayback();
    else player.addEventListener("canplay", resumePlayback, { once: true });

    return () => player.removeEventListener("canplay", resumePlayback);
  }, [current, started]);

  const play = () => {
    if (!started) {
      playOnLoadRef.current = true;
      setCurrent(0);
      setTime(0);
      setDuration(0);
      setStarted(true);
      return;
    }

    void audioRef.current?.play().catch(() => setPlaying(false));
  };

  const updateDuration = (player: HTMLAudioElement) => {
    const mediaDuration = player.duration;
    if (!Number.isFinite(mediaDuration) || mediaDuration <= 0) return;

    setDuration(mediaDuration);
    if (pendingSeekRatioRef.current !== null) {
      const position = mediaDuration * pendingSeekRatioRef.current;
      pendingSeekRatioRef.current = null;
      player.currentTime = position;
      setTime(position);
    }
  };

  const next = (resumePlayback = false) => {
    playOnLoadRef.current = resumePlayback || playing;
    if (shuffle && songs.length > 1) {
      let random = current;
      while (random === current) random = Math.floor(Math.random() * songs.length);
      setCurrent(random);
    } else {
      setCurrent((value) => (value + 1) % songs.length);
    }
    setTime(0);
  };

  const previous = () => {
    const player = audioRef.current;
    if (player && player.currentTime > 3) {
      player.currentTime = 0;
      return;
    }
    playOnLoadRef.current = playing;
    setCurrent((value) => (value - 1 + songs.length) % songs.length);
    setTime(0);
  };

  return (
    <aside className={`music-player${queueOpen ? " music-player--queue-open" : ""}${minimized ? " music-player--minimized" : ""}`} aria-label="Player de música">
      <audio
        ref={audioRef}
        key={started ? track.src : "idle"}
        src={started ? track.src : undefined}
        preload={started ? "auto" : "none"}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onLoadStart={() => {
          seekingRef.current = false;
          pendingSeekRatioRef.current = null;
          setSeekPreview(0);
          setTime(0);
          setDuration(0);
        }}
        onTimeUpdate={(event) => {
          if (!seekingRef.current) setTime(event.currentTarget.currentTime);
        }}
        onLoadedMetadata={(event) => updateDuration(event.currentTarget)}
        onDurationChange={(event) => updateDuration(event.currentTarget)}
        onEnded={() => {
          if (repeat === "one") {
            const player = audioRef.current;
            if (player) {
              player.currentTime = 0;
              void player.play().catch(() => setPlaying(false));
            }
          } else if (repeat === "off" && current === songs.length - 1 && !shuffle) {
            setPlaying(false);
          } else {
            next(true);
          }
        }}
      />

      {minimized ? (
        <div className="music-player__compact">
          <button className="music-player__compact-play" type="button" aria-label={playing ? "Pausar música" : "Tocar música"} onClick={() => playing ? audioRef.current?.pause() : play()}>
            {playing ? "Ⅱ" : "▶"}
          </button>
          <span title={track.title}>{track.title}</span>
          <button className="music-player__compact-open" type="button" aria-label="Reabrir player" onClick={() => setMinimized(false)}>▲</button>
        </div>
      ) : <>
      <div className="music-player__topline">
        <span className="music-player__eyebrow">SONIC R · ORIGINAL SOUNDTRACK</span>
        <span className="music-player__status" aria-live="polite">{playing ? "tocando" : "pausado"}</span>
        <button className="music-player__minimize" type="button" aria-label="Minimizar player" onClick={() => { setQueueOpen(false); setMinimized(true); }}>−</button>
      </div>

      <div className="music-player__main">
        <img className="music-player__cover" src={cover} alt="Capa da trilha sonora Sonic R" />
        <div className="music-player__details">
          <strong>{track.title}</strong>
          <span>Sonic R OST · faixa {String(current + 1).padStart(2, "0")} de {songs.length}</span>
        </div>
        <div className="music-player__controls">
          <button type="button" aria-label="Faixa anterior" onClick={previous}>|◀</button>
          <button className="music-player__play" type="button" aria-label={playing ? "Pausar música" : "Tocar música"} onClick={() => playing ? audioRef.current?.pause() : play()}>
            {playing ? "Ⅱ" : "▶"}
          </button>
          <button type="button" aria-label="Próxima faixa" onClick={() => next()}>▶|</button>
        </div>
        <button className={`music-player__mode${shuffle ? " is-active" : ""}`} type="button" aria-label={shuffle ? "Desativar aleatório" : "Ativar aleatório"} aria-pressed={shuffle} onClick={() => setShuffle(!shuffle)}>⤨</button>
        <label className="music-player__volume" title="Volume">
          <span aria-hidden="true">{volume === 0 ? "◖" : "◖))"}</span>
          <input aria-label="Volume" max="1" min="0" step="0.01" type="range" value={volume} onChange={(event) => setVolume(Number(event.target.value))} />
        </label>
        <button className="music-player__mode" type="button" aria-label={`Repetição: ${repeat === "off" ? "desativada" : repeat === "all" ? "todas as faixas" : "faixa atual"}`} onClick={() => setRepeat(repeat === "off" ? "all" : repeat === "all" ? "one" : "off")}>
          {repeat === "one" ? "↻¹" : "↻"}
        </button>
        <button className="music-player__queue-toggle" type="button" aria-expanded={queueOpen} aria-label={queueOpen ? "Fechar lista de faixas" : "Abrir lista de faixas"} onClick={() => setQueueOpen(!queueOpen)}>☷</button>
      </div>

      <div className="music-player__timeline">
        <span>{formatTime(time)}</span>
        <input
          aria-label="Posição da faixa"
          disabled={!started || !duration}
          max={duration || 100}
          min="0"
          onChange={(event) => {
            const sliderValue = Number(event.currentTarget.value);
            const player = audioRef.current;
            if (duration > 0 && player && player.readyState >= 1) {
              const position = Math.min(sliderValue, duration);
              player.currentTime = position;
              setTime(position);
            } else {
              const ratio = Math.min(1, Math.max(0, sliderValue / 100));
              pendingSeekRatioRef.current = ratio;
              setSeekPreview(ratio * 100);
            }
          }}
          onPointerCancel={() => {
            seekingRef.current = false;
          }}
          onPointerDown={() => {
            seekingRef.current = true;
          }}
          onPointerUp={() => {
            seekingRef.current = false;
            if (duration > 0 && audioRef.current) setTime(audioRef.current.currentTime);
          }}
          step="0.1"
          type="range"
          value={duration > 0 ? Math.min(time, duration) : seekPreview}
        />
        <span>{formatTime(duration)}</span>
      </div>

      {queueOpen && <ol className="music-player__queue" aria-label="Lista de faixas">
        {songs.map((song, index) => <li key={song.src}>
          <button className={index === current ? "is-current" : ""} type="button" onClick={() => { playOnLoadRef.current = playing; setCurrent(index); setTime(0); }}>
            <span>{String(index + 1).padStart(2, "0")}</span><span>{song.title}</span>{index === current && <span aria-label="Faixa atual">♪</span>}
          </button>
        </li>)}
      </ol>}
      </>}
    </aside>
  );
}
