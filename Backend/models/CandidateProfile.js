
const mongoose = require("mongoose");

const educationSchema = new mongoose.Schema({

    institution: {
        type: String,
        required: true,
        trim: true
    },

    degree: {
        type: String,
        required: true,
        trim: true
    },

    fieldOfStudy: {
        type: String,
        trim: true
    },

    startDate: Date,

    endDate: Date,

    grade: String

});

const experienceSchema = new mongoose.Schema({

    company: {
        type: String,
        required: true,
        trim: true
    },

    position: {
        type: String,
        required: true,
        trim: true
    },

    employmentType: {
        type: String,
        enum: [
            "full-time",
            "part-time",
            "internship",
            "contract"
        ]
    },

    location: String,

    startDate: Date,

    endDate: Date,

    currentlyWorking: {
        type: Boolean,
        default: false
    },

    description: String

});

const certificationSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true
    },

    issuingOrganization: String,

    issueDate: Date,

    credentialUrl: String

});

const projectSchema = new mongoose.Schema({

    title: {
        type: String,
        required: true
    },

    description: String,

    technologies: [String],

    projectUrl: String

});

const resumeSchema = new mongoose.Schema({

    originalName: String,

    storagePath: String,

    uploadedAt: Date,

    mimeType: String,

    size: Number

}, { _id: false });


const candidateProfileSchema = new mongoose.Schema({

    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        unique: true
    },

    personalInfo: {

        phone: String,

        headline: String,

        summary: String,

        location: String,

        profilePicture: String,

        linkedin: String,

        github: String,

        portfolio: String

    },

    skills: [{
        type: String,
        trim: true
    }],

    education: [educationSchema],

    experience: [experienceSchema],

    certifications: [certificationSchema],

    projects: [projectSchema],

    achievements: [String],

    resume: {
        type: resumeSchema,
        default: null
    }

}, { timestamps: true });


candidateProfileSchema.index({ skills: 1 });

const CandidateProfile = mongoose.model(
    "CandidateProfile",
    candidateProfileSchema
);

module.exports = CandidateProfile;
