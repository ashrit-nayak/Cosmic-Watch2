import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";

const app = express();
const httpServer = createServer(app);
const PORT = process.env.PORT || 4004;

const io = new Server(httpServer, {
  cors: { origin: process.env.FRONTEND_URL || "http://localhost:3000", credentials: true },
  path: "/api/chat/socket.io",
});

// In-memory message history per room (asteroid designation). Optional: replace with DB.
const roomMessages = new Map<string, Array<{ userId: string; name: string; text: string; at: string }>>();

function roomId(designation: string): string {
  return `asteroid:${designation.trim().toUpperCase()}`;
}

io.on("connection", (socket) => {
  socket.on("join", (payload: { designation: string; userId?: string; name?: string }) => {
    const room = roomId(payload.designation ?? "");
    if (room === "asteroid:") return;
    socket.join(room);
    socket.data.room = room;
    socket.data.userId = payload.userId ?? socket.id;
    socket.data.name = payload.name ?? "Anonymous";
    const history = roomMessages.get(room);
    if (history && history.length) {
      socket.emit("history", { messages: history.slice(-50) });
    }
  });

  socket.on("message", (payload: { text: string }) => {
    const room = socket.data.room;
    if (!room || !payload?.text?.trim()) return;
    const msg = {
      userId: socket.data.userId ?? socket.id,
      name: socket.data.name ?? "Anonymous",
      text: String(payload.text).trim().slice(0, 2000),
      at: new Date().toISOString(),
    };
    const list = roomMessages.get(room) ?? [];
    list.push(msg);
    if (list.length > 100) list.shift();
    roomMessages.set(room, list);
    io.to(room).emit("message", msg);
  });

  socket.on("disconnect", () => {});
});

app.use(express.json());
app.get("/health", (_, res) => res.json({ status: "ok", service: "chat" }));

httpServer.listen(PORT, () => {
  console.log(`Chat Service listening on port ${PORT}`);
});
