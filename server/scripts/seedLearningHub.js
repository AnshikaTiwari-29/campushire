/**
 * Idempotent seed script for CampusHire Interview Preparation Learning Hub.
 * Uses slug-based upserts with $setOnInsert so repeated runs never create duplicates
 * and administrator edits to existing items are preserved.
 *
 * Usage:
 *   npm.cmd run seed-hub
 */
const mongoose = require("mongoose");
require("dotenv").config();

const LearningCategory = require("../models/LearningCategory");
const Resource = require("../models/Resource");
const PracticeTest = require("../models/PracticeTest");

const categoriesSeed = require("../data/seeds/categoriesSeed");
const resumeAndHrSeed = require("../data/seeds/resumeAndHrSeed");
const coreCsAndCodingSeed = require("../data/seeds/coreCsAndCodingSeed");
const aptitudeAndGdSeed = require("../data/seeds/aptitudeAndGdSeed");
const techQaAndCompaniesSeed = require("../data/seeds/techQaAndCompaniesSeed");
const practiceTestsSeed = require("../data/seeds/practiceTestsSeed");

const allResources = [
  ...resumeAndHrSeed,
  ...coreCsAndCodingSeed,
  ...aptitudeAndGdSeed,
  ...techQaAndCompaniesSeed,
];

const upsertBySlug = async (Model, docs) => {
  if (!docs.length) return { inserted: 0, matched: 0 };
  const ops = docs.map((doc) => ({
    updateOne: {
      filter: { slug: doc.slug },
      update: { $setOnInsert: doc },
      upsert: true,
    },
  }));
  const res = await Model.bulkWrite(ops, { ordered: false });
  return {
    inserted: res.upsertedCount || 0,
    matched: res.matchedCount || 0,
  };
};

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB Atlas. Seeding Interview Preparation Hub...");

    const catStats = await upsertBySlug(LearningCategory, categoriesSeed);
    const resStats = await upsertBySlug(Resource, allResources);
    const testStats = await upsertBySlug(PracticeTest, practiceTestsSeed);

    console.log(
      `Categories -> inserted: ${catStats.inserted}, existing: ${catStats.matched}`
    );
    console.log(
      `Resources  -> inserted: ${resStats.inserted}, existing: ${resStats.matched} (total seed set: ${allResources.length})`
    );
    console.log(
      `Tests      -> inserted: ${testStats.inserted}, existing: ${testStats.matched}`
    );
    console.log("Learning Hub seed complete.");
  } catch (error) {
    console.error("Seed failed:", error.message);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
})();
