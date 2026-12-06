import { readdir, readFile, mkdir, writeFile, unlink } from "node:fs/promises";
import { watch } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";

const supportedImage = /\.(jpe?g|png)$/i;
const rawImage = /\.(nef|nrw|cr2|cr3|arw|raf|dng)$/i;
const startMarker = "<!-- GALLERY_SLIDES_START -->";
const endMarker = "<!-- GALLERY_SLIDES_END -->";

function slugify(filename) {
  return path.parse(filename).name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function createVariants(filename, index, total, sourceDirectory, outputDirectory) {
  const sourcePath = path.join(sourceDirectory, filename);
  const slug = slugify(filename);
  const version = createHash("sha256").update(await readFile(sourcePath)).digest("hex").slice(0, 12);
  const variants = [];

  for (const width of [640, 1000]) {
    const output = `${slug}-${width}.webp`;
    const result = await sharp(sourcePath)
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 82, effort: 5 })
      .toFile(path.join(outputDirectory, output));
    variants.push({ output, width: result.width, height: result.height });
  }

  const small = variants[0];
  const large = variants[variants.length - 1];
  const alt = `Wedding photo ${index + 1} of ${total} from Pabitra and Asmita's photo collection.`;

  return `                <div class="photo-slide" role="group" aria-roledescription="slide" aria-label="${index + 1} of ${total}"><button class="moment" type="button" data-lightbox="assets/gallery/${large.output}?v=${version}" data-caption=""><img src="assets/gallery/${small.output}?v=${version}" srcset="assets/gallery/${small.output}?v=${version} ${small.width}w, assets/gallery/${large.output}?v=${version} ${large.width}w" sizes="(max-width: 600px) 72vw, (max-width: 900px) 42vw, 29vw" alt="${alt}" width="${small.width}" height="${small.height}" loading="lazy" decoding="async" /></button></div>`;
}

export async function buildPhotoGallery({ rootDirectory = path.dirname(path.dirname(fileURLToPath(import.meta.url))) } = {}) {
  const root = path.resolve(rootDirectory);
  const sourceDirectory = path.join(root, "photo_gallery");
  const outputDirectory = path.join(root, "assets", "gallery");
  const indexPath = path.join(root, "index.html");
  const entries = await readdir(sourceDirectory, { withFileTypes: true });
  const files = entries
    .filter(entry => entry.isFile() && supportedImage.test(entry.name))
    .map(entry => entry.name)
    .sort((left, right) => left.localeCompare(right, undefined, { numeric: true, sensitivity: "base" }));
  const rawFiles = entries.filter(entry => entry.isFile() && rawImage.test(entry.name)).map(entry => entry.name);

  if (rawFiles.length > 0) {
    console.warn(`Skipping camera RAW files (use their JPEG exports): ${rawFiles.join(", ")}`);
  }

  await mkdir(outputDirectory, { recursive: true });
  const slides = [];
  for (let index = 0; index < files.length; index += 1) {
    slides.push(await createVariants(files[index], index, files.length, sourceDirectory, outputDirectory));
  }

  const html = await readFile(indexPath, "utf8");
  const markerPattern = /<!-- GALLERY_SLIDES_START -->[\s\S]*?<!-- GALLERY_SLIDES_END -->/g;
  const matches = html.match(markerPattern) || [];
  if (matches.length !== 1) {
    throw new Error("Expected exactly one gallery slide marker block in index.html.");
  }

  const slideContent = slides.length
    ? slides.join("\n")
    : '<p class="gallery-empty">Photos will be added soon.</p>';
  const slideBlock = `${startMarker}\n${slideContent}\n                ${endMarker}`;
  const updatedHtml = html.replace(markerPattern, slideBlock).replace(
    /<span class="gallery-status" aria-live="off">[^<]*<\/span>/,
    `<span class="gallery-status" aria-live="off">${files.length ? `Photos 1-${Math.min(3, files.length)} of ${files.length}` : "No photos yet"}</span>`
  );
  await writeFile(indexPath, updatedHtml, "utf8");
  console.log(`Built ${files.length} photo slides from ${sourceDirectory}.`);

  const expectedOutputs = new Set(files.flatMap(filename => {
    const slug = slugify(filename);
    return [640, 1000].map(width => `${slug}-${width}.webp`);
  }));
  const outputEntries = await readdir(outputDirectory, { withFileTypes: true });
  for (const entry of outputEntries) {
    if (entry.isFile() && /.+-(?:640|1000)\.webp$/i.test(entry.name) && !expectedOutputs.has(entry.name)) {
      await unlink(path.join(outputDirectory, entry.name));
    }
  }
}

export function watchPhotoGallery({ rootDirectory = path.dirname(path.dirname(fileURLToPath(import.meta.url))), debounceMs = 800 } = {}) {
  const sourceDirectory = path.join(path.resolve(rootDirectory), "photo_gallery");
  let timer;
  let buildQueue = Promise.resolve();
  const watcher = watch(sourceDirectory, (eventType, filename) => {
    if (filename && !supportedImage.test(filename.toString()) && !rawImage.test(filename.toString())) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      buildQueue = buildQueue
        .then(() => buildPhotoGallery({ rootDirectory }))
        .catch(error => console.error(`Could not update the photo gallery: ${error.message}`));
    }, debounceMs);
  });
  watcher.on("error", error => console.error(`Photo gallery watcher failed: ${error.message}`));
  return () => {
    clearTimeout(timer);
    watcher.close();
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  buildPhotoGallery().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}
