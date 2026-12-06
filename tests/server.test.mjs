import test from "node:test";
import assert from "node:assert/strict";
import { readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createWeddingServer } from "../server/app.mjs";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

test("static server serves the invitation and public assets only", async t => {
  const { server } = createWeddingServer({ rootDirectory: root });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => {
    server.closeAllConnections();
    server.close(resolve);
  }));

  const base = `http://127.0.0.1:${server.address().port}`;
  const page = await fetch(base);
  assert.equal(page.status, 200);
  assert.match(page.headers.get("content-type"), /text\/html/);
  const html = await page.text();
  assert.match(html, /Pabitra &amp; Asmita/);
  assert.match(html, /class="milestone-event">Baak Nishchaya \/ Baak Daan<\/span>/);
  const photoSources = (await readdir(path.join(root, "photo_gallery"))).filter(name => /\.(jpe?g|png)$/i.test(name));
  const gallery = html.match(/<details class="photo-gallery">[\s\S]*?<\/details>/)?.[0] || "";
  assert.match(html, /<\/header>\s*<button class="music-mute" id="music-mute"[\s\S]*?<\/button>/);
  assert.doesNotMatch(html, /RSVP|id="rsvp"|id="questions"|<form\b|mailto:|A few things you might be wondering|Email the family/i);
  assert.doesNotMatch(html, /Our celebrations take place in|Travelling from out of town\? More travel and accommodation information will be shared soon\./);
  assert.doesNotMatch(html, /MAKE YOURSELF AT HOME/);
  assert.match(html, /<details class="photo-gallery">/);
  assert.doesNotMatch(html, /<details class="photo-gallery" open>/);
  assert.equal((gallery.match(/class="photo-slide"/g) || []).length, photoSources.length);
  assert.equal((gallery.match(/data-lightbox="assets\/gallery\//g) || []).length, photoSources.length);
  assert.doesNotMatch(gallery, /THE HALDI|THE BLESSINGS|Photo coming soon|moment-caption/);
  const galleryAssets = [...new Set([...gallery.matchAll(/(?:src|data-lightbox)="(assets\/gallery\/[^"]+)"/g)].map(match => match[1]))];
  assert.equal(galleryAssets.length, photoSources.length * 2);
  assert.match(html, /class="[^"]*\bgallery-previous\b/);
  assert.match(html, /class="[^"]*\bgallery-next\b/);
  assert.match(html, /class="[^"]*\bgallery-autoplay\b/);
  const stylesResponse = await fetch(`${base}/css/styles.css`);
  assert.equal(stylesResponse.status, 200);
  const styles = await stylesResponse.text();
  assert.match(styles, /\.music-mute\s*\{[^}]*position:fixed;/);
  assert.match(styles, /\.music-mute\s*\{[^}]*right:calc\(16px \+ env\(safe-area-inset-right, 0px\)\);/);
  assert.match(styles, /\.music-mute\s*\{[^}]*bottom:calc\(16px \+ env\(safe-area-inset-bottom, 0px\)\);/);
  assert.equal((await fetch(`${base}/js/config.js`)).status, 200);
  for (const asset of galleryAssets) {
    assert.equal((await fetch(`${base}/${asset}`)).status, 200, asset);
  }

  for (const route of ["/api/rsvp", "/api/rsvp/status", "/server/rsvp-store.mjs", "/scripts/export-rsvps.mjs", "/.data/rsvps.jsonl", "/.git/config", "/%2e%2e/package.json"]) {
    assert.equal((await fetch(base + route)).status, 404, route);
  }
  assert.equal((await fetch(base, { method: "POST" })).status, 405);
});
