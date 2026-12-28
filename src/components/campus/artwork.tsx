import type { ReactNode } from "react";
import { ModelImage } from "./model-image";

const miniatureSizes = {
  bag: [544, 523],
  beacon: [566, 548],
  bridge: [589, 474],
  garden: [584, 454],
  hospital: [588, 436],
  school: [577, 495],
  scope: [567, 504],
  stage: [604, 463],
} as const;
export type MiniatureName = keyof typeof miniatureSizes;

// The smaller illustrations are already in the directory category artwork.
// Reuse these files for thumbnails and retain the full miniatures on larger screens.
const thumbnails: Readonly<Record<string, string>> = {
  bag: "internship",
  scope: "research",
  hospital: "program",
  "experience/guide": "mentorship",
  "experience/mic": "event",
  "experience/service": "volunteering",
};

function thumbnailSource(name: string, width: number) {
  if (!Object.hasOwn(thumbnails, name)) return;
  return `/model/guide/${thumbnails[name]}.webp 196w, /model/${name}.webp ${width}w`;
}

// Keep small objects near twice their rendered size on phones, even on a
// 3x screen. Larger compositions retain their full-size WebP fallback.
const compactArt = new Set([
  ...Object.keys(miniatureSizes),
  "letter",
  "guide",
  "mic",
  "service",
  "kit",
  "sponsor",
  "room-1",
  "room-2",
  "room-3",
  "room-4",
  "portfolio",
]);

function CompactArt({ name, children }: { name: string; children: ReactNode }) {
  const file = name.replace(/^experience\//, "");
  if (!compactArt.has(file)) return children;
  return (
    <picture className="contents">
      <source
        className="hidden"
        type="image/avif"
        media="(max-width: 699px)"
        srcSet={`/model/compact/${file}.avif`}
      />
      {children}
    </picture>
  );
}

export function Miniature({
  art,
  eager = false,
}: {
  art: MiniatureName;
  eager?: boolean;
}) {
  const [width, height] = miniatureSizes[art];
  return (
    <CompactArt name={art}>
      <ModelImage
        className="fp-miniature"
        src={`/model/${art}.webp`}
        srcSet={thumbnailSource(art, width)}
        sizes={
          eager
            ? "(max-width: 699px) 35vw, (max-width: 1200px) 39vw, 432px"
            : "(max-width: 699px) 110px, 235px"
        }
        alt=""
        width={width}
        height={height}
        fetchPriority={eager ? "high" : "low"}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
      />
    </CompactArt>
  );
}

export function ExperienceArt({
  name,
  eager = false,
}: {
  name: string;
  eager?: boolean;
}) {
  const wide = name.startsWith("room-") || name === "lab";
  return (
    <CompactArt name={name}>
      <ModelImage
        className="exp-art"
        src={`/model/experience/${name}.webp`}
        srcSet={thumbnailSource("experience/" + name, 434)}
        sizes="auto, 112px"
        fetchPriority={eager ? "high" : "low"}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        width={name === "lab" ? 908 : wide ? 768 : 434}
        height={name === "lab" ? 605 : wide ? 512 : 434}
        alt=""
      />
    </CompactArt>
  );
}

export function ObjectArt({ name }: { name: string }) {
  const [width, height] = Object.hasOwn(miniatureSizes, name)
    ? miniatureSizes[name as MiniatureName]
    : [434, 434];
  return (
    <CompactArt name={name}>
      <ModelImage
        className="gd-object"
        fetchPriority="low"
        src={`/model/${name}.webp`}
        loading="lazy"
        decoding="async"
        alt=""
        srcSet={thumbnailSource(name, width)}
        sizes="auto, 120px"
        width={width}
        height={height}
      />
    </CompactArt>
  );
}
const gardenSizes = {
  clinical: [760, 570, 400],
  research: [760, 570, 400],
  "service-day": [760, 570, 400],
  greenhouse: [1130, 753, 630],
  "chapter-book": [1320, 880, 740],
  welcome: [940, 470, 512],
  almanac: [2061, 763, 950],
} as const;
const modelSizes = {
  crossing: [1190, 397, 680],
  pavilion: [1600, 603, 805],
  portfolio: [968, 645, 583],
  postbox: [760, 570, 446],
  junction: [1430, 667, 740],
  notice: [890, 593, 500],
  "review-table": [890, 593, 500],
  induction: [890, 593, 500],
} as const;

type Illustration<T> = {
  name: T;
  sizes: string;
  alt?: string;
  eager?: boolean;
};
type IllustrationProps = Omit<Illustration<string>, "name"> & {
  path: string;
  className: string;
  dimensions: readonly [number, number, number];
};

function Illustration({
  path,
  dimensions,
  className,
  sizes,
  alt = "",
  eager = false,
}: IllustrationProps) {
  const [width, height, smallWidth] = dimensions;
  return (
    <ModelImage
      className={className}
      src={path + ".webp"}
      srcSet={`${path}-sm.webp ${smallWidth}w, ${path}.webp ${width}w`}
      alt={alt}
      sizes={sizes}
      width={width}
      height={height}
      fetchPriority={eager ? "high" : "low"}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
    />
  );
}

export function GardenArt({
  name,
  ...props
}: Illustration<keyof typeof gardenSizes>) {
  const image = (
    <Illustration
      {...props}
      path={"/model/garden/" + name}
      dimensions={gardenSizes[name]}
      className="gd-art"
    />
  );
  // The smaller book already provides about two physical pixels per CSS
  // pixel on phones. Avoid downloading the desktop panorama on 3x devices.
  if (name === "greenhouse")
    return (
      <picture>
        <source
          type="image/avif"
          media="(max-width: 430px)"
          srcSet="/model/compact/greenhouse.avif"
        />
        <source
          media="(max-width: 430px)"
          srcSet="/model/garden/greenhouse-sm.webp"
        />
        {image}
      </picture>
    );
  if (name === "chapter-book")
    return (
      <picture>
        <source
          type="image/avif"
          media="(max-width: 550px)"
          srcSet="/model/compact/chapter-book.avif"
        />
        <source
          media="(max-width: 480px)"
          srcSet="/model/garden/chapter-book-sm.webp"
        />
        {image}
      </picture>
    );
  return image;
}
export function SceneArt({
  name,
  ...props
}: Illustration<keyof typeof modelSizes>) {
  return (
    <CompactArt name={name}>
      <Illustration
        {...props}
        path={"/model/atelier/" + name}
        dimensions={modelSizes[name]}
        className={"at-model at-" + name}
      />
    </CompactArt>
  );
}
