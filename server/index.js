const fs = require("fs");
const path = require("path");
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const Company = require("./models/Company");
const Job = require("./models/Job");
const Resource = require("./models/Resource");

const app = express();
app.set("trust proxy", 1);

const normalizeOrigin = (origin = "") => origin.trim().replace(/\/+$/, "");

const configuredOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map(normalizeOrigin)
  .filter(Boolean);

const defaultAllowedOrigins = [
  "https://campushire-kleclmhnd-anshika-cd08.vercel.app",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:5174",
  "http://localhost:3000",
];

const allowedOrigins = new Set([
  ...defaultAllowedOrigins.map(normalizeOrigin),
  ...configuredOrigins,
]);

const isOriginAllowed = (origin) => {
  if (!origin) return true;
  const cleanOrigin = normalizeOrigin(origin);
  if (allowedOrigins.has(cleanOrigin)) return true;
  // Allow CampusHire Vercel preview/branch deployments without wildcard '*'
  if (/^https:\/\/campushire[a-z0-9-]*\.vercel\.app$/i.test(cleanOrigin)) {
    return true;
  }
  return false;
};

const corsOptions = {
  origin: (origin, callback) => {
    if (isOriginAllowed(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  optionsSuccessStatus: 204,
};

// CORS & preflight registered before all API routes
app.use(cors(corsOptions));
app.options("/{*splat}", cors(corsOptions));
app.use(express.json({ limit: "5mb" }));

// Routes
const {
  companiesRouter,
  interestsRouter,
  opportunitiesRouter,
} = require("./routes/careerHubRoutes");

app.use("/api/auth", require("./routes/authroutes"));
app.use("/api/student", require("./routes/studentRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));
app.use("/api/v1/resources", require("./routes/learningHubRoutes"));
app.use("/api/v1/companies", companiesRouter);
app.use("/api/v1/company-interests", interestsRouter);
app.use("/api/v1/opportunities", opportunitiesRouter);

// Public non-sensitive landing overview (returns real DB entries if available)
app.get("/api/public/overview", async (req, res) => {
  try {
    const [jobs, companies, resources] = await Promise.all([
      Job.find({ isActive: true })
        .populate("company", "name slug industry location logoUrl brandColor isActive")
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
      Company.find({ isActive: true }).sort({ name: 1 }).limit(8).lean(),
      Resource.find({ isPublished: true, visibility: { $ne: "archived" } })
        .select("_id title summary category companyName difficulty")
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
    ]);

    res.status(200).json({
      opportunities: jobs.filter((j) => !j.company || j.company.isActive !== false),
      companies,
      resources,
    });
  } catch (error) {
    console.error("Public overview error:", error.message);
    res.status(500).json({ message: "Failed to load public overview." });
  }
});

// Health routes
app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "ok", app: "CampusHire" });
});

// Serve built React frontend in production for single-origin hosting & HTTP-only cookies
const clientDistPath = path.join(__dirname, "..", "client", "dist");
if (process.env.NODE_ENV === "production" && fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get("/{*splat}", (req, res, next) => {
    if (req.path.startsWith("/api")) {
      return next();
    }
    res.sendFile(path.join(clientDistPath, "index.html"));
  });
} else {
  app.get("/", (req, res) => {
    res.send("CampusHire Backend is running successfully!");
  });
}

// Structured JSON fallback error handler (preserves CORS headers for allowed origins)
app.use((err, req, res, _next) => {
  const origin = req.headers.origin;
  if (origin && isOriginAllowed(origin)) {
    res.setHeader("Access-Control-Allow-Origin", normalizeOrigin(origin));
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Vary", "Origin");
  }
  console.error("Unhandled server error:", err.message);
  res.status(err.status || 500).json({
    message: err.message || "Internal server error.",
  });
});

if (!process.env.JWT_SECRET) {
  console.error(
    "[STARTUP WARNING] JWT_SECRET environment variable is NOT set! Login and registration will return 500 until JWT_SECRET is configured."
  );
}

// MongoDB connection
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB Atlas connected successfully!");

    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
      console.log(`CampusHire server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("MongoDB connection failed:", error.message);
  });
