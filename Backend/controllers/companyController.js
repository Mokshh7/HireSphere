
const Company = require("../models/Company");

const registerCompany = async (req, res) => {

    try {

        const {
            name,
            description,
            industry,
            location,
            website,
            logo
        } = req.body;

        // 1. Validate required fields
        if (!name || !description || !industry || !location) {
            return res.status(400).json({
                message: "Please provide all required company details"
            });
        }

        // 2. Create company
        const company = await Company.create({

            name,
            description,
            industry,
            location,
            website,
            logo,

            // Get recruiter ID from JWT middleware
            createdBy: req.user.id

        });

        // 3. Send response
        res.status(201).json({

            message: "Company registered successfully. Awaiting admin approval.",

            company

        });

    } catch (error) {

        res.status(500).json({
            message: "Company registration failed",
            error: error.message
        });

    }

};
const getMyCompany = async (req, res) => {
    try {

        const company = await Company.findOne({
            createdBy: req.user.id
        });

        if (!company) {
            return res.status(404).json({
                message: "Company not found"
            });
        }

        res.status(200).json({
            message: "Company fetched successfully",
            company
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

const updateCompany = async (req, res) => {
    try {

        const {
            name,
            description,
            industry,
            location,
            website,
            logo
        } = req.body;

        const company = await Company.findOneAndUpdate(
            {
                createdBy: req.user.id
            },
            {
                name,
                description,
                industry,
                location,
                website,
                logo
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!company) {
            return res.status(404).json({
                message: "Company not found"
            });
        }

        res.status(200).json({
            message: "Company updated successfully",
            company
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

const getAllCompanies = async (req, res) => {
    try {

        const companies = await Company.find()
            .populate("createdBy", "name email")
            .sort({ createdAt: -1 });

        res.status(200).json({
            count: companies.length,
            companies
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

const updateCompanyStatus = async (req, res) => {
    try {

        const { status } = req.body;
        const { id } = req.params;

        if (!["approved", "rejected"].includes(status)) {
            return res.status(400).json({
                message: "Invalid company status"
            });
        }

        const company = await Company.findByIdAndUpdate(
            id,
            { status },
            {
                new: true,
                runValidators: true
            }
        );

        if (!company) {
            return res.status(404).json({
                message: "Company not found"
            });
        }

        res.status(200).json({
            message: `Company ${status} successfully`,
            company
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};
module.exports = { registerCompany , getMyCompany , updateCompany , getAllCompanies , updateCompanyStatus};
