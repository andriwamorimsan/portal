"use client";

import { useRef, useState, type ChangeEvent, type FormEvent, type PointerEvent } from "react";
import Image from "next/image";

type Entry = { id: string; title: string; link: string; date: string; rating?: string; poster?: string; review?: string };
type Props = { entries: Entry[]; initialUsername: string };
const backgrounds = ["#17251d", "#222323", "#5b1f32", "#15364a", "#d5c6a7", "#e5e0d4"];

export default function LetterboxdStudio({ entries: initialEntries, initialUsername }: Props) {
  const [entries, setEntries] = useState(initialEntries);
  const [selectedId, setSelectedId] = useState(initialEntries[0]?.id ?? "");
  const [profileInput, setProfileInput] = useState(initialUsername);
  const [loadedUsername, setLoadedUsername] = useState(initialUsername);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [background, setBackground] = useState(backgrounds[0]);
  const [backgroundImage, setBackgroundImage] = useState<string | null>(null);
  const [backgroundZoom, setBackgroundZoom] = useState(100);
  const [backgroundMaxZoom, setBackgroundMaxZoom] = useState(200);
  const [backgroundPosition, setBackgroundPosition] = useState({ x: 50, y: 50 });
  const [activeLayer, setActiveLayer] = useState<"review" | "background">("review");
  const [titleColor, setTitleColor] = useState("#ffffff");
  const [position, setPosition] = useState({ x: 50, y: 50 });
  const [size, setSize] = useState(66);
  const [exporting, setExporting] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const entry = entries.find((item) => item.id === selectedId);

  async function loadProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const username = profileInput.trim().replace(/^@/, "").toLowerCase();
    if (!username) {
      setProfileError("Digite um nome de perfil do Letterboxd.");
      return;
    }
    setProfileLoading(true);
    setProfileError("");
    try {
      const response = await fetch(`/api/letterboxd/entries?username=${encodeURIComponent(username)}`);
      const result = await response.json() as { username?: string; entries?: Entry[]; error?: string };
      if (!response.ok || !result.entries?.length) throw new Error(result.error || "Não consegui carregar esse perfil.");
      setEntries(result.entries);
      setSelectedId(result.entries[0].id);
      setLoadedUsername(result.username || username);
      setProfileInput(result.username || username);
    } catch (error) {
      setProfileError(error instanceof Error ? error.message : "Não consegui carregar esse perfil.");
    } finally {
      setProfileLoading(false);
    }
  }

  function onBackgroundFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const imageSrc = String(reader.result);
      setBackgroundImage(imageSrc);
      setBackgroundZoom(100);
      setBackgroundPosition({ x: 50, y: 50 });
      setActiveLayer("background");
      const image = document.createElement("img");
      image.onload = () => {
        const fitScale = Math.min(1080 / image.naturalWidth, 1920 / image.naturalHeight);
        const fittedHeight = image.naturalHeight * fitScale;
        setBackgroundMaxZoom(Math.max(100, Math.ceil((1920 / fittedHeight) * 100)));
      };
      image.src = imageSrc;
    };
    reader.readAsDataURL(file);
  }

  function moveCard(event: PointerEvent<HTMLDivElement>) {
    if (event.buttons !== 1 || !stageRef.current) return;
    const bounds = stageRef.current.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width) * 100;
    const y = ((event.clientY - bounds.top) / bounds.height) * 100;
    if (activeLayer === "background" && backgroundImage) {
      setBackgroundPosition({ x: Math.max(0, Math.min(100, x)), y: Math.max(0, Math.min(100, y)) });
      return;
    }
    setPosition({
      x: Math.max(8, Math.min(92, x)),
      y: Math.max(8, Math.min(92, y)),
    });
  }

  async function exportImage() {
    if (!entry || !stageRef.current) return;
    setExporting(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1920;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (backgroundImage) {
        const bg = await loadImage(backgroundImage);
        const containScale = Math.min(canvas.width / bg.width, canvas.height / bg.height);
        const w = bg.width * containScale * (backgroundZoom / 100);
        const h = bg.height * containScale * (backgroundZoom / 100);
        const centerX = (backgroundPosition.x / 100) * canvas.width;
        const centerY = (backgroundPosition.y / 100) * canvas.height;
        ctx.drawImage(bg, centerX - w / 2, centerY - h / 2, w, h);
      } else {
        const shade = ctx.createLinearGradient(0, 0, 1080, 1920);
        shade.addColorStop(0, "rgba(0,0,0,.08)"); shade.addColorStop(1, "rgba(0,0,0,.48)");
        ctx.fillStyle = shade; ctx.fillRect(0, 0, 1080, 1920);
      }

      const stage = stageRef.current;
      const posterElement = stage.querySelector<HTMLElement>(".lb-preview-poster-wrap");
      const titleElement = stage.querySelector<HTMLElement>(".lb-preview-card h3");
      const starsElement = stage.querySelector<HTMLElement>(".lb-preview-stars");
      if (!posterElement || !titleElement || !starsElement) return;
      const stageRect = stage.getBoundingClientRect();
      const scale = canvas.width / stageRect.width;
      const posterRect = posterElement.getBoundingClientRect();
      const posterLeft = (posterRect.left - stageRect.left) * scale;
      const posterTop = (posterRect.top - stageRect.top) * scale;
      const cardWidth = posterRect.width * scale;
      const posterHeight = posterRect.height * scale;
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,.36)"; ctx.shadowBlur = 32 * scale; ctx.shadowOffsetY = 16 * scale;
      roundedRect(ctx, posterLeft, posterTop, cardWidth, posterHeight, 16 * scale); ctx.fillStyle = "#f1eee7"; ctx.fill();
      ctx.restore();
      if (entry.poster) {
        try {
          const poster = await loadImage(posterSource(entry.poster));
          ctx.save(); roundedRect(ctx, posterLeft, posterTop, cardWidth, posterHeight, 16 * scale); ctx.clip();
          const posterScale = Math.max(cardWidth / poster.width, posterHeight / poster.height);
          const w = poster.width * posterScale; const h = poster.height * posterScale;
          ctx.drawImage(poster, posterLeft + (cardWidth - w) / 2, posterTop + (posterHeight - h) / 2, w, h); ctx.restore();
        } catch {
          ctx.fillStyle = "#c9c6bc"; roundedRect(ctx, posterLeft, posterTop, cardWidth, posterHeight, 16 * scale); ctx.fill();
        }
      } else {
        ctx.fillStyle = "#c9c6bc"; roundedRect(ctx, posterLeft, posterTop, cardWidth, posterHeight, 16 * scale); ctx.fill();
      }
      const titleRect = titleElement.getBoundingClientRect();
      const titleStyle = getComputedStyle(titleElement);
      ctx.fillStyle = titleColor;
      ctx.font = `900 ${Number.parseFloat(titleStyle.fontSize) * scale}px ${titleStyle.fontFamily}`;
      ctx.textAlign = "center"; ctx.textBaseline = "top";
      const titleLineHeight = (Number.parseFloat(titleStyle.lineHeight) || Number.parseFloat(titleStyle.fontSize) * 1.1) * scale;
      const titleLines = Math.max(1, Math.ceil((titleRect.height * scale) / titleLineHeight));
      wrapText(ctx, entry.title, (titleRect.left - stageRect.left + titleRect.width / 2) * scale, (titleRect.top - stageRect.top) * scale, titleRect.width * scale, titleLineHeight, titleLines);
      const starsRect = starsElement.getBoundingClientRect();
      const starsStyle = getComputedStyle(starsElement);
      const stars = "★".repeat(Math.max(0, Math.min(5, Math.round(Number(entry.rating) || 0))));
      if (stars) {
        ctx.fillStyle = starsStyle.color; ctx.font = `700 ${Number.parseFloat(starsStyle.fontSize) * scale}px Arial`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(stars, (starsRect.left - stageRect.left + starsRect.width / 2) * scale, (starsRect.top - stageRect.top + starsRect.height / 2) * scale);
      }
      ctx.textAlign = "start"; ctx.textBaseline = "alphabetic";
      const anchor = document.createElement("a");
      anchor.download = `letterboxd-story-${entry.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "review"}.png`;
      anchor.href = canvas.toDataURL("image/png"); anchor.click();
    } catch {
      window.alert("Não consegui exportar a imagem. Tente remover a imagem de fundo ou escolher outra capa.");
    } finally { setExporting(false); }
  }

  return <section className="lb-studio">
    <header className="lb-studio__heading">
      <span className="lb-studio__eyebrow">LETTERBOXD / STORY MAKER</span>
      <h1>Seu review,<br /><em>do seu jeito.</em></h1>
      <p>Monte uma arte vertical e compartilhe sua opinião sobre o filme.</p>
    </header>
    <div className="lb-studio__workspace">
      <aside className="lb-studio__controls">
        <section className="lb-tool-block">
          <div className="lb-tool-title"><span>01</span><h2>Perfil e review</h2></div>
          <form className="lb-profile-form" onSubmit={loadProfile}>
            <label htmlFor="lb-profile-name">Perfil do Letterboxd</label>
            <div className="lb-profile-form__row">
              <span>@</span>
              <input id="lb-profile-name" autoComplete="off" spellCheck={false} value={profileInput} onChange={(event) => setProfileInput(event.target.value)} aria-label="Nome do perfil Letterboxd" />
              <button type="submit" disabled={profileLoading}>{profileLoading ? "carregando…" : "carregar"}</button>
            </div>
            <small>perfil carregado: @{loadedUsername}</small>
            {profileError && <p className="lb-profile-form__error" role="alert">{profileError}</p>}
          </form>
          <h3 className="lb-review-list-heading">Escolha um review</h3>
          <div className="lb-review-list">
            {entries.length ? entries.map((item) => <button key={item.id} className={`lb-review-option${item.id === selectedId ? " is-selected" : ""}`} onClick={() => setSelectedId(item.id)}>
              {item.poster ? <Image src={posterSource(item.poster)} alt="" width={43} height={56} unoptimized /> : <span className="lb-review-option__placeholder">▧</span>}
              <span><strong>{item.title}</strong><small>{item.rating ? `★ ${item.rating} / 5` : "Sem nota"}</small></span><b>↗</b>
            </button>) : <p className="lb-studio__empty">Não consegui carregar os reviews agora. Tente novamente mais tarde.</p>}
          </div>
        </section>
        <section className="lb-tool-block">
          <div className="lb-tool-title"><span>02</span><h2>Fundo</h2></div>
          <div className="lb-background-options">{backgrounds.map((color) => <button key={color} className={`lb-color-swatch${background === color && !backgroundImage ? " is-active" : ""}`} style={{ background: color }} onClick={() => { setBackground(color); setBackgroundImage(null); setActiveLayer("review"); }} aria-label={`Fundo ${color}`} />)}
            <label className="lb-upload-background">＋ <span>Enviar imagem</span><input type="file" accept="image/*" onChange={onBackgroundFile} /></label>
          </div>
          {backgroundImage && <button className="lb-remove-background" onClick={() => { setBackgroundImage(null); setActiveLayer("review"); }}>remover imagem ×</button>}
          {backgroundImage && <div className="lb-background-zoom">
            <div className="lb-tool-title"><span>↕</span><h2>Zoom do fundo</h2><output>{backgroundZoom}%</output></div>
            <input aria-label="Zoom da imagem de fundo" type="range" min="70" max={backgroundMaxZoom} value={Math.min(backgroundZoom, backgroundMaxZoom)} onChange={(event) => setBackgroundZoom(Number(event.target.value))} />
            <button className="lb-remove-background" onClick={() => { setBackgroundZoom(100); setBackgroundPosition({ x: 50, y: 50 }); }}>redefinir enquadramento</button>
          </div>}
        </section>
        <section className="lb-tool-block lb-size-control">
          <div className="lb-tool-title"><span>03</span><h2>Tamanho do review</h2><output>{size}%</output></div>
          <input aria-label="Tamanho do review" type="range" min="35" max="86" value={size} onChange={(event) => setSize(Number(event.target.value))} />
          <p>Arraste o review na prévia para posicionar.</p>
        </section>
        <section className="lb-tool-block">
          <div className="lb-tool-title"><span>04</span><h2>Cor do título</h2></div>
          <label className="lb-title-color-control">
            <input aria-label="Cor do título do filme" type="color" value={titleColor} onChange={(event) => setTitleColor(event.target.value)} />
            <span>{titleColor.toUpperCase()}</span>
            <button type="button" onClick={() => setTitleColor("#ffffff")}>branco padrão</button>
          </label>
        </section>
        <button className="lb-export-button" disabled={!entry || exporting} onClick={exportImage}>{exporting ? "preparando imagem…" : "baixar imagem PNG  ↗"}</button>
      </aside>
      <section className="lb-preview-column" aria-label="Prévia da arte">
        <div className="lb-preview-heading"><span>PRÉVIA</span><span>1080 × 1920 · 9:16</span></div>
        <div className="lb-preview-layer-controls">
          <button className={activeLayer === "review" ? "is-active" : ""} onClick={() => setActiveLayer("review")}>mover review</button>
          <button className={activeLayer === "background" ? "is-active" : ""} disabled={!backgroundImage} onClick={() => setActiveLayer("background")}>mover fundo</button>
        </div>
        <div className="lb-preview-frame" ref={stageRef} onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); moveCard(event); }} onPointerMove={moveCard} style={{ backgroundColor: background }}>
          <div className="lb-preview-background" style={{ left: `${backgroundPosition.x}%`, top: `${backgroundPosition.y}%`, backgroundImage: backgroundImage ? `url("${backgroundImage}")` : "radial-gradient(ellipse at 50% 30%, rgba(255,255,255,.09), transparent 50%), linear-gradient(155deg, transparent, rgba(0,0,0,.48))", backgroundSize: backgroundImage ? "contain" : "cover", backgroundRepeat: "no-repeat", transform: `translate(-50%, -50%) scale(${backgroundImage ? backgroundZoom / 100 : 1})` }} />
          {entry && <div className="lb-preview-card" style={{ left: `${position.x}%`, top: `${position.y}%`, width: `${size}%` }}>
            <div className="lb-preview-poster-wrap">
              {entry.poster ? <Image className="lb-preview-poster" src={posterSource(entry.poster)} alt={`Pôster de ${entry.title}`} width={480} height={720} unoptimized draggable={false} /> : <div className="lb-preview-poster lb-preview-poster--empty">sem pôster</div>}
            </div>
            <h3 style={{ color: titleColor }}>{entry.title}</h3>
            <div className="lb-preview-stars">{"★".repeat(Math.max(0, Math.min(5, Math.round(Number(entry.rating) || 0))))}</div>
          </div>}
          <span className="lb-preview-guide">9:16</span>
        </div>
        <p className="lb-preview-hint">↕ {activeLayer === "background" && backgroundImage ? "arraste para reposicionar o fundo" : "arraste para mover o review"}</p>
      </section>
    </div>
  </section>;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = document.createElement("img");
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("image load failed"));
    image.src = src;
  });
}

