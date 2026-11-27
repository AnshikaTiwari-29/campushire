require("dotenv").config();
const mongoose = require("mongoose");
const Company = require("../models/Company");
const COMPANIES_SEED = require("../data/seeds/companiesSeed");

const run = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is not configured in server/.env");
    }
    await mongoose.connect(process.env.MONGO_URI);

    let created = 0;
    let updated = 0;
    let skipped = 0;

    for (const entry of COMPANIES_SEED) {
      const existing = await Company.findOne({
        $or: [{ slug: entry.slug }, { name: entry.name }],
      });

      if (!existing) {
        await Company.create({
          ...entry,
          isActive: true,
        });
        created += 1;
      } else {
        // Fill directory metadata or SVG logo where missing without inventing vacancies
        const needsMetaBackfill =
          !existing.slug ||
          !existing.logoUrl ||
          !existing.careersUrl ||
          !Array.isArray(existing.careerAreas) ||
          existing.careerAreas.length === 0;

        if (needsMetaBackfill) {
          await Company.updateOne(
            { _id: existing._id },
            {
              $set: {
                slug: existing.slug || entry.slug,
                logoUrl: existing.logoUrl || entry.logoUrl,
                industry: existing.industry || entry.industry,
                brandColor: existing.brandColor || entry.brandColor,
                location: existing.location || entry.location,
                headquarters: existing.headquarters || entry.headquarters,
                website: existing.website || entry.website,
                careersUrl: existing.careersUrl || entry.careersUrl,
                description: existing.description || entry.description,
                careerAreas:
                  existing.careerAreas?.length > 0
                    ? existing.careerAreas
                    : entry.careerAreas,
                relevantBackgrounds:
                  existing.relevantBackgrounds?.length > 0
                    ? existing.relevantBackgrounds
                    : entry.relevantBackgrounds,
                entryLevelRoles:
                  existing.entryLevelRoles?.length > 0
                    ? existing.entryLevelRoles
                    : entry.entryLevelRoles,
                recommendedSkills:
                  existing.recommendedSkills?.length > 0
                    ? existing.recommendedSkills
                    : entry.recommendedSkills,
                internshipInfo: existing.internshipInfo || entry.internshipInfo,
                lastVerifiedAt: existing.lastVerifiedAt || entry.lastVerifiedAt,
              },
            }
          );
          updated += 1;
        } else {
          skipped += 1;
        }
      }
    }

    const total = await Company.countDocuments();
    console.log(
      `Company directory seed complete: created=${created}, updated=${updated}, unchanged=${skipped}, totalCompanies=${total}`
    );
  } catch (error) {
    console.error("Failed to seed companies:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close().catch(() => {});
  }
};

run();
