
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const companyRoutes = require("./routes/companyRoutes");
const jobRoutes = require("./routes/jobRoutes");
const candidateRoutes = require("./routes/candidateRoutes");
const applicationRoutes = require("./routes/applicationRoutes");

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

// Health check
app.get("/", (req, res) => {

    res.status(200).json({
        message: "Welcome to HireSphere API",
        status: "Running"
    });

});


// API routes
app.use("/api/auth", authRoutes);

app.use("/api/companies", companyRoutes);

app.use("/api/jobs", jobRoutes);

app.use("/api/candidates", candidateRoutes);

app.use("/api/applications", applicationRoutes);


// Centralized error handler
app.use((err, req, res, next) => {

    console.error(err);

    if (err instanceof require("multer").MulterError) {

        if (err.code === "LIMIT_FILE_SIZE") {

            return res.status(400).json({
                message: "Resume cannot exceed 5 MB"
            });

        }

        return res.status(400).json({
            message: err.message
        });

    }

    if (err.message === "Only PDF files are allowed") {

        return res.status(400).json({
            message: err.message
        });

    }

    res.status(500).json({
        message: "Internal server error"
    });

});


const PORT = process.env.PORT || 5600;


const startServer = async () => {

    try {

        await connectDB();

        app.listen(PORT, () => {

            console.log(`Server running on port ${PORT}`);

        });

    } catch (error) {

        console.error(
            "MongoDB connection failed:",
            error.message
        );

        process.exit(1);

    }

};


startServer();
