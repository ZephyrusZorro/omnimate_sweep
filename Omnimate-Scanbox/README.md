# Document Scanner

A Node.js + Express app that turns a photo of a document into a clean PDF.
Upload an image, the server detects the four paper corners, you fine-tune them
in the browser, and download a cropped & perspective-corrected PDF.

## Folder structure

```
.
├── server.js          # entry point
├── package.json
├── public/
│   └── index.html     # browser UI
└── src/
    ├── app.js         # express setup
    ├── routes.js      # all routes
    ├── scanner.js     # opencv image processing
    └── imageStore.js  # in-memory cache (30 min TTL)
```

## Setup

```bash
npm install
npm start
```

Open <http://localhost:3000/>.

## UI flow

1. Choose an image — detection runs automatically.
2. Drag the four blue dots to align with the paper corners.
3. (Optional) Toggle **B/W scan look**.
4. Click **Download PDF**.

## API

| Method | Path           | Purpose                                                              |
| ------ | -------------- | -------------------------------------------------------------------- |
| GET    | `/`            | Browser editor.                                                      |
| POST   | `/detect`      | Multipart `file` → `{ id, width, height, corners, detected }`.       |
| GET    | `/image/:id`   | Cached scaled PNG used by the editor.                                |
| POST   | `/finalize`    | JSON `{ id, corners, enhance? }` → streamed PDF.                     |
| POST   | `/scan`        | Multipart `file` → PDF in one shot. Query: `mode=warp`, `enhance=1`. |

Max upload size 20 MB. Cached images expire 30 min after `/detect`.
