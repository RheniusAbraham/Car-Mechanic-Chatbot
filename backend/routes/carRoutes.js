const express = require("express");
const router = express.Router();
const db = require("../config/db"); // Ensure the database connection is imported
const carController = require("../controllers/carController");

// Chatbot route for processing messages
router.post("/chatbot", carController.getChatbotResponse);

// Get all cars and their problems
router.get("/cars", (req, res) => {
    db.query("SELECT * FROM cars", (err, results) => {
        if (err) {
            console.error(err);
            res.status(500).json({ message: "Database error" });
        } else {
            res.json(results);
        }
    });
});

// Get car problem by car name (Case-insensitive and space-trimmed)
router.get("/cars/:name", (req, res) => {
    const carName = req.params.name.trim(); // Remove extra spaces

    db.query("SELECT * FROM cars WHERE LOWER(name) = LOWER(?)", [carName], (err, results) => {
        if (err) {
            console.error(err);
            res.status(500).json({ message: "Database error" });
        } else if (results.length === 0) {
            res.json({ reply: "I couldn't find that car in my database. Can you try a different name?" });
        } else {
            res.json(results);
        }
    });
});

module.exports = router;
