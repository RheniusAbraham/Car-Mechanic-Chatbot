const express = require("express");  
const cors = require("cors");  
const dotenv = require("dotenv");  
const multer = require("multer");  
const { exec } = require("child_process");  
const axios = require("axios");  
const FormData = require("form-data");  
const path = require("path");  
const carRoutes = require("./routes/carRoutes");  

dotenv.config();  
const app = express();  

// ✅ CORS for Frontend Connection  
app.use(cors({ origin: "http://localhost:3000" }));  
app.use(express.json());  
app.use("/api", carRoutes);  

// ✅ Start Flask API (Ensure Flask runs on 5001)  
const pythonScriptPath = path.join(__dirname, "image-processing", "model.py");  

exec(`python "${pythonScriptPath}"`, (err, stdout, stderr) => {  
    if (err) {  
        console.error(`❌ Error starting Python API: ${stderr}`);  
    } else {  
        console.log(`✅ Python API started: ${stdout}`);  
    }  
});  

// ✅ Configure Multer for File Uploads  
const storage = multer.memoryStorage();  
const upload = multer({ storage: storage });  

// ✅ Chatbot Image Upload Endpoint (For Frontend)  
app.post("/chatbot/upload", upload.single("image"), async (req, res) => {  
    try {  
        if (!req.file) {  
            return res.status(400).json({ error: "No image uploaded" });  
        }  

        console.log("Uploaded file:", req.file); // Log the uploaded file  

        const formData = new FormData();  
        formData.append("image", Buffer.from(req.file.buffer), {  
            filename: req.file.originalname,  
            contentType: req.file.mimetype,  
        });  

        // Log before sending request to Flask API  
        console.log("Forwarding image to Flask API...");  

        const response = await axios.post("http://127.0.0.1:5001/predict", formData, {  
            headers: formData.getHeaders(),  
        });  

        console.log("Response from Flask:", response.data); // Log response from Flask  

        res.json({ message: `The identified car part is: ${response.data.part_name}` });  
    } catch (error) {  
        console.error("❌ Error processing chatbot request:", error.response?.data || error.message);  
        res.status(500).json({ error: "Failed to identify part from chatbot" });  
    }  
});  

// ✅ Start Express Server on Port 5000  
const PORT = process.env.PORT || 5000;  
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));  