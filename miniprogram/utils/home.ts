import { HomeBanner, HomeCategory } from "../types/home";

export function isHomeBanner(value: unknown): value is HomeBanner {
  if (!value || typeof value !== "object") {
    return false;
  }
  const atom = (value as HomeBanner).atom;
  return (
    !!atom &&
    typeof atom === "object" &&
    typeof atom.image === "string" &&
    !!atom.image.trim()
  );
}

export function isHomeCategory(value: unknown): value is HomeCategory {
  if (!value || typeof value !== "object") {
    return false;
  }
  const atom = (value as HomeCategory).atom;
  return (
    !!atom &&
    typeof atom === "object" &&
    typeof atom.name === "string" &&
    !!atom.name.trim() &&
    typeof atom.image === "string"
  );
}

