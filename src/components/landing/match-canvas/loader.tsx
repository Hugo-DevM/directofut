"use client";

import dynamic from "next/dynamic";
import { MatchCanvasPlaceholder } from "./placeholder";

/** `next/dynamic` con ssr:false debe llamarse desde un componente de cliente. */
export const MatchCanvasLoader = dynamic(() => import("./canvas").then((m) => m.MatchCanvas), {
  ssr: false,
  loading: () => <MatchCanvasPlaceholder />,
});
