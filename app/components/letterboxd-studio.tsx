"use client";

import { useRef, useState, type ChangeEvent, type FormEvent, type PointerEvent } from "react";
import Image from "next/image";

type TmdbImage = { path: string; width: number; height: number };
type Entry = { id: string; title: string; link: string; date: string; rating?: string; poster?: string; logo?: TmdbImage; review?: string };
type Props = { entries: Entry[]; initialUsername: string };
type TmdbMedia = { id: number; mediaType: "movie" | "tv"; title: string; year: string; posterPath?: string; posters: string[]; backdrops: TmdbImage[]; logos: TmdbImage[] };
type GoogleFont = { family: string; category: string };
const backgrounds = ["#17251d", "#222323", "#5b1f32", "#15364a", "#d5c6a7", "#e5e0d4"];
const googleFontLoads = new Map<string, Promise<void>>();

export default function LetterboxdStudio({ entries: initialEntries, initialUsername }: Props) {
  const [entries, setEntries] = useState(initialEntries);
  const [selectedId, setSelectedId] = useState(initialEntries[0]?.id ?? "");
  const [selectionMode, setSelectionMode] = useState<"letterboxd" | "tmdb">("letterboxd");
  const [selectedTmdbEntry, setSelectedTmdbEntry] = useState<Entry | null>(null);
  const [profileInput, setProfileInput] = useState(initialUsername);
  const [loadedUsername, setLoadedUsername] = useState(initialUsername);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [tmdbSearchQuery, setTmdbSearchQuery] = useState("");
  const [tmdbSearchResults, setTmdbSearchResults] = useState<TmdbMedia[]>([]);
  const [tmdbSearchLoading, setTmdbSearchLoading] = useState(false);
  const [tmdbSearchError, setTmdbSearchError] = useState("");
  const [tmdbSearchSubmitted, setTmdbSearchSubmitted] = useState(false);
  const [manualHearts, setManualHearts] = useState(0);
  const [showLogText, setShowLogText] = useState(false);
  const [background, setBackground] = useState(backgrounds[0]);
  const [backgroundImage, setBackgroundImage] = useState<string | null>(null);
  const [backgroundZoom, setBackgroundZoom] = useState(100);
  const [backgroundMaxZoom, setBackgroundMaxZoom] = useState(200);
  const [backgroundFitSize, setBackgroundFitSize] = useState<{ width: number; height: number } | null>(null);
  const [backgroundPosition, setBackgroundPosition] = useState({ x: 50, y: 50 });
  const [activeLayer, setActiveLayer] = useState<"review" | "background">("review");
  const [titleColor, setTitleColor] = useState("#ffffff");
  const [titleFontFamily, setTitleFontFamily] = useState("");
  const [titleFontLoading, setTitleFontLoading] = useState(false);
  const [titleFontError, setTitleFontError] = useState("");
  const [logFontFamily, setLogFontFamily] = useState("");
  const [logFontLoading, setLogFontLoading] = useState(false);
  const [logFontError, setLogFontError] = useState("");
  const [fontPickerOpen, setFontPickerOpen] = useState(false);
  const [fontPickerTarget, setFontPickerTarget] = useState<"title" | "log">("title");
  const [googleFonts, setGoogleFonts] = useState<GoogleFont[]>([]);
  const [googleFontsLoading, setGoogleFontsLoading] = useState(false);
  const [googleFontsError, setGoogleFontsError] = useState("");
  const [fontSearch, setFontSearch] = useState("");
  const [ratingColor, setRatingColor] = useState("#198b4d");
  const [position, setPosition] = useState({ x: 50, y: 50 });
  const [size, setSize] = useState(66);
  const [exporting, setExporting] = useState(false);
  const [imagePickerType, setImagePickerType] = useState<"poster" | "background" | "logo" | null>(null);
  const [tmdbMedia, setTmdbMedia] = useState<TmdbMedia[]>([]);
  const [tmdbLoading, setTmdbLoading] = useState(false);
  const [tmdbError, setTmdbError] = useState("");
  const stageRef = useRef<HTMLDivElement>(null);
  const backgroundPointerRef = useRef<{ x: number; y: number } | null>(null);
  const entry = selectionMode === "tmdb" ? selectedTmdbEntry : entries.find((item) => item.id === selectedId);
  const rating = getRatingStars(entry?.rating);
  const showLogInPreview = selectionMode === "letterboxd" && showLogText && Boolean(entry?.review);

  function updateSelectedEntry(update: (item: Entry) => Entry) {
    if (selectionMode === "tmdb") {
      setSelectedTmdbEntry((current) => current ? update(current) : current);
      return;
    }
    setEntries((currentEntries) => currentEntries.map((item) => item.id === selectedId ? update(item) : item));
  }

  async function openImagePicker(type: "poster" | "background" | "logo") {
    if (!entry) return;
    setImagePickerType(type);
    setTmdbMedia([]);
    setTmdbError("");
    setTmdbLoading(true);
    try {
      const response = await fetch(`/api/tmdb/images?query=${encodeURIComponent(entry.title)}`);
      const result = await response.json() as { media?: TmdbMedia[]; error?: string };
      if (!response.ok) throw new Error(result.error || "Não consegui buscar imagens no TMDB.");
      setTmdbMedia(result.media ?? []);
    } catch (error) {
      setTmdbError(error instanceof Error ? error.message : "Não consegui buscar imagens no TMDB.");
    } finally {
      setTmdbLoading(false);
    }
  }

  async function openFontPicker(target: "title" | "log") {
    setFontPickerTarget(target);
    setFontPickerOpen(true);
    setFontSearch("");
    setGoogleFontsError("");
    if (googleFonts.length || googleFontsLoading) return;

    setGoogleFontsLoading(true);
    try {
      const response = await fetch("/api/google-fonts");
      const result = await response.json() as { fonts?: GoogleFont[]; error?: string };
      if (!response.ok) throw new Error(result.error || "Não consegui carregar as fontes.");
      setGoogleFonts(result.fonts ?? []);
    } catch (error) {
      setGoogleFontsError(error instanceof Error ? error.message : "Não consegui carregar as fontes.");
    } finally {
      setGoogleFontsLoading(false);
    }
  }

  function selectGoogleFont(fontFamily: string) {
    const target = fontPickerTarget;
    if (target === "title") {
      setTitleFontFamily(fontFamily);
      setTitleFontError("");
      setTitleFontLoading(true);
    } else {
      setLogFontFamily(fontFamily);
      setLogFontError("");
      setLogFontLoading(true);
    }
    setFontPickerOpen(false);
    void loadGoogleFont(fontFamily, target === "title" ? 900 : 400)
      .catch(() => {
        if (target === "title") setTitleFontError(`Não consegui carregar a fonte ${fontFamily}.`);
        else setLogFontError(`Não consegui carregar a fonte ${fontFamily}.`);
      })
      .finally(() => {
        setTitleFontLoading(false);
        setLogFontLoading(false);
      });
  }

  function applyBackgroundImage(imageSrc: string) {
    setBackgroundImage(imageSrc);
    setBackgroundZoom(100);
    setBackgroundFitSize(null);
    setBackgroundPosition({ x: 50, y: 50 });
    setActiveLayer("background");
    const image = document.createElement("img");
    image.onload = () => {
      const fitScale = Math.min(1080 / image.naturalWidth, 1920 / image.naturalHeight);
      const fittedWidth = image.naturalWidth * fitScale;
      const fittedHeight = image.naturalHeight * fitScale;
      const coverZoom = Math.max(100, (1080 / fittedWidth) * 100, (1920 / fittedHeight) * 100);
      setBackgroundFitSize({ width: fittedWidth, height: fittedHeight });
      setBackgroundMaxZoom(Math.ceil(coverZoom * 1.3));
    };
    image.src = imageSrc;
  }

  function selectTmdbImage(image: TmdbImage) {
    if (imagePickerType === "poster") {
      updateSelectedEntry((item) => ({ ...item, poster: `https://image.tmdb.org/t/p/w500${image.path}` }));
    } else if (imagePickerType === "background") {
      applyBackgroundImage(tmdbImageSource(image.path, "original"));
    } else if (imagePickerType === "logo") {
      updateSelectedEntry((item) => ({ ...item, logo: image }));
    }
    setImagePickerType(null);
  }

  async function searchTmdb(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = tmdbSearchQuery.trim();
    setTmdbSearchSubmitted(true);
    setTmdbSearchError("");
    setTmdbSearchResults([]);
    if (!query) {
      setTmdbSearchError("Digite o nome de um filme ou série.");
      return;
    }

    setTmdbSearchLoading(true);
    try {
      const response = await fetch(`/api/tmdb/images?query=${encodeURIComponent(query)}`);
      const result = await response.json() as { media?: TmdbMedia[]; error?: string };
      if (!response.ok) throw new Error(result.error || "Não consegui buscar no TMDB.");
      setTmdbSearchResults(result.media ?? []);
    } catch (error) {
      setTmdbSearchError(error instanceof Error ? error.message : "Não consegui buscar no TMDB.");
    } finally {
      setTmdbSearchLoading(false);
    }
  }

  function selectTmdbMedia(media: TmdbMedia) {
    const year = media.year;
    setSelectedTmdbEntry({
      id: `tmdb-${media.mediaType}-${media.id}`,
      title: media.title,
      link: `https://www.themoviedb.org/${media.mediaType}/${media.id}`,
      date: year,
      poster: media.posterPath ? `https://image.tmdb.org/t/p/w500${media.posterPath}` : undefined,
    });
    setManualHearts(0);
  }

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
      setShowLogText(false);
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
      applyBackgroundImage(String(reader.result));
    };
    reader.readAsDataURL(file);
  }

  function updateBackgroundZoom(zoom: number) {
    setBackgroundZoom(zoom);
    if (!backgroundFitSize) return;

    const limits = getBackgroundPositionLimits(backgroundFitSize, zoom);
    setBackgroundPosition((current) => ({
      x: Math.max(limits.minX, Math.min(limits.maxX, current.x)),
      y: Math.max(limits.minY, Math.min(limits.maxY, current.y)),
    }));
  }

  function moveCard(event: PointerEvent<HTMLDivElement>) {
    if (event.buttons !== 1 || !stageRef.current) return;
    const bounds = stageRef.current.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width) * 100;
    const y = ((event.clientY - bounds.top) / bounds.height) * 100;
    if (activeLayer === "background" && backgroundImage) {
      const previousPointer = backgroundPointerRef.current;
      backgroundPointerRef.current = { x: event.clientX, y: event.clientY };
      if (!previousPointer || !backgroundFitSize) return;

      const limits = getBackgroundPositionLimits(backgroundFitSize, backgroundZoom);
      const deltaX = ((event.clientX - previousPointer.x) / bounds.width) * 100;
      const deltaY = ((event.clientY - previousPointer.y) / bounds.height) * 100;
      setBackgroundPosition((current) => ({
        x: Math.max(limits.minX, Math.min(limits.maxX, current.x + deltaX)),
        y: Math.max(limits.minY, Math.min(limits.maxY, current.y + deltaY)),
      }));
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
      const titleLogoElement = stage.querySelector<HTMLImageElement>(".lb-preview-logo");
      const starsElement = stage.querySelector<HTMLElement>(".lb-preview-stars");
      const logElement = stage.querySelector<HTMLElement>(".lb-preview-log");
      if (!posterElement || (!titleElement && !titleLogoElement) || !starsElement) return;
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
      if (entry.logo && titleLogoElement) {
        const logo = await loadImage(tmdbImageSource(entry.logo.path, "original"));
        const logoRect = titleLogoElement.getBoundingClientRect();
        ctx.drawImage(
          logo,
          (logoRect.left - stageRect.left) * scale,
          (logoRect.top - stageRect.top) * scale,
          logoRect.width * scale,
          logoRect.height * scale,
        );
      } else if (titleElement) {
        const titleRect = titleElement.getBoundingClientRect();
        const titleStyle = getComputedStyle(titleElement);
        ctx.fillStyle = titleColor;
        ctx.font = `900 ${Number.parseFloat(titleStyle.fontSize) * scale}px ${titleStyle.fontFamily}`;
        ctx.textAlign = "center"; ctx.textBaseline = "top";
        const titleLineHeight = (Number.parseFloat(titleStyle.lineHeight) || Number.parseFloat(titleStyle.fontSize) * 1.1) * scale;
        const titleLines = Math.max(1, Math.ceil((titleRect.height * scale) / titleLineHeight));
        wrapText(ctx, entry.title, (titleRect.left - stageRect.left + titleRect.width / 2) * scale, (titleRect.top - stageRect.top) * scale, titleRect.width * scale, titleLineHeight, titleLines);
      }
      const starsStyle = getComputedStyle(starsElement);
      const stars = starsElement.querySelectorAll<HTMLElement>(".lb-preview-star");
      const halfStar = starsElement.querySelector<HTMLElement>(".lb-preview-half-star");
      const hearts = starsElement.querySelectorAll<HTMLElement>(".lb-preview-heart");
      if (hearts.length) {
        ctx.fillStyle = starsStyle.color;
        ctx.font = `700 ${Number.parseFloat(starsStyle.fontSize) * scale}px Arial`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        for (const heart of hearts) {
          const heartRect = heart.getBoundingClientRect();
          ctx.fillText(
            "♥",
            (heartRect.left - stageRect.left + heartRect.width / 2) * scale,
            (heartRect.top - stageRect.top + heartRect.height / 2) * scale,
          );
        }
      } else if (stars.length || halfStar) {
        ctx.fillStyle = starsStyle.color; ctx.font = `700 ${Number.parseFloat(starsStyle.fontSize) * scale}px Arial`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        for (const star of stars) {
          const starRect = star.getBoundingClientRect();
          ctx.fillText(
            "★",
            (starRect.left - stageRect.left + starRect.width / 2) * scale,
            (starRect.top - stageRect.top + starRect.height / 2) * scale,
          );
        }
        if (halfStar) {
          const halfStarRect = halfStar.getBoundingClientRect();
          const halfStarStyle = getComputedStyle(halfStar);
          ctx.font = `700 ${Number.parseFloat(halfStarStyle.fontSize) * scale}px Arial`;
          ctx.fillText(
            "½",
            (halfStarRect.left - stageRect.left + halfStarRect.width / 2) * scale,
            (halfStarRect.top - stageRect.top + halfStarRect.height / 2) * scale,
          );
        }
      }
      if (logElement && entry.review) {
        const logRect = logElement.getBoundingClientRect();
        const logStyle = getComputedStyle(logElement);
        const fontSize = Number.parseFloat(logStyle.fontSize) * scale;
        const lineHeight = (Number.parseFloat(logStyle.lineHeight) || Number.parseFloat(logStyle.fontSize) * 1.35) * scale;
        const maxLines = Math.max(1, Math.ceil((logRect.height * scale) / lineHeight));
        ctx.fillStyle = logStyle.color;
        ctx.font = `${logStyle.fontWeight} ${fontSize}px ${logStyle.fontFamily}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        wrapText(
          ctx,
          entry.review,
          (logRect.left - stageRect.left + logRect.width / 2) * scale,
          (logRect.top - stageRect.top) * scale,
          logRect.width * scale,
          lineHeight,
          maxLines,
        );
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
      <p>Monte uma arte vertical e compartilhe sua opinião sobre filmes e séries.</p>
    </header>
    <div className="lb-studio__workspace">
      <aside className="lb-studio__controls">
        <section className="lb-tool-block">
          <div className="lb-tool-title lb-selection-heading">
            <span>01</span><h2>Perfil e review</h2>
            <fieldset className="lb-mode-switch" aria-label="Origem da seleção">
              <label><input type="radio" name="lb-selection-mode" checked={selectionMode === "letterboxd"} onChange={() => setSelectionMode("letterboxd")} />Letterboxd</label>
              <label><input type="radio" name="lb-selection-mode" checked={selectionMode === "tmdb"} onChange={() => setSelectionMode("tmdb")} />TMDB</label>
            </fieldset>
          </div>
          {selectionMode === "letterboxd" ? <>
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
              {entries.length ? entries.map((item) => <button type="button" key={item.id} className={`lb-review-option${item.id === selectedId ? " is-selected" : ""}`} onClick={() => { setSelectedId(item.id); setShowLogText(false); }}>
                {item.poster ? <Image src={posterSource(item.poster)} alt="" width={43} height={56} unoptimized /> : <span className="lb-review-option__placeholder">▧</span>}
                <span><strong>{item.title}</strong><small>{item.rating ? `★ ${item.rating} / 5` : "Sem nota"}</small></span><b>↗</b>
              </button>) : <p className="lb-studio__empty">Não consegui carregar os reviews agora. Tente novamente mais tarde.</p>}
            </div>
          </> : <>
            <form className="lb-profile-form" onSubmit={searchTmdb}>
              <label htmlFor="lb-tmdb-search">Buscar filme ou série no TMDB</label>
              <div className="lb-profile-form__row">
                <input id="lb-tmdb-search" autoComplete="off" value={tmdbSearchQuery} onChange={(event) => setTmdbSearchQuery(event.target.value)} placeholder="Nome do filme ou série" aria-label="Buscar filme ou série no TMDB" />
                <button type="submit" disabled={tmdbSearchLoading}>{tmdbSearchLoading ? "buscando…" : "buscar"}</button>
              </div>
              {tmdbSearchError && <p className="lb-profile-form__error" role="alert">{tmdbSearchError}</p>}
            </form>
            {tmdbSearchLoading && <p className="lb-studio__empty">Buscando filmes e séries…</p>}
            {tmdbSearchResults.length > 0 && <div className="lb-review-list" aria-label="Resultados da busca no TMDB">
              {tmdbSearchResults.map((media) => <button type="button" key={`${media.mediaType}-${media.id}`} className={`lb-review-option${selectedTmdbEntry?.id === `tmdb-${media.mediaType}-${media.id}` ? " is-selected" : ""}`} onClick={() => selectTmdbMedia(media)}>
                {media.posterPath ? <Image src={tmdbImageSource(media.posterPath, "w185")} alt="" width={43} height={56} unoptimized /> : <span className="lb-review-option__placeholder">▧</span>}
                <span><strong>{media.title}</strong><small>{media.mediaType === "tv" ? "Série" : "Filme"}{media.year ? ` · ${media.year}` : ""}</small></span><b>↗</b>
              </button>)}
            </div>}
            {tmdbSearchSubmitted && !tmdbSearchLoading && !tmdbSearchError && tmdbSearchResults.length === 0 && <p className="lb-studio__empty">Nenhum filme ou série encontrado no TMDB.</p>}
          </>}
          {entry && <div className="lb-review-image-actions">
            <button type="button" className="lb-image-picker-trigger" onClick={() => void openImagePicker("poster")}>mudar pôster</button>
            <button type="button" className="lb-image-picker-trigger" onClick={() => void openImagePicker("logo")}>{entry.logo ? "mudar logo" : "adicionar logo"}</button>
            {entry.logo && <button type="button" className="lb-image-picker-trigger" onClick={() => updateSelectedEntry((item) => ({ ...item, logo: undefined }))}>usar título em texto</button>}
            {selectionMode === "letterboxd" && entry.review && <button type="button" className="lb-image-picker-trigger" aria-pressed={showLogText} onClick={() => setShowLogText((shown) => !shown)}>{showLogText ? "ocultar texto do log" : "mostrar texto do log"}</button>}
            {showLogText && selectionMode === "letterboxd" && entry.review && <button type="button" className="lb-image-picker-trigger lb-font-picker-trigger" onClick={() => void openFontPicker("log")} disabled={titleFontLoading || logFontLoading}>
              {logFontLoading ? "carregando fonte…" : logFontFamily || "fonte do texto"}
            </button>}
          </div>}
          {showLogText && selectionMode === "letterboxd" && logFontError && <p className="lb-profile-form__error" role="alert">{logFontError}</p>}
          {selectionMode === "tmdb" && entry && <fieldset className="lb-heart-picker">
            <legend>Adicionar corações</legend>
            <div className="lb-heart-picker__options" role="group" aria-label="Quantidade de corações">
              {[1, 2, 3, 4, 5].map((count) => <button type="button" style={{ color: ratingColor }} aria-pressed={manualHearts === count} aria-label={`${count} ${count === 1 ? "coração" : "corações"}`} key={count} onClick={() => setManualHearts(count)}>{count <= manualHearts ? "♥" : "♡"}</button>)}
              <button type="button" className="lb-heart-picker__clear" onClick={() => setManualHearts(0)} disabled={manualHearts === 0}>limpar</button>
            </div>
          </fieldset>}
        </section>
        <section className="lb-tool-block">
          <div className="lb-tool-title"><span>02</span><h2>Fundo</h2></div>
          <div className="lb-background-options">          {backgrounds.map((color) => <button key={color} className={`lb-color-swatch${background === color && !backgroundImage ? " is-active" : ""}`} style={{ background: color }} onClick={() => { setBackground(color); setBackgroundImage(null); setBackgroundFitSize(null); setActiveLayer("review"); }} aria-label={`Fundo ${color}`} />)}
            <label className="lb-upload-background">＋ <span>Enviar imagem</span><input type="file" accept="image/*" onChange={onBackgroundFile} /></label>
            <button type="button" className="lb-image-picker-trigger lb-image-picker-trigger--background" onClick={() => void openImagePicker("background")}>escolher do TMDB</button>
          </div>
          {backgroundImage && <button className="lb-remove-background" onClick={() => { setBackgroundImage(null); setBackgroundFitSize(null); setActiveLayer("review"); }}>remover imagem ×</button>}
          {backgroundImage && <div className="lb-background-zoom">
            <div className="lb-tool-title"><span>↕</span><h2>Zoom do fundo</h2><output>{backgroundZoom}%</output></div>
            <input aria-label="Zoom da imagem de fundo" type="range" min="70" max={backgroundMaxZoom} value={Math.min(backgroundZoom, backgroundMaxZoom)} onChange={(event) => updateBackgroundZoom(Number(event.target.value))} />
            <button className="lb-remove-background" onClick={() => { setBackgroundZoom(100); setBackgroundPosition({ x: 50, y: 50 }); }}>redefinir enquadramento</button>
          </div>}
        </section>
        <section className="lb-tool-block lb-size-control">
          <div className="lb-tool-title"><span>03</span><h2>Tamanho do review</h2><output>{size}%</output></div>
          <input aria-label="Tamanho do review" type="range" min="35" max="86" value={size} onChange={(event) => setSize(Number(event.target.value))} />
          <p>Arraste o review na prévia para posicionar.</p>
        </section>
        {!entry?.logo && <section className="lb-tool-block">
          <div className="lb-tool-title"><span>04</span><h2>Cor do título</h2></div>
          <div className="lb-title-customization">
            <label className="lb-title-color-control">
              <input aria-label="Cor do título do filme" type="color" value={titleColor} onChange={(event) => setTitleColor(event.target.value)} />
              <span>{titleColor.toUpperCase()}</span>
              <button type="button" onClick={() => setTitleColor("#ffffff")}>branco padrão</button>
            </label>
            <button type="button" className="lb-image-picker-trigger lb-font-picker-trigger" onClick={() => void openFontPicker("title")} disabled={titleFontLoading || logFontLoading}>
              {titleFontLoading ? "carregando fonte…" : titleFontFamily || "Google Fonts"}
            </button>
          </div>
          {titleFontError && <p className="lb-profile-form__error" role="alert">{titleFontError}</p>}
        </section>}
        <section className="lb-tool-block">
          <div className="lb-tool-title"><span>{entry?.logo ? "04" : "05"}</span><h2>{selectionMode === "tmdb" ? "Cor dos corações" : "Cor da avaliação"}</h2></div>
          <label className="lb-title-color-control">
            <input aria-label={selectionMode === "tmdb" ? "Cor dos corações" : "Cor das estrelas da avaliação"} type="color" value={ratingColor} onChange={(event) => setRatingColor(event.target.value)} />
            <span>{ratingColor.toUpperCase()}</span>
            <button type="button" onClick={() => setRatingColor("#198b4d")}>verde padrão</button>
          </label>
        </section>
        <button className="lb-export-button" disabled={!entry || exporting || titleFontLoading || logFontLoading} onClick={exportImage}>{exporting ? "preparando imagem…" : titleFontLoading || logFontLoading ? "carregando fonte…" : "baixar imagem PNG  ↗"}</button>
      </aside>
      <section className="lb-preview-column" aria-label="Prévia da arte">
        <div className="lb-preview-heading"><span>PRÉVIA</span><span>1080 × 1920 · 9:16</span></div>
        <div className="lb-preview-layer-controls">
          <button className={activeLayer === "review" ? "is-active" : ""} onClick={() => setActiveLayer("review")}>mover review</button>
          <button className={activeLayer === "background" ? "is-active" : ""} disabled={!backgroundImage} onClick={() => setActiveLayer("background")}>mover fundo</button>
        </div>
        <div className="lb-preview-frame" ref={stageRef} onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); backgroundPointerRef.current = activeLayer === "background" ? { x: event.clientX, y: event.clientY } : null; moveCard(event); }} onPointerMove={moveCard} onPointerUp={() => { backgroundPointerRef.current = null; }} onPointerCancel={() => { backgroundPointerRef.current = null; }} style={{ backgroundColor: background }}>
          <div className="lb-preview-background" style={{ left: `${backgroundPosition.x}%`, top: `${backgroundPosition.y}%`, backgroundImage: backgroundImage ? `url("${backgroundImage}")` : "radial-gradient(ellipse at 50% 30%, rgba(255,255,255,.09), transparent 50%), linear-gradient(155deg, transparent, rgba(0,0,0,.48))", backgroundSize: backgroundImage ? "contain" : "cover", backgroundRepeat: "no-repeat", transform: `translate(-50%, -50%) scale(${backgroundImage ? backgroundZoom / 100 : 1})` }} />
          {entry && <div className="lb-preview-card" style={{ left: `${position.x}%`, top: `${position.y}%`, width: `${size}%` }}>
            <div className="lb-preview-poster-wrap">
              {entry.poster ? <Image className="lb-preview-poster" src={posterSource(entry.poster)} alt={`Pôster de ${entry.title}`} width={480} height={720} unoptimized draggable={false} /> : <div className="lb-preview-poster lb-preview-poster--empty">sem pôster</div>}
            </div>
            <div className="lb-preview-info">
              {entry.logo
                ? <Image className="lb-preview-logo" src={tmdbImageSource(entry.logo.path, "original")} alt={`Logo de ${entry.title}`} width={entry.logo.width || 500} height={entry.logo.height || 200} unoptimized draggable={false} />
                : <h3 style={{ color: titleColor, fontFamily: titleFontFamily ? `"${titleFontFamily}", sans-serif` : undefined }}>{entry.title}</h3>}
              <div className="lb-preview-stars" style={{ color: ratingColor }} role="img" aria-label={selectionMode === "tmdb" ? `${manualHearts} ${manualHearts === 1 ? "coração" : "corações"}` : `${rating.value} de 5 estrelas`}>
                {selectionMode === "tmdb"
                  ? Array.from({ length: manualHearts }, (_, index) => <span className="lb-preview-heart" key={index} aria-hidden="true">♥</span>)
                  : <>
                    {Array.from({ length: rating.fullStars }, (_, index) => <span className="lb-preview-star" key={index} aria-hidden="true">★</span>)}
                    {rating.hasHalfStar && <span className="lb-preview-half-star" aria-hidden="true">½</span>}
                  </>}
              </div>
              {showLogInPreview && entry.review && <p className="lb-preview-log" style={{ fontFamily: logFontFamily ? `"${logFontFamily}", sans-serif` : undefined }}>{entry.review}</p>}
            </div>
          </div>}
          <span className="lb-preview-guide">9:16</span>
        </div>
        <p className="lb-preview-hint">↕ {activeLayer === "background" && backgroundImage ? "arraste para reposicionar o fundo" : "arraste para mover o review"}</p>
      </section>
    </div>
    {imagePickerType && <div className="lb-image-picker-overlay" onKeyDown={(event) => { if (event.key === "Escape") setImagePickerType(null); }} onMouseDown={(event) => { if (event.target === event.currentTarget) setImagePickerType(null); }}>
      <section className="lb-image-picker" role="dialog" aria-modal="true" aria-labelledby="lb-image-picker-title">
        <header className="lb-image-picker__header">
          <div><span>THE MOVIE DATABASE</span><h2 id="lb-image-picker-title">{imagePickerType === "poster" ? "Escolha um pôster" : imagePickerType === "logo" ? "Escolha uma logo" : "Escolha um fundo"}</h2><p>{entry?.title}</p></div>
          <button type="button" autoFocus onClick={() => setImagePickerType(null)} aria-label="Fechar">×</button>
        </header>
        {tmdbLoading ? <p className="lb-image-picker__message">buscando imagens…</p>
          : tmdbError ? <p className="lb-image-picker__message lb-image-picker__message--error" role="alert">{tmdbError}</p>
            : tmdbMedia.length ? <div className="lb-image-picker__results">
              {tmdbMedia.map((media) => {
                const images = imagePickerType === "poster"
                  ? media.posters.map((path) => ({ path, width: 0, height: 0 }))
                  : imagePickerType === "logo" ? media.logos : media.backdrops;
                const imageSize = imagePickerType === "poster" ? "w185" : imagePickerType === "logo" ? "w500" : "w780";
                return <section className="lb-image-picker__movie" key={`${media.mediaType}-${media.id}`}>
                  <h3>{media.title}{media.year ? ` · ${media.year}` : ""}</h3>
                  {images.length ? <div className={`lb-image-picker__grid${imagePickerType === "background" ? " lb-image-picker__grid--background" : imagePickerType === "logo" ? " lb-image-picker__grid--logo" : ""}`}>
                    {images.map((image) => <button type="button" className="lb-image-picker__option" key={image.path} onClick={() => selectTmdbImage(image)} aria-label={`Selecionar imagem de ${media.title}`}>
                      <Image src={tmdbImageSource(image.path, imageSize)} alt="" width={imagePickerType === "poster" ? 185 : imagePickerType === "logo" ? image.width || 500 : 780} height={imagePickerType === "poster" ? 278 : imagePickerType === "logo" ? image.height || 200 : 439} unoptimized loading="lazy" />
                      <span>{image.width && image.height ? `${image.width} × ${image.height} · usar imagem` : "usar imagem"}</span>
                    </button>)}
                  </div> : <p className="lb-image-picker__empty">Nenhuma imagem encontrada para esta mídia.</p>}
                </section>;
              })}
            </div> : <p className="lb-image-picker__message">Nenhum filme ou imagem encontrado para esse título.</p>}
        <footer className="lb-image-picker__attribution">
          Este produto usa a API do TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.
        </footer>
      </section>
    </div>}
    {fontPickerOpen && <div className="lb-image-picker-overlay" onKeyDown={(event) => { if (event.key === "Escape") setFontPickerOpen(false); }} onMouseDown={(event) => { if (event.target === event.currentTarget) setFontPickerOpen(false); }}>
      <section className="lb-image-picker lb-google-font-picker" role="dialog" aria-modal="true" aria-labelledby="lb-font-picker-title">
        <header className="lb-image-picker__header">
          <div><span>GOOGLE FONTS</span><h2 id="lb-font-picker-title">{fontPickerTarget === "title" ? "Escolha a fonte do título" : "Escolha a fonte do texto do log"}</h2><p>{(fontPickerTarget === "title" ? titleFontFamily : logFontFamily) || "A fonte escolhida será usada na prévia e no PNG."}</p></div>
          <button type="button" autoFocus onClick={() => setFontPickerOpen(false)} aria-label="Fechar">×</button>
        </header>
        <div className="lb-font-picker__toolbar">
          <input type="search" aria-label="Buscar fontes" placeholder="Buscar fonte…" value={fontSearch} onChange={(event) => setFontSearch(event.target.value)} />
          <button type="button" onClick={() => {
            if (fontPickerTarget === "title") {
              setTitleFontFamily("");
              setTitleFontError("");
            } else {
              setLogFontFamily("");
              setLogFontError("");
            }
            setFontPickerOpen(false);
          }}>fonte padrão</button>
        </div>
        {googleFontsLoading ? <p className="lb-image-picker__message">carregando fontes…</p>
          : googleFontsError ? <p className="lb-image-picker__message lb-image-picker__message--error" role="alert">{googleFontsError}</p>
            : <div className="lb-font-picker__list">
              {googleFonts.filter((font) => font.family.toLowerCase().includes(fontSearch.trim().toLowerCase())).map((font) => <button type="button" className={font.family === (fontPickerTarget === "title" ? titleFontFamily : logFontFamily) ? "is-selected" : ""} key={font.family} onClick={() => selectGoogleFont(font.family)}>
                <span>{font.family}</span><small>{font.category}</small>
              </button>)}
              {!googleFonts.some((font) => font.family.toLowerCase().includes(fontSearch.trim().toLowerCase())) && <p className="lb-image-picker__message">{googleFonts.length ? "Nenhuma fonte corresponde à busca." : "Nenhuma fonte encontrada."}</p>}
            </div>}
        <footer className="lb-image-picker__attribution">Fontes fornecidas pelo Google Fonts.</footer>
      </section>
    </div>}
  </section>;
}

function loadGoogleFont(family: string, weight: 400 | 900): Promise<void> {
  let stylesheetLoad = googleFontLoads.get(family);
  if (!stylesheetLoad) {
    const query = new URLSearchParams({ family, display: "swap" });
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?${query.toString()}`;
    link.dataset.googleFontFamily = family;
    stylesheetLoad = new Promise<void>((resolve, reject) => {
      link.onload = () => resolve();
      link.onerror = () => {
        link.remove();
        reject(new Error("Google Font stylesheet failed to load."));
      };
    });
    googleFontLoads.set(family, stylesheetLoad);
    void stylesheetLoad.catch(() => googleFontLoads.delete(family));
    document.head.append(link);
  }

  const escapedFamily = family.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  return stylesheetLoad.then(async () => {
    await document.fonts.load(`${weight} 16px "${escapedFamily}"`);
  });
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
  if (src.startsWith("https://image.tmdb.org/t/p/")) {
    try {
      return tmdbImageSource(new URL(src).pathname.replace(/^\/t\/p\/(?:w185|w342|w500|w780|original)/, ""), "w500");
    } catch {
      return "";
    }
  }
  return `/api/letterboxd/poster?url=${encodeURIComponent(src)}`;
}

