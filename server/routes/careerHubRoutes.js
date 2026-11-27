const express = require("express");
const { authenticateUser } = require("../middleware/authMiddleware");
const { authorizeRole } = require("../middleware/roleMiddleware");
const {
  getCompanyIndustries,
  listCompanies,
  getCompanyProfile,
  registerCompanyInterest,
  getMyInterests,
  getInterestById,
  updateOwnInterest,
  withdrawOwnInterest,
  listVerifiedOpportunities,
  getVerifiedOpportunityById,
} = require("../controllers/careerHubController");

const companiesRouter = express.Router();
companiesRouter.use(authenticateUser);
companiesRouter.get("/industries", getCompanyIndustries);
companiesRouter.get("/search", listCompanies);
companiesRouter.get("/", listCompanies);
companiesRouter.get("/:id", getCompanyProfile);
companiesRouter.post(
  "/:id/interest",
  authorizeRole("student"),
  registerCompanyInterest
);

const interestsRouter = express.Router();
interestsRouter.use(authenticateUser, authorizeRole("student"));
interestsRouter.post("/", registerCompanyInterest);
interestsRouter.get("/", getMyInterests);
interestsRouter.get("/my-interests", getMyInterests);
interestsRouter.get("/:id", getInterestById);
interestsRouter.put("/:id", updateOwnInterest);
interestsRouter.patch("/:id", updateOwnInterest);
interestsRouter.patch("/:id/withdraw", withdrawOwnInterest);
interestsRouter.delete("/:id", withdrawOwnInterest);

const opportunitiesRouter = express.Router();
opportunitiesRouter.use(authenticateUser);
opportunitiesRouter.get("/", listVerifiedOpportunities);
opportunitiesRouter.get("/:id", getVerifiedOpportunityById);

module.exports = {
  companiesRouter,
  interestsRouter,
  opportunitiesRouter,
};
