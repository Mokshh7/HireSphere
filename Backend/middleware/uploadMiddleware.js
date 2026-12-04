
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { randomUUID } = require("crypto");

// Create upload directory if it doesn't exist
const uploadPath = path.join(
    __dirname,
    "../uploads/resumes"
);

fs.mkdirSync(uploadPath, { recursive: true });

const storage = multer.diskStorage({

    destination: (req, file, cb) => {
        cb(null, uploadPath);
    },

    filename: (req, file, cb) => {

        const uniqueName = `${randomUUID()}.pdf`;

        cb(null, uniqueName);

    }

});

// Accept only PDF files
const fileFilter = (req, file, cb) => {

    const extension = path.extname(file.originalname).toLowerCase();

    if (
        extension === ".pdf" &&
        file.mimetype === "application/pdf"
    ) {
        return cb(null, true);
    }

    cb(new Error("Only PDF files are allowed"));

};

const upload = multer({

    storage,

    fileFilter,

    limits: {
        fileSize: 5 * 1024 * 1024
    }

});

module.exports = upload;
