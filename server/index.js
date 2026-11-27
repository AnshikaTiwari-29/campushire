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

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

// Middleware
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);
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
