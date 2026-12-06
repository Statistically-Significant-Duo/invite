import http from "node:http";
import { readFile, realpath, stat } from "node:fs/promises";
import path from "node:path";

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2"
};

export function createWeddingServer({ rootDirectory } = {}) {
  const root = path.resolve(rootDirectory);
  const server = http.createServer(async (request, response) => {
    if (!["GET", "HEAD"].includes(request.method)) {
      response.writeHead(405, { Allow: "GET, HEAD" }).end("Method not allowed");
      return;
    }

    try {
      const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
      const parts = pathname.split("/").filter(Boolean);
      if (pathname.includes("\\") || parts.some(part => part.startsWith(".")) ||
          !(pathname === "/" || pathname === "/index.html" || /^(?:assets|css|js)$/.test(parts[0] || ""))) {
        response.writeHead(404).end("Not found");
        return;
      }

      const file = path.resolve(root, `.${pathname === "/" ? "/index.html" : pathname}`);
      const resolved = await realpath(file);
      if (!resolved.startsWith(root + path.sep) || !(await stat(resolved)).isFile()) {
        response.writeHead(404).end("Not found");
        return;
      }

      const contentType = types[path.extname(resolved).toLowerCase()];
      if (!contentType) {
        response.writeHead(404).end("Not found");
        return;
      }

      const body = await readFile(resolved);
      response.writeHead(200, {
        "Content-Type": contentType,
        "Content-Length": body.length,
        "Cache-Control": "no-cache",
        "X-Content-Type-Options": "nosniff"
      });
      response.end(request.method === "HEAD" ? undefined : body);
    } catch (error) {
      if (response.headersSent) {
        response.end();
        return;
      }
      if (["ENOENT", "ENOTDIR"].includes(error.code) || error instanceof URIError) {
        response.writeHead(404).end("Not found");
        return;
      }
      console.error(`Could not serve invitation: ${error.message}`);
      response.writeHead(500).end("Could not serve invitation");
    }
  });
  return { server };
}
