import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import {
  lookupSingleDrugInDatabases,
  resetChatSession,
  sendChatTurn,
  type ClientHistoryMessage,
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

  app.post("/api/chat/message", async (req, res) => {
    try {
      const { sessionId, message, history } = req.body as {
        sessionId?: unknown;
        message?: unknown;
        history?: unknown;
      };

      if (typeof sessionId !== "string" || !sessionId.trim()) {
        res.status(400).json({ error: "Thiếu mã phiên hội thoại hợp lệ." });
        return;
      }

      if (typeof message !== "string" || !message.trim()) {
        res.status(400).json({
          error: "Vui lòng nhập câu hỏi hoặc danh sách thuốc trước khi gửi.",
        });
        return;
      }

      if (message.length > 3000) {
        res.status(400).json({
          error: "Nội dung tin nhắn vượt quá giới hạn tối đa (3000 ký tự).",
        });
        return;
      }

      const safeHistory: ClientHistoryMessage[] | undefined = Array.isArray(history)
        ? history
            .filter(
              (item): item is ClientHistoryMessage =>
                typeof item === "object" &&
                item !== null &&
                ((item as ClientHistoryMessage).role === "user" ||
                  (item as ClientHistoryMessage).role === "assistant") &&
                typeof (item as ClientHistoryMessage).content === "string"
            )
            .slice(-24)
        : undefined;

      const result = await sendChatTurn(sessionId.trim(), message, safeHistory);
      res.json(result);
    } catch (err) {
      const rawMessage =
        err instanceof Error
          ? err.message
          : "Không thể kết nối với Dược sĩ AI. Vui lòng thử lại.";
      const lower = rawMessage.toLowerCase();

      if (lower.includes("api_key") || lower.includes("permission_denied")) {
        res.status(403).json({
          error:
            "Khóa API Gemini chưa hợp lệ hoặc chưa được cấp quyền. Vui lòng kiểm tra mục Settings > Secrets.",
        });
        return;
      }

      if (
        lower.includes("503") ||
        lower.includes("unavailable") ||
        lower.includes("high demand")
      ) {
        res.status(503).json({
          error:
            "Máy chủ AI hiện đang quá tải tạm thời do lưu lượng truy cập cao. Vui lòng nhấn Thử gửi lại sau vài giây.",
        });
        return;
      }

      if (lower.includes("resource_exhausted") || lower.includes("429")) {
        res.status(429).json({
          error:
            "Hệ thống đã vượt quá giới hạn lượt gọi tạm thời. Vui lòng đợi ít giây rồi thử lại.",
        });
        return;
      }

      res.status(500).json({ error: rawMessage });
    }
  });

  app.post("/api/chat/reset", (req, res) => {
    const { sessionId } = req.body as { sessionId?: unknown };
    if (typeof sessionId === "string" && sessionId.trim()) {
      resetChatSession(sessionId.trim());
    }
    res.json({ ok: true });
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
