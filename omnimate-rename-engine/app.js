import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import fileRoutes from "./routes/file.routes.js";
import { errorHandler } from "./middlewares/errorHandler.js";

// Load environment variables
dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static frontend and uploaded files
app.use(express.static("public"));
app.use("/uploads", express.static(path.resolve("uploads")));

// API routes
app.use("/api/files", fileRoutes);

// Global error handler
app.use(errorHandler);

export default app;
