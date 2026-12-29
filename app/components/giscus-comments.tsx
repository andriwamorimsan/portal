"use client";

import Giscus from "@giscus/react";

export default function GiscusComments() {
  return (
    <section
      aria-labelledby="comments-title"
      className="content-section comments-section"
      id="comentarios"
    >
      <div className="section-heading">
        <span className="section-kicker">06 / conversas</span>
        <h2 id="comments-title">comentários</h2>
        <p>Deixe seu recado e converse por aqui.</p>
      </div>

      <div className="comments-panel">
        <Giscus
          repo="andriwamorimsan/portal"
          repoId="R_kgDOWbQ54w"
          category="Show and tell"
          categoryId="DIC_kwDOWbQ5484DOsm_"
          mapping="pathname"
          strict="0"
          reactionsEnabled="1"
          emitMetadata="0"
          inputPosition="bottom"
          theme="catppuccin_mocha"
          lang="pt"
          loading="lazy"
        />
      </div>
    </section>
  );
}
