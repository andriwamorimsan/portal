"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  Bounds,
  Center,
  useAnimations,
  useCursor,
  useGLTF,
} from "@react-three/drei";
import type { Group } from "three";

const phrases = [
  "Oi! Bem-vindo à minha vitrine",
  "Eu sou kirby do 64",
  "Clica muito em mim não",
  "Aqui tem filmes, músicas e jogos que eu curto",
  "Valeu por passar por aqui, agora me deixa em paz",
  "Sério pode ir ver outra coisa!!!",
  "Tem mais nada pra fazer não, ouve Marina Sena",

];

const audioPaths = [
  "/audio/audio-1.mp3",
  "/audio/audio-2.mp3",
  "/audio/audio-3.mp3",
  "/audio/audio-4.mp3",
  "/audio/audio-5.mp3",
];

function ClownRat({
  onSelectPhrase,
  cursorPosition,
}: {
  onSelectPhrase: () => boolean;
  cursorPosition: { current: { x: number; y: number } };
}) {
  const modelRef = useRef<Group>(null);
  const inflationTime = useRef<number | null>(null);
  const { scene, animations } = useGLTF("/models/kirby_64__the_crystal_shards_-_kirby.glb");
  const { actions } = useAnimations(animations, modelRef);
  const [hovered, setHovered] = useState(false);
  useCursor(hovered);

  useFrame((_, delta) => {
    if (!modelRef.current) return;

    const easing = Math.min(delta * 5, 1);
    modelRef.current.rotation.y += (cursorPosition.current.x * 0.32 - modelRef.current.rotation.y) * easing;
    modelRef.current.rotation.x += (cursorPosition.current.y * 0.18 - modelRef.current.rotation.x) * easing;

    if (inflationTime.current !== null) {
      inflationTime.current += delta;
      if (inflationTime.current >= 2) {
        inflationTime.current = null;
        modelRef.current.scale.setScalar(1);
      } else {
        const inflation = Math.sin((inflationTime.current / 2) * Math.PI) * 0.22;
        modelRef.current.scale.setScalar(1 + inflation);
      }
    }
  });

  useEffect(() => {
    const action = actions[Object.keys(actions)[0]];
    action?.reset().fadeIn(0.3).play();

    return () => {
      action?.fadeOut(0.2);
    };
  }, [actions]);

  return (
    <group
      ref={modelRef}
      onClick={(event) => {
        event.stopPropagation();
        inflationTime.current = 0;
        onSelectPhrase();
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      <primitive object={scene} />
    </group>
  );
}

export default function CharacterShowcase() {
  const [phrase, setPhrase] = useState<string | null>(null);
  const cursorPosition = useRef({ x: 0, y: 0 });
  const phraseIndex = useRef(-1);
  const audioIndex = useRef(-1);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioLocked = useRef(false);
  const phraseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const selectPhrase = useCallback(() => {
    if (audioLocked.current) return false;

    const nextIndex = (phraseIndex.current + 1) % phrases.length;
    const nextPhrase = phrases[nextIndex];
    phraseIndex.current = nextIndex;
    setPhrase(nextPhrase);
    if (phraseTimer.current) clearTimeout(phraseTimer.current);
    phraseTimer.current = setTimeout(() => {
      setPhrase(null);
      phraseTimer.current = null;
    }, 10_000);

    audioLocked.current = true;
    audioIndex.current = (audioIndex.current + 1) % audioPaths.length;
    const player = new Audio(audioPaths[audioIndex.current]);
    audioRef.current = player;

    const unlock = () => {
      if (audioRef.current !== player) return;
      audioRef.current = null;
      audioLocked.current = false;
    };

    player.onended = unlock;
    player.onerror = unlock;
    void player.play().catch(unlock);

    return true;
  }, []);

  useEffect(() => {
    const updateCursor = (event: PointerEvent) => {
      cursorPosition.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      cursorPosition.current.y = (event.clientY / window.innerHeight) * 2 - 1;
    };
    const resetCursor = () => {
      cursorPosition.current.x = 0;
      cursorPosition.current.y = 0;
    };
    const resetWhenLeavingWindow = (event: PointerEvent) => {
      if (event.relatedTarget === null) resetCursor();
    };

    window.addEventListener("pointermove", updateCursor);
    window.addEventListener("pointerdown", updateCursor);
    window.addEventListener("pointerout", resetWhenLeavingWindow);
    window.addEventListener("blur", resetCursor);

    return () => {
      window.removeEventListener("pointermove", updateCursor);
      window.removeEventListener("pointerdown", updateCursor);
      window.removeEventListener("pointerout", resetWhenLeavingWindow);
      window.removeEventListener("blur", resetCursor);
    };
  }, []);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      if (phraseTimer.current) clearTimeout(phraseTimer.current);
    };
  }, []);

  return (
    <aside className="character-showcase" aria-label="Personagem 3D interativo">
      <div className="character-stage">
        <div className="character-stage__header">
          <span className="character-stage__label">KIRBY.3D</span>
          <span className="character-stage__sub-label">VISUALIZADOR 3D</span>
        </div>
        <div className="character-stage__viewer">
          <Canvas
            aria-label="Kirby em 3D. Acompanha o ponteiro. Clique para ouvir o próximo áudio e ver uma frase."
            camera={{ position: [0, 0, 4], fov: 34 }}
            dpr={[1, 1.5]}
            gl={{ alpha: true, antialias: true }}
          >
            <ambientLight intensity={1.6} />
            <directionalLight position={[3, 5, 4]} intensity={3.2} />
            <directionalLight position={[-4, 1, -3]} intensity={1.8} color="#72d8ff" />
            <Suspense fallback={null}>
              <Bounds fit clip observe margin={1.25}>
                <Center>
                  <ClownRat onSelectPhrase={selectPhrase} cursorPosition={cursorPosition} />
                </Center>
              </Bounds>
            </Suspense>
          </Canvas>
          {phrase && <p className="character-message" aria-live="polite" aria-atomic="true">{phrase}</p>}
        </div>
        {/*<div className="character-stage__footer">CLIQUE OU TOQUE NO HAMSTER</div>*/}
      </div>
    </aside>
  );
}
