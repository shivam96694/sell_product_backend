import express from "express";
import cors from "cors";
import http from "http";
import { Server } from "socket.io";

import productRoutes from "./routes/productRoutes.js";
import authRoutes from "./routes/authRoutes.js";

const app = express();
const server = http.createServer(app);

// ✅ Middlewares
app.use(cors());
app.use(express.json());

// ✅ Static folder
app.use("/uploads", express.static("uploads"));

// ✅ Routes
app.use("/api", authRoutes);
app.use("/api", productRoutes);

// ✅ Socket
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
  },
});

io.on("connection", (socket) => {
  console.log("Socket connected");
});

// ✅ Start server
server.listen(5000, () => {
  console.log("Server running on 5000");
});