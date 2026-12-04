
const CandidateProfile = require("../models/CandidateProfile");
const Application = require("../models/Application");
const fs = require("fs/promises");
const path = require("path");


// ======================================
// PROFILE COMPLETION CALCULATOR
// ======================================

const calculateCompletion = (profile) => {

    const checks = [

        Boolean(profile.personalInfo?.phone),

        Boolean(profile.personalInfo?.headline),

        Boolean(profile.personalInfo?.summary),

        Boolean(profile.personalInfo?.location),

        Boolean(profile.personalInfo?.linkedin ||
                profile.personalInfo?.github ||
                profile.personalInfo?.portfolio),

        profile.skills?.length > 0,

        profile.education?.length > 0,

        profile.experience?.length > 0,

        profile.certifications?.length > 0,

        profile.projects?.length > 0,

        Boolean(profile.resume?.storagePath)

    ];

    const completed = checks.filter(Boolean).length;

    return Math.round(
        (completed / checks.length) * 100
    );

};


// ======================================
// 1. GET CANDIDATE PROFILE
// GET /api/candidates/me
// ======================================

const getMyProfile = async (req, res) => {

    try {

        const profile = await CandidateProfile.findOne({
            user: req.user.id
        }).populate("user", "name email");

        if (!profile) {
            return res.status(404).json({
                message: "Candidate profile not found"
            });
        }

        res.status(200).json({

            message: "Profile fetched successfully",

            completionPercentage: calculateCompletion(profile),

            profile

        });

    } catch (error) {

        res.status(500).json({
            message: "Failed to fetch profile",
            error: error.message
        });

    }

};


// ======================================
// 2. CREATE / UPDATE CANDIDATE PROFILE
// PUT /api/candidates/me
// ======================================

const updateMyProfile = async (req, res) => {

    try {

        const allowedFields = [
            "personalInfo",
            "skills",
            "education",
            "experience",
            "certifications",
            "projects",
            "achievements"
        ];

        const updates = {};

        // Only accept allowed profile fields
        for (const field of allowedFields) {

            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }

        }

        if (Object.keys(updates).length === 0) {

            return res.status(400).json({
                message: "No valid profile fields provided"
            });

        }

        // Find existing profile
        let profile = await CandidateProfile.findOne({
            user: req.user.id
        });

        // Create profile if it doesn't exist
        if (!profile) {

            profile = new CandidateProfile({
                user: req.user.id
            });

        }

        // Update only supplied fields
        Object.assign(profile, updates);

        await profile.save();

        res.status(200).json({

            message: "Profile saved successfully",

            completionPercentage: calculateCompletion(profile),

            profile

        });

    } catch (error) {

        if (error.name === "ValidationError") {

            return res.status(400).json({
                message: error.message
            });

        }

        res.status(500).json({
            message: "Profile update failed",
            error: error.message
        });

    }

};


// ======================================
// 3. UPLOAD / REPLACE RESUME
// POST /api/candidates/me/resume
// ======================================

const uploadResume = async (req, res) => {

    let uploadedFile = req.file;

    try {

        if (!uploadedFile) {

            return res.status(400).json({
                message: "Please upload a PDF resume"
            });

        }

        // Find or create candidate profile
        let profile = await CandidateProfile.findOne({
            user: req.user.id
        });

        if (!profile) {

            profile = new CandidateProfile({
                user: req.user.id
            });

        }

        const oldResume = profile.resume?.storagePath;

        // Store resume information
        profile.resume = {

            originalName: uploadedFile.originalname,

            storagePath: path.join(
                "uploads",
                "resumes",
                uploadedFile.filename
            ),

            uploadedAt: new Date(),

            mimeType: uploadedFile.mimetype,

            size: uploadedFile.size

        };

        await profile.save();

        // Submitted applications keep their resume snapshot available even
        // after the candidate replaces the profile resume.
        if (oldResume && !(await Application.exists({ "resume.storagePath": oldResume }))) {

            const oldPath = path.resolve(
                __dirname,
                "..",
                oldResume
            );

            await fs.unlink(oldPath).catch(() => {});

        }

        res.status(200).json({

            message: "Resume uploaded successfully",

            resume: {

                originalName: profile.resume.originalName,

                uploadedAt: profile.resume.uploadedAt,

                size: profile.resume.size

            },

            completionPercentage: calculateCompletion(profile)

        });

    } catch (error) {

        // Remove newly uploaded file if database save fails
        if (uploadedFile) {

            await fs.unlink(uploadedFile.path).catch(() => {});

        }

        res.status(500).json({

            message: "Resume upload failed",

            error: error.message

        });

    }

};


// ======================================
// 4. DOWNLOAD OWN RESUME
// GET /api/candidates/me/resume
// ======================================

const downloadResume = async (req, res) => {

    try {

        const profile = await CandidateProfile.findOne({
            user: req.user.id
        });

        if (!profile || !profile.resume?.storagePath) {

            return res.status(404).json({
                message: "Resume not found"
            });

        }

        const filePath = path.resolve(
            __dirname,
            "..",
            profile.resume.storagePath
        );

        res.download(
            filePath,
            profile.resume.originalName,
            (error) => {

                if (error && !res.headersSent) {

                    res.status(404).json({
                        message: "Resume file unavailable"
                    });

                }

            }
        );

    } catch (error) {

        res.status(500).json({
            message: "Resume download failed",
            error: error.message
        });

    }

};


// ======================================
// 5. DELETE RESUME
// DELETE /api/candidates/me/resume
// ======================================

const deleteResume = async (req, res) => {

    try {

        const profile = await CandidateProfile.findOne({
            user: req.user.id
        });

        if (!profile || !profile.resume?.storagePath) {

            return res.status(404).json({
                message: "Resume not found"
            });

        }

        const oldStoragePath = profile.resume.storagePath;
        const oldPath = path.resolve(
            __dirname,
            "..",
            oldStoragePath
        );

        profile.resume = undefined;

        await profile.save();

        // An application may still reference this exact uploaded file.
        if (!(await Application.exists({ "resume.storagePath": oldStoragePath }))) {
            await fs.unlink(oldPath).catch(() => {});
        }

        res.status(200).json({

            message: "Resume deleted successfully",

            completionPercentage: calculateCompletion(profile)

        });

    } catch (error) {

        res.status(500).json({
            message: "Resume deletion failed",
            error: error.message
        });

    }

};


module.exports = {

    getMyProfile,

    updateMyProfile,

    uploadResume,

    downloadResume,

    deleteResume

};
