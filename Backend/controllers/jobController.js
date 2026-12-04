
const mongoose = require("mongoose");

const Job = require("../models/Job");
const Company = require("../models/Company");

// ======================================
// 1. CREATE JOB
// POST /api/jobs/create
// ======================================

const createJob = async (req, res) => {
    try {

        const {
            title,
            description,
            responsibilities,
            requiredSkills,
            qualifications,
            jobType,
            location,
            experience,
            salaryRange,
            deadline,
            vacancyCount
        } = req.body;

        // Validate required fields
        if (
            !title ||
            !description ||
            !jobType ||
            !location ||
            !deadline ||
            vacancyCount === undefined ||
            !Array.isArray(requiredSkills) ||
            requiredSkills.length === 0
        ) {
            return res.status(400).json({
                message: "Please provide all required job details"
            });
        }

        // Find recruiter's company
        const company = await Company.findOne({
            createdBy: req.user.id
        });

        if (!company) {
            return res.status(404).json({
                message: "Register your company first"
            });
        }

        // Check company approval
        if (company.status !== "approved") {
            return res.status(403).json({
                message: "Your company is not approved"
            });
        }

        // Validate deadline
        const jobDeadline = new Date(deadline);

        if (
            Number.isNaN(jobDeadline.getTime()) ||
            jobDeadline <= new Date()
        ) {
            return res.status(400).json({
                message: "Deadline must be a future date"
            });
        }

        // Validate job type
        const allowedTypes = [
            "full-time",
            "part-time",
            "internship",
            "contract"
        ];

        if (!allowedTypes.includes(jobType)) {
            return res.status(400).json({
                message: "Invalid job type"
            });
        }

        // Validate vacancy count
        const vacancies = Number(vacancyCount);

        if (!Number.isInteger(vacancies) || vacancies < 1) {
            return res.status(400).json({
                message: "Invalid vacancy count"
            });
        }

        // Validate experience
        if (experience) {
            const min = Number(experience.min ?? 0);
            const max = experience.max === undefined
                ? undefined
                : Number(experience.max);

            if (
                !Number.isFinite(min) ||
                min < 0 ||
                (max !== undefined &&
                    (!Number.isFinite(max) || max < min))
            ) {
                return res.status(400).json({
                    message: "Invalid experience range"
                });
            }
        }

        // Validate salary
        if (salaryRange) {
            const min = Number(salaryRange.min);
            const max = Number(salaryRange.max);

            if (
                !Number.isFinite(min) ||
                !Number.isFinite(max) ||
                min < 0 ||
                max < min
            ) {
                return res.status(400).json({
                    message: "Invalid salary range"
                });
            }
        }

        // Create job
        const job = await Job.create({
            title,
            description,
            responsibilities,
            requiredSkills,
            qualifications,
            jobType,
            location,
            experience,
            salaryRange,
            deadline: jobDeadline,
            vacancyCount: vacancies,
            company: company._id,
            postedBy: req.user.id
        });

        res.status(201).json({
            message: "Job created successfully. Awaiting approval.",
            job
        });

    } catch (error) {

        res.status(500).json({
            message: "Job creation failed",
            error: error.message
        });

    }
};


// ======================================
// 2. GET ALL APPROVED JOBS
// GET /api/jobs
// ======================================

const getAllJobs = async (req, res) => {
    try {

        const page = Math.max(
            1,
            Number(req.query.page) || 1
        );

        const limit = Math.min(
            50,
            Math.max(1, Number(req.query.limit) || 10)
        );

        const skip = (page - 1) * limit;

        // Base filter
        const filter = {
            status: "approved",
            deadline: { $gt: new Date() }
        };

        // Search
        if (req.query.search) {
            filter.$text = {
                $search: req.query.search
            };
        }

        // Job type filter
        if (req.query.jobType) {
            filter.jobType = req.query.jobType;
        }

        // Location filter
        if (req.query.location) {
            const escapedLocation = req.query.location.replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            filter.location = {
                $regex: escapedLocation,
                $options: "i"
            };
        }

        // Get jobs
        const jobs = await Job.find(filter)
            .populate("company", "name logo location industry website")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        const totalJobs = await Job.countDocuments(filter);

        res.status(200).json({
            message: "Jobs fetched successfully",
            totalJobs,
            currentPage: page,
            totalPages: Math.ceil(totalJobs / limit),
            jobs
        });

    } catch (error) {

        res.status(500).json({
            message: "Failed to fetch jobs",
            error: error.message
        });

    }
};


// ======================================
// 3. GET SINGLE JOB
// GET /api/jobs/:id
// ======================================

const getJobById = async (req, res) => {
    try {

        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid job ID"
            });
        }

        const job = await Job.findOne({
            _id: id,
            status: "approved",
            deadline: { $gt: new Date() }
        })
        .populate("company", "name logo location industry website")
        .populate("postedBy", "name email");

        if (!job) {
            console.log(job)
            return res.status(404).json({
                message: "Job not found or no longer available"
            });
        }

        res.status(200).json({
            message: "Job details fetched successfully",
            job
        });

    } catch (error) {

        res.status(500).json({
            message: "Failed to fetch job",
            error: error.message
        });

    }
};


// ======================================
// 4. UPDATE JOB
// PUT /api/jobs/:id
// ======================================

