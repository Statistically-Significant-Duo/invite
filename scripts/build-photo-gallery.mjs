import { readdir, readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const sourceDirectory = path.join(root, "photo_gallery");
const outputDirectory = path.join(root, "assets", "gallery");
const indexPath = path.join(root, "index.html");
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

async function createVariants(filename, index, total) {
  const sourcePath = path.join(sourceDirectory, filename);
  const slug = slugify(filename);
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

  return `                <div class="photo-slide" role="group" aria-roledescription="slide" aria-label="${index + 1} of ${total}"><button class="moment" type="button" data-lightbox="assets/gallery/${large.output}" data-caption=""><img src="assets/gallery/${small.output}" srcset="assets/gallery/${small.output} ${small.width}w, assets/gallery/${large.output} ${large.width}w" sizes="(max-width: 600px) 72vw, (max-width: 900px) 42vw, 29vw" alt="${alt}" width="${small.width}" height="${small.height}" loading="lazy" decoding="async" /></button></div>`;
}

async function main() {
  const entries = await readdir(sourceDirectory, { withFileTypes: true });
  const files = entries
    .filter(entry => entry.isFile() && supportedImage.test(entry.name))
    .map(entry => entry.name)
    .sort((left, right) => left.localeCompare(right, undefined, { numeric: true, sensitivity: "base" }));
  const rawFiles = entries.filter(entry => entry.isFile() && rawImage.test(entry.name)).map(entry => entry.name);

  if (files.length === 0) {
    throw new Error(`No JPEG or PNG photos found in ${sourceDirectory}.`);
  }
  if (rawFiles.length > 0) {
    console.warn(`Skipping camera RAW files (use their JPEG exports): ${rawFiles.join(", ")}`);
  }

  await mkdir(outputDirectory, { recursive: true });
  const slides = [];
  for (let index = 0; index < files.length; index += 1) {
    slides.push(await createVariants(files[index], index, files.length));
  }

  const html = await readFile(indexPath, "utf8");
  const markerPattern = /<!-- GALLERY_SLIDES_START -->[\s\S]*?<!-- GALLERY_SLIDES_END -->/g;
  const matches = html.match(markerPattern) || [];
  if (matches.length !== 1) {
    throw new Error("Expected exactly one gallery slide marker block in index.html.");
  }

  const slideBlock = `${startMarker}\n${slides.join("\n")}\n                ${endMarker}`;
  const updatedHtml = html.replace(markerPattern, slideBlock).replace(
    /<span class="gallery-status" aria-live="off">[^<]*<\/span>/,
    `<span class="gallery-status" aria-live="off">Photos 1-${Math.min(3, files.length)} of ${files.length}</span>`
  );
  await writeFile(indexPath, updatedHtml, "utf8");
  console.log(`Built ${files.length} photo slides from ${sourceDirectory}.`);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
