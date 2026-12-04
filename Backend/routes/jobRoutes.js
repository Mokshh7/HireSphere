
const express = require("express");
const router = express.Router();

const {
    createJob,
    getAllJobs,
    getJobById,
    updateJob,
    deleteJob,
    closeJob,
    updateJobStatus
} = require("../controllers/jobController");

const {
    authMiddleware,
    authorizeRoles
} = require("../middleware/authMiddleware");


// ======================================
// PUBLIC ROUTES
// ======================================

// Get all approved jobs
router.get("/", getAllJobs);

// Get single approved job
router.get("/:id", getJobById);


// ======================================
// RECRUITER ROUTES
// ======================================

// Create job
router.post(
    "/create",
    authMiddleware,
    authorizeRoles("recruiter"),
    createJob
);

// Update job
router.put(
    "/:id",
    authMiddleware,
    authorizeRoles("recruiter"),
    updateJob
);

// Delete job
router.delete(
    "/:id",
    authMiddleware,
    authorizeRoles("recruiter"),
    deleteJob
);

// Close job
router.patch(
    "/:id/close",
    authMiddleware,
    authorizeRoles("recruiter"),
    closeJob
);


// ======================================
// ADMIN ROUTES
// ======================================

// Approve or reject job
router.patch(
    "/:id/status",
    authMiddleware,
    authorizeRoles("admin"),
    updateJobStatus
);


module.exports = router;
