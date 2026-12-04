
const jwt = require("jsonwebtoken");

const authMiddleware = (req, res, next) => {

    try {

        // 1. Get token from request headers
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                message: "Access denied. No token provided."
            });
        }

        // 2. Extract token
        const token = authHeader.split(" ")[1];

        // 3. Verify token
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // 4. Attach user information to request
        req.user = decoded;

        // 5. Move to next middleware/controller
        next();

    } catch (error) {

        return res.status(401).json({
            message: "Invalid or expired token"
        });

    }

};

const authorizeRoles = (...allowedRoles) => {

    return (req, res, next) => {

        // Check whether user role is allowed
        if (!allowedRoles.includes(req.user.role)) {

            return res.status(403).json({
                message: "You do not have permission to access this resource"
            });

        }

        next();
    };

};

module.exports = {
    authMiddleware,
    authorizeRoles
};
