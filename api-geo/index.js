import cors from "cors";
import express from "express";
import {
  createOrUpdatePin,
  deleteMyPin,
  getPins,
  blockUser,
  reportPin,
  getPinsStore,
} from "./store.js";

const app = express();
const PORT = 4003;

app.use(cors());
app.use(express.json());

// ---- Health check ----
app.get("/health", (_req, res) =>
  res.json({ service: "api-geo", status: "ok" }),
);

// ---- GET /api/geo/pins ----
app.get("/api/geo/pins", (req, res) => {
  const username = req.headers["x-username"]
    ? decodeURIComponent(req.headers["x-username"])
    : null;

  try {
    const pins = getPins(username);
    res.json({ pins });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---- POST /api/geo/pins ----
app.post("/api/geo/pins", (req, res) => {
  const username = req.headers["x-username"]
    ? decodeURIComponent(req.headers["x-username"])
    : null;
  const displayName = req.headers["x-display-name"]
    ? decodeURIComponent(req.headers["x-display-name"])
    : null;

  if (!username) {
    return res.status(401).json({ error: "x-username header required" });
  }

  try {
    const { lat, lng, statusText } = req.body;
    if (typeof lat !== "number" || typeof lng !== "number") {
      return res.status(400).json({ error: "lat and lng are required numbers" });
    }
    if (typeof statusText !== "string") {
      return res.status(400).json({ error: "statusText is required" });
    }

    const pin = createOrUpdatePin(username, displayName || username, lat, lng, statusText);
    res.status(201).json({ pin });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

// ---- DELETE /api/geo/pins/my ----
app.delete("/api/geo/pins/my", (req, res) => {
  const username = req.headers["x-username"]
    ? decodeURIComponent(req.headers["x-username"])
    : null;

  if (!username) {
    return res.status(401).json({ error: "x-username header required" });
  }

  try {
    const deleted = deleteMyPin(username);
    if (!deleted) {
      return res.status(404).json({ error: "No active pin found for today" });
    }
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---- POST /api/geo/safety/block ----
app.post("/api/geo/safety/block", (req, res) => {
  const blockerUsername = req.headers["x-username"]
    ? decodeURIComponent(req.headers["x-username"])
    : null;

  if (!blockerUsername) {
    return res.status(401).json({ error: "x-username header required" });
  }

  const { blockedUsername } = req.body;
  if (!blockedUsername || typeof blockedUsername !== "string") {
    return res.status(400).json({ error: "blockedUsername is required" });
  }

  blockUser(blockerUsername, blockedUsername);
  res.json({ blocked: true, blockedUsername });
});

// ---- POST /api/geo/safety/report ----
app.post("/api/geo/safety/report", (req, res) => {
  const reporterUsername = req.headers["x-username"]
    ? decodeURIComponent(req.headers["x-username"])
    : null;

  if (!reporterUsername) {
    return res.status(401).json({ error: "x-username header required" });
  }

  const { pinId, reason } = req.body;
  if (typeof pinId !== "number") {
    return res.status(400).json({ error: "pinId is required" });
  }
  if (typeof reason !== "string") {
    return res.status(400).json({ error: "reason is required" });
  }

  // Находим pin чтобы получить targetUsername
  const pinsStore = getPinsStore();
  let targetUsername = "unknown";
  for (const pin of pinsStore.values()) {
    if (pin.id === pinId) {
      targetUsername = pin.username;
      break;
    }
  }

  try {
    const result = reportPin(reporterUsername, targetUsername, pinId, reason);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---- Запуск сервера ----
app.listen(PORT, () => {
  console.log(`[api-geo] running on http://localhost:${PORT}`);
});
