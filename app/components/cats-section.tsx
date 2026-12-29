"use client";

import Image from "next/image";
import { useRef, type PointerEvent as ReactPointerEvent } from "react";

const cats = [
  { src: "/photos/gato-claro.png", alt: "Gato claro de olhos azuis" },
  { src: "/photos/gato-preto.png", alt: "Gato preto olhando para a câmera" },
];

export default function CatsSection() {
  const buttonsRef = useRef<(HTMLAnchorElement | null)[]>([]);

  function attractButtons(event: ReactPointerEvent<HTMLElement>) {
    if (event.pointerType === "touch") return;

    buttonsRef.current.forEach((button) => {
      if (!button) return;

      const bounds = button.getBoundingClientRect();
      const previousX = Number(button.dataset.offsetX ?? 0);
      const previousY = Number(button.dataset.offsetY ?? 0);
      const centerX = bounds.left + bounds.width / 2 - previousX;
      const centerY = bounds.top + bounds.height / 2 - previousY;
      const deltaX = event.clientX - centerX;
      const deltaY = event.clientY - centerY;
      const distance = Math.hypot(deltaX, deltaY);

      if (distance < bounds.width * 0.55) {
        const offsetX = deltaX * 0.4;
        const offsetY = deltaY * 0.4;
        button.dataset.attracted = "true";
        button.dataset.offsetX = String(offsetX);
        button.dataset.offsetY = String(offsetY);
        button.style.transform = `translate3d(${offsetX}px, ${offsetY}px, 0) scale(1.15)`;
        button.style.zIndex = "1";
      } else {
        button.dataset.attracted = "false";
        button.dataset.offsetX = "0";
        button.dataset.offsetY = "0";
        button.style.transform = "translate3d(0, 0, 0) scale(1)";
        button.style.zIndex = "0";
      }
    });
  }

  function resetButtons() {
    buttonsRef.current.forEach((button) => {
      if (!button) return;
      button.dataset.attracted = "false";
      button.dataset.offsetX = "0";
      button.dataset.offsetY = "0";
      button.style.transform = "translate3d(0, 0, 0) scale(1)";
      button.style.zIndex = "0";
    });
  }

  return (
    <section
      aria-labelledby="cats-title"
      className="content-section cats-section"
      id="gatos"
      onPointerLeave={resetButtons}
      onPointerMove={attractButtons}
    >
      <div className="section-heading">
        <span className="section-kicker">05 / companhia</span>
        <h2 id="cats-title">meus gatos</h2>
        <p>O cinza é o Java e o Pretinho é o Gibbs </p>
      </div>

      <ul aria-label="Fotos dos meus gatos" className="cats-gallery">
        {cats.map((cat, index) => (
          <li key={cat.src}>
            <a
              aria-label={`Abrir foto: ${cat.alt}`}
              className={`cats-gallery__button cats-gallery__button--${index + 1}`}
              href={cat.src}
              ref={(element) => {
                buttonsRef.current[index] = element;
              }}
              rel="noreferrer"
              target="_blank"
            >
              <Image alt={cat.alt} height={200} src={cat.src} width={200} />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
