const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT || 4173);
const HOST = "127.0.0.1";

const STATIC_ROOTS = [
  path.resolve(__dirname, "continentalgarant.tech"),
  path.resolve(__dirname),
];

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript",
  ".mjs": "application/javascript",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

function isPathInside(root, candidate) {
  const normalizedRoot = root.endsWith(path.sep) ? root : `${root}${path.sep}`;
  return candidate === root || candidate.startsWith(normalizedRoot);
}

function locateAsset(requestedFile, callback) {
  let index = 0;

  function next() {
    if (index >= STATIC_ROOTS.length) {
      return callback(new Error("not found"));
    }

    const root = STATIC_ROOTS[index++];
    const candidate = path.resolve(root, requestedFile);

    if (!isPathInside(root, candidate)) {
      return next();
    }

    fs.stat(candidate, (err, stats) => {
      if (!err && stats.isFile()) {
        return callback(null, candidate);
      }
      next();
    });
  }

  next();
}

const server = http.createServer((req, res) => {
  const requestUrl = (req.url || "/").split(/[?#]/, 1)[0];
  let decodedUrl = requestUrl;
  try {
    decodedUrl = decodeURIComponent(requestUrl);
  } catch (error) {
    decodedUrl = requestUrl;
  }

  const trimmed = path.normalize(decodedUrl).replace(/^[/\\]+/, "");
  const requestedFile = trimmed === "" ? "index.html" : trimmed;

  locateAsset(requestedFile, (err, filePath) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("Not found");
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": contentType });
    fs.createReadStream(filePath).pipe(res);
  });
});

server.listen(PORT, HOST, () => {
  const msgRoot = fs.existsSync(STATIC_ROOTS[0]) ? STATIC_ROOTS[0] : STATIC_ROOTS[1];
  console.log(`Serving landing page assets at http://${HOST}:${PORT}/ (root: ${msgRoot})`);
});

server.on("error", (error) => {
  console.error("Unable to start HTTP server:", error.message);
  process.exit(1);
});
