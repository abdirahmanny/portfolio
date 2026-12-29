import { site } from "./site";

export interface ProjectContent {
  name: string;
  description: string;
  motivation: string;
  features: readonly string[];
  technologies: readonly string[];
  links: { repository: string; live?: string; evaluation?: string };
  media?: readonly { src: string; alt: string; caption: string; width: number; height: number }[];
}

export const projects: Record<string, ProjectContent> = {
  meridian: {
    name: "Meridian — Aviation Disruption Simulator",
    description: "Delay a flight, follow the ripple effects across a route map, and compare the original schedule with a recovery plan.",
    motivation: "I wanted to see when swapping aircraft could keep one late arrival from delaying the rest of the day’s flights.",
    features: [
      "I modeled how delays spread across 111 flights at 23 airports by tracking the location and minimum turnaround time of 27 aircraft.",
      "I used beam search to reassign aircraft. Across 729 synthetic scenarios, the recovery plans reduced total departure delay by 7.23% compared with fixed assignments.",
    ],
    technologies: ["Python", "FastAPI", "Next.js", "TypeScript", "React", "Docker", "GitHub Actions"],
    links: {
      repository: `${site.socialLinks.github}/Meridian`,
      live: "https://meridianlive.vercel.app/",
    },
  },
  atlas: {
    name: "Atlas — Exoplanet Explorer",
    description: "Explore NASA’s exoplanet catalog, compare planets with Earth, and see how the rankings change as you adjust the weight of each measurement.",
    motivation: "I wanted to know whether the same planets would stand out if I gave more weight to temperature than to size.",
    features: [
      "I built a PostgreSQL pipeline to screen 6,488 planets by radius and incoming starlight. The 39 matches share some traits with Earth, but those alone can't establish habitability.",
      "I compared K-means and DBSCAN on 5,775 planets and used principal component analysis to visualize how they cluster.",
    ],
    technologies: ["Python", "Pandas", "NumPy", "scikit-learn", "PostgreSQL", "FastAPI", "Next.js", "TypeScript"],
    links: {
      repository: `${site.socialLinks.github}/nasa-exoplanet-analysis/tree/atlas-v2`,
      live: "https://atlas-hanad-s.vercel.app/",
    },
  },
  cipher: {
    name: "Cipher — Document Intelligence",
    description: "Ask questions across regulatory PDFs, trace answers to the source pages, and flag missing fields or conflicting dates for review.",
    motivation: "After working with scanned documents during my Pfizer externship, I wanted reviewers to be able to check every answer against the original page.",
    features: [
      "I built a pipeline that extracts text directly from PDFs, runs OCR on pages with missing text, and checks each answer’s citations against the source.",
      "I tested retrieval on 105 synthetic documents. For the 140 answerable questions in the held-out set, adding keyword search to vector search raised Recall@5 from 57.5% to 100%.",
    ],
    technologies: ["Python", "FastAPI", "PostgreSQL", "pgvector", "LlamaIndex", "Tesseract", "Next.js", "Docker"],
    links: {
      repository: `${site.socialLinks.github}/cipher`,
      evaluation: `${site.socialLinks.github}/cipher/blob/main/EVALUATION.md`,
    },
  },
};
