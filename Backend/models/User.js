const mongoose =  require("mongoose")

const userSchema = new mongoose.Schema({
   
    name: {
        type: String,
        required: true,
        trim: true
    },

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },

    password: {
        type: String,
        required: true,
        minlength: 8
    },

    role: {
        type: String,
        enum: ["candidate", "recruiter", "admin"],
        default: "candidate"
    },

    isActive: {
        type: Boolean,
        default: true
    }

}, { timestamps: true });

const User = mongoose.model("User" , userSchema)
module.exports = User
