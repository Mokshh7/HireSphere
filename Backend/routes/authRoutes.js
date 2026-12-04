const express = require("express");
const router = express.Router();
const { register, login } = require("../controllers/authController");

router.post("/register", register);
router.post("/login", login);
const { authMiddleware } = require("../middleware/authMiddleware");

router.get("/profile", authMiddleware, (req, res) => {

    res.status(200).json({
        message: "Protected route accessed successfully",
        user: req.user
    });

});

module.exports = router;