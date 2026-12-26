// One painted cover (front or back) as a flat picture, for the web library. `npm run lib:covers` renders them all.
import React, { useEffect, useRef, useState } from "react";
import { cancelRender, continueRender, delayRender } from "remotion";
import { z } from "zod";
import { BOOKS, BOOK_IDS } from "../config/books";
import { loadFonts } from "../lib/fonts";
import { loadArtwork } from "../paint/covers";

export const libCoverSchema = z.object({ id: z.enum(BOOK_IDS), side: z.enum(["front", "back"]) });
export type LibCoverProps = z.infer<typeof libCoverSchema>;
export const defaultLibCoverProps: LibCoverProps = { id: "mini-me", side: "front" };

export const LibCover: React.FC<LibCoverProps> = ({ id, side }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const [handle] = useState(() => delayRender(`Library cover ${id} ${side}`));

  useEffect(() => {
    void loadFonts();
    loadArtwork(id).then((art) => {
      const canvas = ref.current;
      const ctx = canvas?.getContext("2d");
      if (!canvas || !ctx) return cancelRender(new Error("no 2D context"));
      // cloth colour, then what is printed on it, then the foil
      ctx.fillStyle = BOOKS[id].colors.cloth;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const layers = art.layers[side];
      ctx.drawImage(layers.color, 0, 0, canvas.width, canvas.height);
      ctx.drawImage(layers.foil, 0, 0, canvas.width, canvas.height);
      continueRender(handle);
    }, cancelRender);
  }, [id, side, handle]);

  return <canvas ref={ref} width={880} height={1320} />;
};
