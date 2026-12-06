import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, readdir, rm, unlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { buildPhotoGallery, watchPhotoGallery } from "../scripts/build-photo-gallery.mjs";

test("gallery rebuild reflects added and removed photos, including an empty gallery", async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), "invite-gallery-"));
  const sourceDirectory = path.join(root, "photo_gallery");
  const outputDirectory = path.join(root, "assets", "gallery");
  await mkdir(sourceDirectory, { recursive: true });
  await writeFile(
    path.join(root, "index.html"),
    '<details class="photo-gallery"><!-- GALLERY_SLIDES_START --><!-- GALLERY_SLIDES_END --><span class="gallery-status" aria-live="off">Photos 1-1 of 1</span></details>'
  );
  t.after(() => rm(root, { recursive: true, force: true }));

  const firstPhoto = path.join(sourceDirectory, "first.jpg");
  const secondPhoto = path.join(sourceDirectory, "second.jpg");
  const createPhoto = (file, color) => sharp({
    create: { width: 20, height: 20, channels: 3, background: color }
  }).jpeg().toFile(file);

  await buildPhotoGallery({ rootDirectory: root });
  assert.match(await readIndex(root), /Photos will be added soon/);

  await createPhoto(firstPhoto, { r: 160, g: 40, b: 40 });
  await buildPhotoGallery({ rootDirectory: root });
  assert.equal((await readIndex(root)).match(/class="photo-slide"/g).length, 1);
  assert.equal((await readdir(outputDirectory)).length, 2);

  await createPhoto(secondPhoto, { r: 200, g: 160, b: 40 });
  await buildPhotoGallery({ rootDirectory: root });
  assert.equal((await readIndex(root)).match(/class="photo-slide"/g).length, 2);
  assert.equal((await readdir(outputDirectory)).length, 4);

  await unlink(firstPhoto);
  await buildPhotoGallery({ rootDirectory: root });
  assert.equal((await readIndex(root)).match(/class="photo-slide"/g).length, 1);
  assert.equal((await readdir(outputDirectory)).length, 2);

  await unlink(secondPhoto);
  await buildPhotoGallery({ rootDirectory: root });
  assert.match(await readIndex(root), /Photos will be added soon/);
  assert.match(await readIndex(root), /No photos yet/);
  assert.deepEqual(await readdir(outputDirectory), []);
});

test("gallery watcher rebuilds the slide list after a photo is added or deleted", async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), "invite-gallery-watch-"));
  const sourceDirectory = path.join(root, "photo_gallery");
  await mkdir(sourceDirectory, { recursive: true });
  await mkdir(path.join(root, "assets", "gallery"), { recursive: true });
  await writeFile(
    path.join(root, "index.html"),
    '<!-- GALLERY_SLIDES_START --><!-- GALLERY_SLIDES_END --><span class="gallery-status" aria-live="off">No photos yet</span>'
  );
  t.after(() => rm(root, { recursive: true, force: true }));
  const stopWatching = watchPhotoGallery({ rootDirectory: root, debounceMs: 40 });
  t.after(stopWatching);
  const photo = path.join(sourceDirectory, "watched.jpg");
  await sharp({
    create: { width: 20, height: 20, channels: 3, background: { r: 160, g: 40, b: 40 } }
  }).jpeg().toFile(photo);

  await waitFor(async () => (await readIndex(root)).includes('aria-label="1 of 1"'));
  await unlink(photo);
  await waitFor(async () => (await readIndex(root)).includes("Photos will be added soon"));
});

async function readIndex(root) {
  return readFile(path.join(root, "index.html"), "utf8");
}

async function waitFor(condition) {
  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    if (await condition()) return;
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  assert.fail("Timed out waiting for the gallery watcher to rebuild.");
}
