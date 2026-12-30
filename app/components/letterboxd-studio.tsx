"use client";

import { useRef, useState, type ChangeEvent, type PointerEvent } from "react";
import Image from "next/image";

type Entry = { id: string; title: string; link: string; date: string; rating?: string; poster?: string; review?: string };
type Props = { entries: Entry[] };
const backgrounds = ["#17251d", "#222323", "#5b1f32", "#15364a", "#d5c6a7", "#e5e0d4"];

export default function LetterboxdStudio({ entries }: Props) {
  const [selectedId, setSelectedId] = useState(entries[0]?.id ?? "");
  const [background, setBackground] = useState(backgrounds[0]);
  const [backgroundImage, setBackgroundImage] = useState<string | null>(null);
  const [avatarImage, setAvatarImage] = useState<string | null>(null);
  const [titleColor, setTitleColor] = useState("#ffffff");
  const [position, setPosition] = useState({ x: 50, y: 50 });
  const [size, setSize] = useState(66);
  const [exporting, setExporting] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const entry = entries.find((item) => item.id === selectedId);

  function onBackgroundFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setBackgroundImage(String(reader.result));
    reader.readAsDataURL(file);
  }

  function onAvatarFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setAvatarImage(String(reader.result));
    reader.readAsDataURL(file);
  }

  function moveCard(event: PointerEvent<HTMLDivElement>) {
    if (event.buttons !== 1 || !stageRef.current) return;
    const bounds = stageRef.current.getBoundingClientRect();
    setPosition({
      x: Math.max(8, Math.min(92, ((event.clientX - bounds.left) / bounds.width) * 100)),
      y: Math.max(8, Math.min(92, ((event.clientY - bounds.top) / bounds.height) * 100)),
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
        const scale = Math.max(canvas.width / bg.width, canvas.height / bg.height);
        const w = bg.width * scale;
        const h = bg.height * scale;
        ctx.drawImage(bg, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
      } else {
        const shade = ctx.createLinearGradient(0, 0, 1080, 1920);
        shade.addColorStop(0, "rgba(0,0,0,.08)"); shade.addColorStop(1, "rgba(0,0,0,.48)");
        ctx.fillStyle = shade; ctx.fillRect(0, 0, 1080, 1920);
      }

      const cardWidth = (size / 100) * canvas.width;
      const posterHeight = cardWidth * 1.5;
      const avatarSize = cardWidth * 0.25;
      const groupHeight = posterHeight + cardWidth * 0.38;
      const left = (position.x / 100) * canvas.width - cardWidth / 2;
      const top = (position.y / 100) * canvas.height - groupHeight / 2;
      const posterTop = top + avatarSize * 0.38;
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,.36)"; ctx.shadowBlur = 32; ctx.shadowOffsetY = 20;
      roundedRect(ctx, left, posterTop, cardWidth, posterHeight, 28); ctx.fillStyle = "#f1eee7"; ctx.fill();
      ctx.restore();
      if (entry.poster) {
        try {
          const poster = await loadImage(posterSource(entry.poster));
          ctx.save(); roundedRect(ctx, left, posterTop, cardWidth, posterHeight, 28); ctx.clip();
          const scale = Math.max(cardWidth / poster.width, posterHeight / poster.height);
          const w = poster.width * scale; const h = poster.height * scale;
          ctx.drawImage(poster, left + (cardWidth - w) / 2, posterTop + (posterHeight - h) / 2, w, h); ctx.restore();
        } catch {
          ctx.fillStyle = "#c9c6bc"; roundedRect(ctx, left, posterTop, cardWidth, posterHeight, 28); ctx.fill();
        }
      } else {
        ctx.fillStyle = "#c9c6bc"; roundedRect(ctx, left, posterTop, cardWidth, posterHeight, 28); ctx.fill();
      }
      const avatarX = (position.x / 100) * canvas.width - avatarSize / 2;
      const avatarY = posterTop - avatarSize / 2;
      ctx.save(); ctx.beginPath(); ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2); ctx.clip();
      if (avatarImage) {
        const avatar = await loadImage(avatarImage);
        const scale = Math.max(avatarSize / avatar.width, avatarSize / avatar.height);
        const w = avatar.width * scale; const h = avatar.height * scale;
        ctx.drawImage(avatar, avatarX + (avatarSize - w) / 2, avatarY + (avatarSize - h) / 2, w, h);
      } else {
        ctx.fillStyle = "#1e7544"; ctx.fillRect(avatarX, avatarY, avatarSize, avatarSize);
        ctx.fillStyle = "#fff"; ctx.font = `700 ${avatarSize * 0.56}px Arial`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("A", avatarX + avatarSize / 2, avatarY + avatarSize / 2);
      }
      ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2); ctx.lineWidth = 8; ctx.strokeStyle = "#f1eee7"; ctx.stroke(); ctx.restore();
      const titleTop = posterTop + posterHeight + cardWidth * 0.105;
      ctx.fillStyle = titleColor; ctx.font = `900 ${cardWidth * 0.082}px Arial`; ctx.textAlign = "center";
      wrapText(ctx, entry.title, left + cardWidth / 2, titleTop, cardWidth, cardWidth * 0.09, 2);
      const ratingTop = titleTop + cardWidth * 0.22;
      const stars = "★".repeat(Math.max(0, Math.min(5, Math.round(Number(entry.rating) || 0))));
      if (stars) { ctx.fillStyle = "#21854a"; ctx.font = `700 ${cardWidth * 0.085}px Arial`; ctx.fillText(stars, (position.x / 100) * canvas.width, ratingTop); }
      ctx.textAlign = "start";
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
          <div className="lb-tool-title"><span>01</span><h2>Escolha um review</h2></div>
          <div className="lb-review-list">
            {entries.length ? entries.map((item) => <button key={item.id} className={`lb-review-option${item.id === selectedId ? " is-selected" : ""}`} onClick={() => setSelectedId(item.id)}>
              {item.poster ? <Image src={posterSource(item.poster)} alt="" width={43} height={56} unoptimized /> : <span className="lb-review-option__placeholder">▧</span>}
              <span><strong>{item.title}</strong><small>{item.rating ? `★ ${item.rating} / 5` : "Sem nota"}</small></span><b>↗</b>
            </button>) : <p className="lb-studio__empty">Não consegui carregar os reviews agora. Tente novamente mais tarde.</p>}
          </div>
        </section>
        <section className="lb-tool-block">
          <div className="lb-tool-title"><span>02</span><h2>Foto do perfil</h2></div>
          <label className="lb-upload-background">＋ <span>{avatarImage ? "Trocar foto" : "Enviar foto circular"}<input type="file" accept="image/*" onChange={onAvatarFile} /></span></label>
          {avatarImage && <button className="lb-remove-background" onClick={() => setAvatarImage(null)}>usar inicial A ×</button>}
          <p className="lb-size-control__hint">A foto fica circular sobre a borda da capa.</p>
        </section>
        <section className="lb-tool-block">
          <div className="lb-tool-title"><span>03</span><h2>Fundo</h2></div>
          <div className="lb-background-options">{backgrounds.map((color) => <button key={color} className={`lb-color-swatch${background === color && !backgroundImage ? " is-active" : ""}`} style={{ background: color }} onClick={() => { setBackground(color); setBackgroundImage(null); }} aria-label={`Fundo ${color}`} />)}
            <label className="lb-upload-background">＋ <span>Enviar imagem</span><input type="file" accept="image/*" onChange={onBackgroundFile} /></label>
          </div>
          {backgroundImage && <button className="lb-remove-background" onClick={() => setBackgroundImage(null)}>remover imagem ×</button>}
        </section>
        <section className="lb-tool-block lb-size-control">
          <div className="lb-tool-title"><span>04</span><h2>Tamanho do review</h2><output>{size}%</output></div>
          <input aria-label="Tamanho do review" type="range" min="35" max="86" value={size} onChange={(event) => setSize(Number(event.target.value))} />
          <p>Arraste o review na prévia para posicionar.</p>
        </section>
        <section className="lb-tool-block">
          <div className="lb-tool-title"><span>05</span><h2>Cor do título</h2></div>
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
        <div className="lb-preview-frame" ref={stageRef} onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); moveCard(event); }} onPointerMove={moveCard} style={{ backgroundColor: background, backgroundImage: backgroundImage ? `url("${backgroundImage}")` : "radial-gradient(ellipse at 50% 30%, rgba(255,255,255,.09), transparent 50%), linear-gradient(155deg, transparent, rgba(0,0,0,.48))" }}>
          {entry && <div className="lb-preview-card" style={{ left: `${position.x}%`, top: `${position.y}%`, width: `${size}%` }}>
            <div className="lb-preview-poster-wrap">
              {entry.poster ? <Image className="lb-preview-poster" src={posterSource(entry.poster)} alt={`Pôster de ${entry.title}`} width={480} height={720} unoptimized draggable={false} /> : <div className="lb-preview-poster lb-preview-poster--empty">sem pôster</div>}
              <span className="lb-preview-avatar">{avatarImage ? <Image src={avatarImage} alt="Foto do perfil" width={120} height={120} unoptimized draggable={false} /> : "A"}</span>
            </div>
            <h3 style={{ color: titleColor }}>{entry.title}</h3>
            <div className="lb-preview-stars">{"★".repeat(Math.max(0, Math.min(5, Math.round(Number(entry.rating) || 0))))}</div>
          </div>}
          <span className="lb-preview-guide">9:16</span>
        </div>
        <p className="lb-preview-hint">↕ clique e arraste para mover</p>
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
  const words = text.split(/\s+/); let line = ""; let lineCount = 0;
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      ctx.fillText(line, x, y + lineCount * lineHeight); lineCount++; line = word;
      if (lineCount >= maxLines) break;
    } else line = next;
  }
  if (lineCount < maxLines && line) ctx.fillText(lineCount === maxLines - 1 && words.length > 0 && ctx.measureText(line).width > maxWidth ? `${line.slice(0, 45)}…` : line, x, y + lineCount * lineHeight);
}
