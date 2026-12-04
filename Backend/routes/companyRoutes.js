const express = require("express");
const router = express.Router();

const {
    registerCompany,
    getMyCompany,
    updateCompany,
    getAllCompanies,
    updateCompanyStatus
} = require("../controllers/companyController");

const {
    authMiddleware,
    authorizeRoles
} = require("../middleware/authMiddleware");

// Recruiter routes
router.post(
    "/register",
    authMiddleware,
    authorizeRoles("recruiter"),
    registerCompany
);

router.get(
    "/my-company",
    authMiddleware,
    authorizeRoles("recruiter"),
    getMyCompany
);

router.put(
    "/my-company",
    authMiddleware,
    authorizeRoles("recruiter"),
    updateCompany
);

// Admin routes
router.get(
    "/",
    authMiddleware,
    authorizeRoles("admin"),
    getAllCompanies
);

router.patch(
    "/:id/status",
    authMiddleware,
    authorizeRoles("admin"),
    updateCompanyStatus
);

module.exports = router;