function tmdbImageSource(path: string, size: "w185" | "w342" | "w500" | "w780" | "original") {
  const imagePath = path.startsWith("/t/p/") ? path.replace(/^\/t\/p\/(?:w185|w342|w500|w780|original)/, "") : path;
  return `/api/tmdb/image?path=${encodeURIComponent(`/t/p/${size}${imagePath}`)}`;
}

function getBackgroundPositionLimits(fitSize: { width: number; height: number }, zoom: number) {
  const horizontalOverflow = Math.max(0, ((fitSize.width * zoom / 100 / 1080) - 1) * 50);
  const verticalOverflow = Math.max(0, ((fitSize.height * zoom / 100 / 1920) - 1) * 50);
  return {
    minX: 50 - horizontalOverflow,
    maxX: 50 + horizontalOverflow,
    minY: 50 - verticalOverflow,
    maxY: 50 + verticalOverflow,
  };
}

function getRatingStars(rating?: string) {
  const value = Number(rating);
  const boundedRating = Number.isFinite(value) ? Math.max(0, Math.min(5, value)) : 0;
  const roundedRating = Math.round(boundedRating * 2) / 2;
  return {
    value: roundedRating,
    fullStars: Math.floor(roundedRating),
    hasHalfStar: roundedRating % 1 === 0.5,
  };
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
