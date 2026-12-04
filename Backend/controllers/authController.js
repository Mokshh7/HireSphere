const User = require("../models/User")
const bcrypt = require("bcrypt")

const register = async (req , res) => {
    try{
        const { name, email, password } = req.body;
        const requestedRole = req.body.role || "candidate";
        if (typeof name !== "string" || !name.trim() || typeof email !== "string" || !email.trim() || typeof password !== "string") {
            return res.status(400).json({
                message: "Name, email, and password are required"
            })
        }

        if (password.length < 8) {
            return res.status(400).json({ message: "Password must be at least 8 characters" });
        }
        if (!["candidate", "recruiter"].includes(requestedRole)) {
            return res.status(400).json({ message: "Role must be candidate or recruiter" });
        }

        const normalizedEmail = email.toLowerCase().trim();
        const existingUser = await User.findOne({ email: normalizedEmail })

        if(existingUser){
               return res.status(409).json({
                message: "Email already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password , 10)

        const newUser = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role: requestedRole
        })

        res.status(201).json({
             message: "Registration successful",
            user: {
                id: newUser._id,
                name: newUser.name,
                email: newUser.email,
                role: newUser.role
            }
            })
    }catch(error){
        if (error.code === 11000) {
            return res.status(409).json({ message: "Email already registered" });
        }
        res.status(500).json({
            message: "Registration failed",
            error: error.message
        });

    }
    }
const jwt = require("jsonwebtoken");

const login = async (req, res) => {
    try {

        const { email, password } = req.body;

        // 1. Validate input
        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        // 2. Find user
        const user = await User.findOne({
            email: email.toLowerCase().trim()
        });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // 3. Check account status
        if (!user.isActive) {
            return res.status(403).json({
                message: "Your account is deactivated"
            });
        }

        // 4. Compare passwords
        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // 5. Generate JWT
        const token = jwt.sign(
            {
                id: user._id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || "1d"
            }
        );

        // 6. Send response
        res.status(200).json({
            message: "Login successful",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {

        res.status(500).json({
            message: "Login failed",
            error: error.message
        });

    }
};
  

module.exports = {
    register,
    login
};