const updateJob = async (req, res) => {
    try {

        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid job ID"
            });
        }

        // Only these fields can be updated
        const allowedFields = [
            "title",
            "description",
            "responsibilities",
            "requiredSkills",
            "qualifications",
            "jobType",
            "location",
            "experience",
            "salaryRange",
            "deadline",
            "vacancyCount"
        ];

        const updates = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                message: "No valid fields provided for update"
            });
        }

        // Validate deadline if supplied
        if (updates.deadline !== undefined) {
            const date = new Date(updates.deadline);

            if (
                Number.isNaN(date.getTime()) ||
                date <= new Date()
            ) {
                return res.status(400).json({
                    message: "Deadline must be a future date"
                });
            }

            updates.deadline = date;
        }

        // Validate job type if supplied
        if (
            updates.jobType !== undefined &&
            !["full-time", "part-time", "internship", "contract"]
                .includes(updates.jobType)
        ) {
            return res.status(400).json({
                message: "Invalid job type"
            });
        }

        // Validate skills
        if (
            updates.requiredSkills !== undefined &&
            (!Array.isArray(updates.requiredSkills) ||
                updates.requiredSkills.length === 0)
        ) {
            return res.status(400).json({
                message: "At least one required skill is necessary"
            });
        }

        // Validate vacancies
        if (updates.vacancyCount !== undefined) {
            const count = Number(updates.vacancyCount);

            if (!Number.isInteger(count) || count < 1) {
                return res.status(400).json({
                    message: "Invalid vacancy count"
                });
            }

            updates.vacancyCount = count;
        }

        // Find only the recruiter's own job
        const job = await Job.findOne({
            _id: id,
            postedBy: req.user.id
        });

        if (!job) {
            return res.status(404).json({
                message: "Job not found or you do not own this job"
            });
        }

        if (job.status === "closed" || job.status === "rejected") {
            return res.status(400).json({
                message: "Closed or rejected jobs cannot be updated"
            });
        }

        // Apply changes and validate schema
        Object.assign(job, updates);

        // Revalidate related ranges
        if (
            job.experience?.max !== undefined &&
            job.experience.max < job.experience.min
        ) {
            return res.status(400).json({
                message: "Maximum experience cannot be less than minimum"
            });
        }

        if (
            job.salaryRange?.min !== undefined &&
            job.salaryRange?.max !== undefined &&
            job.salaryRange.max < job.salaryRange.min
        ) {
            return res.status(400).json({
                message: "Maximum salary cannot be less than minimum"
            });
        }

        await job.save();

        res.status(200).json({
            message: "Job updated successfully",
            job
        });

    } catch (error) {

        if (error.name === "ValidationError") {
            return res.status(400).json({
                message: error.message
            });
        }

        res.status(500).json({
            message: "Job update failed",
            error: error.message
        });

    }
};


// ======================================
// 5. DELETE JOB
// DELETE /api/jobs/:id
// ======================================

const deleteJob = async (req, res) => {
    try {

        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid job ID"
            });
        }

        const job = await Job.findOneAndDelete({
            _id: id,
            postedBy: req.user.id
        });

        if (!job) {
            return res.status(404).json({
                message: "Job not found or you do not own this job"
            });
        }

        res.status(200).json({
            message: "Job deleted successfully",
            jobId: job._id
        });

    } catch (error) {

        res.status(500).json({
            message: "Job deletion failed",
            error: error.message
        });

    }
};


// ======================================
// 6. CLOSE JOB
// PATCH /api/jobs/:id/close
// ======================================

const closeJob = async (req, res) => {
    try {

        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid job ID"
            });
        }

        const job = await Job.findOneAndUpdate(
            {
                _id: id,
                postedBy: req.user.id,
                status: "approved"
            },
            {
                status: "closed"
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!job) {
            return res.status(404).json({
                message: "Approved job not found or you do not own it"
            });
        }

        res.status(200).json({
            message: "Job closed successfully",
            job
        });

    } catch (error) {

        res.status(500).json({
            message: "Failed to close job",
            error: error.message
        });

    }
};


// ======================================
// 7. ADMIN APPROVES OR REJECTS JOB
// PATCH /api/jobs/:id/status
// ======================================

const updateJobStatus = async (req, res) => {
    try {

        const { id } = req.params;
        const { status } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid job ID"
            });
        }

        if (!["approved", "rejected"].includes(status)) {
            return res.status(400).json({
                message: "Status must be approved or rejected"
            });
        }

        const job = await Job.findById(id);

        if (!job) {
            return res.status(404).json({
                message: "Job not found"
            });
        }

        if (job.status !== "pending") {
            return res.status(400).json({
                message: "Only pending jobs can be reviewed"
            });
        }

        // Ensure the company is still approved
        const company = await Company.findById(job.company);

        if (!company || company.status !== "approved") {
            return res.status(403).json({
                message: "The associated company is not approved"
            });
        }

        job.status = status;

        await job.save();

        res.status(200).json({
            message: `Job ${status} successfully`,
            job
        });

    } catch (error) {

        res.status(500).json({
            message: "Failed to update job status",
            error: error.message
        });

    }
};


// ======================================
// EXPORT ALL CONTROLLERS
// ======================================

module.exports = {
    createJob,
    getAllJobs,
    getJobById,
    updateJob,
    deleteJob,
    closeJob,
    updateJobStatus
};
