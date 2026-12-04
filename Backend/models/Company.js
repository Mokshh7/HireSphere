
const mongoose = require("mongoose");

const companySchema = new mongoose.Schema({

    name: {
        type: String,
        required: true,
        trim: true
    },

    description: {
        type: String,
        required: true
    },

    industry: {
        type: String,
        required: true
    },

    location: {
        type: String,
        required: true
    },

    website: {
        type: String
    },

    logo: {
        type: String
    },

    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    status: {
        type: String,
        enum: ["pending", "approved", "rejected"],
        default: "pending"
    }

}, { timestamps: true });

const Company = mongoose.model("Company", companySchema);

module.exports = Company;
