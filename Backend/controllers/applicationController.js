 
const mongoose = require("mongoose");
const fs = require("fs/promises");
const path = require("path");

const Application = require("../models/Application");
const Job = require("../models/Job");
const CandidateProfile = require("../models/CandidateProfile");
const backendRoot = path.resolve(__dirname, "..");

// Helper: build a safe resume response without exposing disk paths.
const getSafeResume = (resume) => ({
    originalName: resume.originalName,
    mimeType: resume.mimeType,
    size: resume.size
});

// 1. Candidate applies for a job
const applyForJob = async (req, res) => {
    let uploadedFile = req.file;
    let applicationCreated = false;

    try {
        const { jobId } = req.params;
        const { coverLetter } = req.body;

        if (!mongoose.Types.ObjectId.isValid(jobId)) {
            return res.status(400).json({
                message: "Invalid job ID"
            });
        }

        // Find an approved, open, non-expired job.
        const job = await Job.findOne({
            _id: jobId,
            status: "approved",
            deadline: { $gt: new Date() }
        });

        if (!job) {
            return res.status(404).json({
                message: "Job not found, expired, or not accepting applications"
            });
        }

        // Check for an existing application.
        const existingApplication = await Application.findOne({
            job: jobId,
            candidate: req.user.id
        });

        if (existingApplication) {
            return res.status(409).json({
                message: "You have already applied for this job"
            });
        }

        // Candidate must have a profile.
        const profile = await CandidateProfile.findOne({
            user: req.user.id
        });

        if (!profile) {
            return res.status(400).json({
                message: "Please create your candidate profile first"
            });
        }

        let resumeData;

        // Option A: Candidate uploads a new resume with this application.
        if (uploadedFile) {
            resumeData = {
                originalName: uploadedFile.originalname,
                storagePath: path
                    .relative(backendRoot, uploadedFile.path)
                    .split(path.sep)
                    .join("/"),
                mimeType: uploadedFile.mimetype,
                size: uploadedFile.size
            };
        }

        // Option B: Use the resume already saved in the candidate profile.
        else if (profile.resume && profile.resume.storagePath) {
            resumeData = {
                originalName: profile.resume.originalName,
                storagePath: profile.resume.storagePath,
                mimeType: profile.resume.mimeType,
                size: profile.resume.size
            };
        }

        if (!resumeData) {
            return res.status(400).json({
                message: "Please upload a resume or add one to your profile"
            });
        }

        const application = await Application.create({
            candidate: req.user.id,
            job: job._id,
            company: job.company,
            resume: resumeData,
            coverLetter: coverLetter || "",
            status: "Applied",
            statusHistory: [
                {
                    status: "Applied",
                    changedBy: req.user.id,
                    note: "Application submitted"
                }
            ]
        });
        applicationCreated = true;

        return res.status(201).json({
            message: "Application submitted successfully",
            application: {
                _id: application._id,
                job: application.job,
                company: application.company,
                resume: getSafeResume(application.resume),
                status: application.status,
                coverLetter: application.coverLetter,
                createdAt: application.createdAt
            }
        });

    } catch (error) {
        // The database unique index is the final duplicate protection.
        if (error.code === 11000) {
            return res.status(409).json({
                message: "You have already applied for this job"
            });
        }

        console.error("Apply for job error:", error);

        return res.status(500).json({
            message: "Failed to submit application"
        });
    } finally {
        // Keep uploaded files only when the application was persisted. This
        // also covers validation and duplicate-application early returns.
        if (uploadedFile && !applicationCreated) {
            await fs.unlink(uploadedFile.path).catch(() => {});
        }
    }
};


// 2. Candidate views all their applications
const getMyApplications = async (req, res) => {
    try {
        const applications = await Application.find({
            candidate: req.user.id
        })
            .populate("job", "title location jobType deadline status")
            .populate("company", "name logo location")
            .sort({ createdAt: -1 });

        const safeApplications = applications.map(application => {
            const item = application.toObject();
            item.resume = getSafeResume(application.resume);
            delete item.recruiterNotes;
            return item;
        });

        return res.status(200).json({
            count: safeApplications.length,
            applications: safeApplications
        });

    } catch (error) {
        return res.status(500).json({
            message: "Failed to fetch applications"
        });
    }
};


// 3. Candidate views one of their applications
const getMyApplicationById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid application ID"
            });
        }

        const application = await Application.findOne({
            _id: id,
            candidate: req.user.id
        })
            .populate("job", "title description location jobType")
            .populate("company", "name logo location");

        if (!application) {
            return res.status(404).json({
                message: "Application not found"
            });
        }

        const result = application.toObject();
        result.resume = getSafeResume(application.resume);
        delete result.recruiterNotes;

        return res.status(200).json({
            application: result
        });

    } catch (error) {
        return res.status(500).json({
            message: "Failed to fetch application"
        });
    }
};


