
const express = require("express");
const router = express.Router();

const {
    getMyProfile,
    updateMyProfile,
    uploadResume,
    downloadResume,
    deleteResume
} = require("../controllers/candidateController");

const {
    authMiddleware,
    authorizeRoles
} = require("../middleware/authMiddleware");

const upload = require("../middleware/uploadMiddleware");


// All candidate routes require authentication and candidate role
router.use(
    authMiddleware,
    authorizeRoles("candidate")
);


// Get candidate profile
router.get("/me", getMyProfile);


// Create or update candidate profile
router.put("/me", updateMyProfile);


// Upload or replace resume
router.post(
    "/me/resume",
    upload.single("resume"),
    uploadResume
);


// Download resume
router.get("/me/resume", downloadResume);


// Delete resume
router.delete("/me/resume", deleteResume);


module.exports = router;
