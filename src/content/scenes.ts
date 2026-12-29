export type SceneRoute = "/" | "/about" | "/projects";

export interface Scene {
  image: string;
  focalPoint: string;
  video?: string;
}

export const scenes: Record<SceneRoute, Scene> = {
  "/": { image: "/media/lighthouse.webp", focalPoint: "71% center" },
  "/about": { image: "/media/rainier.webp", focalPoint: "85% center" },
  "/projects": { image: "/media/distant-iceberg.webp", focalPoint: "78% center" },
};