// 4. Recruiter views applications for their own jobs
const getRecruiterApplications = async (req, res) => {
    try {
        const { jobId, status } = req.query;

        const jobs = await Job.find({
            postedBy: req.user.id
        }).select("_id");

        const jobIds = jobs.map(job => job._id);

        const filter = {
            job: { $in: jobIds }
        };

        if (jobId) {
            if (!mongoose.Types.ObjectId.isValid(jobId)) {
                return res.status(400).json({
                    message: "Invalid job ID"
                });
            }

            if (!jobIds.some(id => id.toString() === jobId)) {
                return res.status(403).json({
                    message: "You do not own this job"
                });
            }

            filter.job = jobId;
        }

        if (status) {
            const allowedStatuses = [
                "Applied",
                "Under Review",
                "Shortlisted",
                "Interview Scheduled",
                "Selected",
                "Rejected"
            ];

            if (!allowedStatuses.includes(status)) {
                return res.status(400).json({
                    message: "Invalid application status"
                });
            }

            filter.status = status;
        }

        const applications = await Application.find(filter)
            .populate("candidate", "name email")
            .populate("job", "title location jobType")
            .populate("company", "name")
            .sort({ createdAt: -1 });

        // Do not expose physical resume storage paths in list responses.
        const safeApplications = applications.map(application => {
            const item = application.toObject();
            item.resume = getSafeResume(application.resume);
            // Recruiter notes are only returned by recruiter endpoints.
            return item;
        });

        return res.status(200).json({
            count: safeApplications.length,
            applications: safeApplications
        });

    } catch (error) {
        console.error("Recruiter applications error:", error);

        return res.status(500).json({
            message: "Failed to fetch recruiter applications"
        });
    }
};


// 5. Recruiter changes application status
const updateApplicationStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, note } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid application ID"
            });
        }

        const allowedStatuses = [
            "Under Review",
            "Shortlisted",
            "Interview Scheduled",
            "Selected",
            "Rejected"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid application status"
            });
        }

        if (note !== undefined && (typeof note !== "string" || note.length > 5000)) {
            return res.status(400).json({ message: "Note must be a string of at most 5000 characters" });
        }

        const application = await Application.findById(id)
            .populate("job", "postedBy");

        if (!application) {
            return res.status(404).json({
                message: "Application not found"
            });
        }

        // Ensure this recruiter owns the job.
        if (
            application.job.postedBy.toString() !== req.user.id
        ) {
            return res.status(403).json({
                message: "You cannot manage this application"
            });
        }

        if (
            ["Selected", "Rejected"].includes(application.status)
        ) {
            return res.status(400).json({
                message: "This application has reached a final status"
            });
        }

        application.status = status;

        application.statusHistory.push({
            status,
            changedBy: req.user.id,
            note: typeof note === "string" ? note : ""
        });

        await application.save();

        return res.status(200).json({
            message: "Application status updated successfully",
            status: application.status,
            statusHistory: application.statusHistory
        });

    } catch (error) {
        console.error("Update application status error:", error);

        return res.status(500).json({
            message: "Failed to update application status"
        });
    }
};


// 6. Recruiter adds internal notes
const updateRecruiterNotes = async (req, res) => {
    try {
        const { id } = req.params;
        const { recruiterNotes } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid application ID"
            });
        }

        if (
            typeof recruiterNotes !== "string" ||
            recruiterNotes.length > 5000
        ) {
            return res.status(400).json({
                message: "Notes must be a string of at most 5000 characters"
            });
        }

        const application = await Application.findById(id)
            .populate("job", "postedBy");

        if (!application) {
            return res.status(404).json({
                message: "Application not found"
            });
        }

        if (
            application.job.postedBy.toString() !== req.user.id
        ) {
            return res.status(403).json({
                message: "You cannot manage this application"
            });
        }

        application.recruiterNotes = recruiterNotes;
        await application.save();

        return res.status(200).json({
            message: "Recruiter notes updated successfully",
            recruiterNotes: application.recruiterNotes
        });

    } catch (error) {
        return res.status(500).json({
            message: "Failed to update recruiter notes"
        });
    }
};


// 7. Download a resume submitted with an application
const downloadApplicationResume = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid application ID"
            });
        }

        const application = await Application.findById(id)
            .populate("job", "postedBy");

        if (!application) {
            return res.status(404).json({
                message: "Application not found"
            });
        }

        const isCandidateOwner =
            application.candidate.toString() === req.user.id;

        const isJobRecruiter =
            application.job.postedBy.toString() === req.user.id;

        if (!isCandidateOwner && !isJobRecruiter) {
            return res.status(403).json({
                message: "You are not allowed to download this resume"
            });
        }

        const resumeDirectory = path.resolve(backendRoot, "uploads", "resumes");
        const absolutePath = path.resolve(backendRoot, application.resume.storagePath);
        const relativePath = path.relative(resumeDirectory, absolutePath);
        if (!relativePath || relativePath.startsWith("..") || path.isAbsolute(relativePath)) {
            return res.status(400).json({
                message: "Invalid resume storage path"
            });
        }

        return res.download(
            absolutePath,
            application.resume.originalName,
            (error) => {
                if (error && !res.headersSent) {
                    return res.status(404).json({
                        message: "Resume file not found"
                    });
                }
            }
        );

    } catch (error) {
        return res.status(500).json({
            message: "Failed to download resume"
        });
    }
};


module.exports = {
    applyForJob,
    getMyApplications,
    getMyApplicationById,
    getRecruiterApplications,
    updateApplicationStatus,
    updateRecruiterNotes,
    downloadApplicationResume
};
