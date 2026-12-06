import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import {
  analyzeDrugInteractions,
  lookupSingleDrugInDatabases,
  type ClinicalContextInput,
} from "./server/pharmacology.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.post("/api/interactions/analyze", async (req, res) => {
    try {
      const { medications, context } = req.body as {
        medications?: unknown;
        context?: ClinicalContextInput;
      };

      if (typeof medications !== "string" || medications.trim().length < 2) {
        res.status(400).json({
          error: "Vui lòng nhập danh sách thuốc hợp lệ trước khi nhấn Phân tích.",
        });
        return;
      }

      if (medications.length > 3000) {
        res.status(400).json({
          error: "Danh sách thuốc vượt quá độ dài tối đa cho phép (3000 ký tự).",
        });
        return;
      }

      const result = await analyzeDrugInteractions(medications, context);
      res.json(result);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Không thể hoàn tất phân tích tương tác thuốc. Vui lòng thử lại.";
      const lower = message.toLowerCase();
      const status =
        lower.includes("api_key") || lower.includes("permission_denied")
          ? 403
          : lower.includes("resource_exhausted") || lower.includes("429")
          ? 429
          : 500;
      res.status(status).json({ error: message });
    }
  });

  app.get("/api/drugs/lookup", async (req, res) => {
    try {
      const q = typeof req.query.q === "string" ? req.query.q : "";
      if (!q.trim()) {
        res.status(400).json({ error: "Thiếu từ khóa tên thuốc để tra cứu." });
        return;
      }
      const data = await lookupSingleDrugInDatabases(q);
      res.json(data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Lỗi tra cứu cơ sở dữ liệu dược lý.";
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV === "production") {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*all", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Clinical pharmacology server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