function posterSource(src: string) {
  return `/api/letterboxd/poster?url=${encodeURIComponent(src)}`;
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  ctx.beginPath(); ctx.roundRect(x, y, width, height, radius);
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number, maxLines: number) {
  const words = text.split(/\s+/);
  let line = "";
  let lineCount = 0;

  for (const originalWord of words) {
    let word = originalWord;
    while (word) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width <= maxWidth) {
        line = next;
        break;
      }
      if (line) {
        ctx.fillText(line, x, y + lineCount * lineHeight);
        lineCount++;
        line = "";
        if (lineCount >= maxLines) return;
        continue;
      }

      const characters = Array.from(word);
      let chunk = "";
      let characterCount = 0;
      while (characterCount < characters.length) {
        const nextChunk = chunk + characters[characterCount];
        if (chunk && ctx.measureText(nextChunk).width > maxWidth) break;
        chunk = nextChunk;
        characterCount++;
        if (ctx.measureText(chunk).width > maxWidth) break;
      }
      line = chunk;
      word = characters.slice(characterCount).join("");
      if (word) {
        ctx.fillText(line, x, y + lineCount * lineHeight);
        lineCount++;
        line = "";
        if (lineCount >= maxLines) return;
      }
    }
  }
  if (lineCount < maxLines && line) ctx.fillText(line, x, y + lineCount * lineHeight);
}
