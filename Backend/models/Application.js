
const mongoose = require("mongoose");

const resumeSchema = new mongoose.Schema(
    {
        originalName: {
            type: String,
            required: true
        },
        storagePath: {
            type: String,
            required: true
        },
        mimeType: {
            type: String,
            required: true
        },
        size: {
            type: Number,
            required: true
        }
    },
    { _id: false }
);

const statusHistorySchema = new mongoose.Schema({
    status: {
        type: String,
        enum: [
            "Applied",
            "Under Review",
            "Shortlisted",
            "Interview Scheduled",
            "Selected",
            "Rejected"
        ],
        required: true
    },
    changedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    changedAt: {
        type: Date,
        default: Date.now
    },
    note: {
        type: String,
        trim: true,
        default: ""
    }
});

const applicationSchema = new mongoose.Schema(
    {
        candidate: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        job: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Job",
            required: true
        },

        company: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Company",
            required: true
        },

        resume: {
            type: resumeSchema,
            required: true
        },

        coverLetter: {
            type: String,
            trim: true,
            maxlength: 5000,
            default: ""
        },

        status: {
            type: String,
            enum: [
                "Applied",
                "Under Review",
                "Shortlisted",
                "Interview Scheduled",
                "Selected",
                "Rejected"
            ],
            default: "Applied"
        },

        statusHistory: [statusHistorySchema],

        recruiterNotes: {
            type: String,
            trim: true,
            maxlength: 5000,
            default: ""
        }
    },
    { timestamps: true }
);

// A candidate can apply only once to each job.
applicationSchema.index(
    { job: 1, candidate: 1 },
    { unique: true }
);

applicationSchema.index({ candidate: 1, createdAt: -1 });
applicationSchema.index({ company: 1, status: 1 });

module.exports = mongoose.model("Application", applicationSchema);
