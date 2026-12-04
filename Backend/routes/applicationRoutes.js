
const express = require("express");
const router = express.Router();

const {
    applyForJob,
    getMyApplications,
    getMyApplicationById,
    getRecruiterApplications,
    updateApplicationStatus,
    updateRecruiterNotes,
    downloadApplicationResume
} = require("../controllers/applicationController");

const {
    authMiddleware,
    authorizeRoles
} = require("../middleware/authMiddleware");

const upload = require("../middleware/uploadMiddleware");

// Candidate routes
router.post(
    "/:jobId/apply",
    authMiddleware,
    authorizeRoles("candidate"),
    upload.single("resume"),
    applyForJob
);

router.get(
    "/my-applications",
    authMiddleware,
    authorizeRoles("candidate"),
    getMyApplications
);

router.get(
    "/my-applications/:id",
    authMiddleware,
    authorizeRoles("candidate"),
    getMyApplicationById
);

// Recruiter routes
router.get(
    "/recruiter",
    authMiddleware,
    authorizeRoles("recruiter"),
    getRecruiterApplications
);

router.patch(
    "/:id/status",
    authMiddleware,
    authorizeRoles("recruiter"),
    updateApplicationStatus
);

router.patch(
    "/:id/notes",
    authMiddleware,
    authorizeRoles("recruiter"),
    updateRecruiterNotes
);

router.get(
    "/:id/resume",
    authMiddleware,
    authorizeRoles("candidate", "recruiter"),
    downloadApplicationResume
);

module.exports = router;
