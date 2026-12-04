
const mongoose = require("mongoose");

const jobSchema = new mongoose.Schema({

    title: {
        type: String,
        required: true,
        trim: true
    },

    description: {
        type: String,
        required: true,
        trim: true
    },

    responsibilities: [{
        type: String,
        trim: true
    }],

    requiredSkills: {
        type: [{
            type: String,
            trim: true
        }],
        required: true,
        validate: {
            validator: arr => arr.length > 0,
            message: "At least one required skill is necessary"
        }
    },

    qualifications: [{
        type: String,
        trim: true
    }],

    jobType: {
        type: String,
        enum: ["full-time", "part-time", "internship", "contract"],
        required: true
    },

    location: {
        type: String,
        required: true,
        trim: true
    },

    experience: {
        min: {
            type: Number,
            default: 0,
            min: 0
        },
        max: {
            type: Number,
            min: 0
        }
    },

    salaryRange: {
        min: {
            type: Number,
            min: 0
        },
        max: {
            type: Number,
            min: 0
        },
        currency: {
            type: String,
            default: "INR"
        }
    },

    deadline: {
        type: Date,
        required: true
    },

    vacancyCount: {
        type: Number,
        required: true,
        min: 1
    },

    company: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Company",
        required: true
    },

    postedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    status: {
        type: String,
        enum: ["pending", "approved", "rejected", "closed"],
        default: "pending"
    }

}, { timestamps: true });

// Indexes
jobSchema.index({ status: 1, createdAt: -1 });
jobSchema.index({ company: 1 });
jobSchema.index({
    title: "text",
    description: "text",
    requiredSkills: "text"
});

const Job = mongoose.model("Job", jobSchema);

module.exports = Job;
