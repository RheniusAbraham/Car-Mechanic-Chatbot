const express = require("express");
const multer = require("multer");
const axios = require("axios");
const fs = require("fs");
const path = require("path");

const router = express.Router();

// Configure Multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

router.post("/upload", upload.single("image"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No image uploaded" });
  }

  try {
    // Send image to Python model
    const response = await axios.post("http://localhost:5001/predict", req.file.buffer, {
      headers: { "Content-Type": "application/octet-stream" },
    });

    res.json({ part_name: response.data.part_name });
  } catch (error) {
    console.error("Prediction error:", error);
    res.status(500).json({ error: "Error processing image" });
  }
});

module.exports = router;
