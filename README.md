# Pabitra & Asmita — A beautiful beginning

A responsive liquid glass wedding invitation in maroon, warm ivory, and antique gold, featuring Pattachitra-inspired artwork. The ceremony is **26 January 2027, 7:30 PM IST**, in **Dharmanagar, Tripura**; celebrations run January 24–26.

## Run the website

With Node.js 20 or newer, open a terminal in `invite` and install the gallery build dependency once:

```powershell
npm ci
npm start
```

Visit **http://127.0.0.1:3003**. The local server regenerates the gallery on startup and watches for photo changes. Sharp is used only to build gallery images; the published site remains static. `npm.cmd start` is equivalent on Windows.

Opening `index.html` directly or using another static server works with the last generated gallery; use `npm start` for automatic local photo syncing.

## Publish updates without stale assets

The local stylesheet, JavaScript, favicon, and hero preload URLs in `index.html` include a release query string (`?v=20261206-9`). When publishing a change to these files, update the version in all of those URLs to a new value (for example, the release date plus a sequence number). Browsers then request the new asset URLs instead of reusing cached copies. If you replace other images, use the same version on their URLs too. This does not publish the site; commit/push the changed files to the GitHub Pages source as usual.

## Personalise the invitation

Edit **`js/config.js`** for names, dates, the countdown, event copy, location, and social links. These values populate the page and calendar downloads. HTML contains readable fallback content for JavaScript-disabled browsers; update those fallback values if you change core wedding details.

- `venue.name`, `venue.address`, `venue.mapUrl`: add all three once confirmed. The directions button then appears. No venue or address has been invented.
- `contactPhone`: optional family phone number; its call button stays hidden until set.
- `instagram`, `youtube`: the supplied links are connected. Empty or invalid URLs hide their card; the section hides if no links are available.
- `events`: ceremony dates, names, descriptions, and optional times. The wedding uses `weddingDate` for its confirmed time. Earlier timings remain awaiting confirmation.

The single stylesheet **`css/styles.css`** groups component rules and responsive breakpoints. Colours are defined with `--primary`, `--primary-dark`, `--primary-soft`, `--gold`, `--ivory`, and other tokens at its top. Main text and controls are larger, with reduced-motion support.

## Calendar and images

**Save our wedding date** downloads the timed ceremony, with a reminder one hour beforehand. **Save all three celebration days** downloads January 24–26 as an all-day block. Times convert correctly from India Standard Time; no ceremony duration has been assumed.

The page uses local responsive WebP artwork. The eight largest image variants total approximately **1.93 MB**, compared with **20.94 MB** for their original files. Browsers choose smaller variants for smaller displays. Originals remain in `assets/` for future editing, but are not requested by the page. The `#moments` gallery is a collapsed-by-default responsive carousel with autoplay and manual controls. It displays the photos in `photo_gallery/` without captions.

### Keeping gallery photos in sync

Add or remove JPEG or PNG photos in **`photo_gallery/`**. While `npm start` is running, the local site watches this folder, regenerates responsive WebP files and refreshes the gallery slides automatically; refresh the browser to see the update. If all photos are removed, the gallery shows an empty message. Camera RAW files such as `.NEF` are skipped; use the matching JPEG export.

For the published GitHub Pages site, push changes to `photo_gallery/`. The GitHub Actions workflow rebuilds and deploys the site automatically. In the repository's **Settings → Pages**, set the build and deployment source to **GitHub Actions** once. The existing `npm run gallery` command remains available for a manual build.

[PHOTO_GUIDE.md](PHOTO_GUIDE.md) contains matching artwork prompts and image replacement guidance. [assets/CREDITS.md](assets/CREDITS.md) records current source artwork and archived photo credits. Optional image re-encoding uses `scripts/optimize-images.mjs` with a separately installed Sharp module; no encoder is needed to run the site. Google Fonts require an internet connection, with system font fallbacks.

## Verification

```powershell
npm test
```

The checks cover the invitation's public files, removed reply routes and private paths, and unsupported HTTP methods.
