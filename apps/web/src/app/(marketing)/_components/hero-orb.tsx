"use client";

import dynamic from "next/dynamic";
import { useTheme } from "next-themes";

const GeometricOrb = dynamic(
  async () => {
    const { GeometricOrb: orb } = await import("./geometric-orb.tsx");

    return orb;
  },
  { ssr: false },
);

export const HeroOrb = () => {
  const { resolvedTheme } = useTheme();

  return <GeometricOrb baseColor={resolvedTheme === "dark" ? "#eeeeee" : "#0a0a0a"} />;
};
