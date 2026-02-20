const db = require("../config/db");

exports.getChatbotResponse = async (req, res) => {
    const { message } = req.body;
    const lowerMessage = message.toLowerCase();

    // Common responses
    const responses = {
        "hello": "Hi! How can I assist you?",
        "hi": "Hello! What do you need help with?",
        "hey": "Hey there! How can I assist you?",
        "good morning": "Good morning! How can I help?",
        "good afternoon": "Good afternoon! Need any assistance?",
        "good evening": "Good evening! What can I do for you?",
        "how are you": "I'm just a chatbot, but I'm here to help!",
        "what can you do": "I can provide solutions for car problems. Just tell me your car model!",
        "Can you find a part of my Car":"Of Course!, just drag and drop the image or upload by clicking the button below",
        "who made you": "I was created to help you with car-related issues.",
        "thanks": "You're welcome! Let me know if you need more help.",
        "thank you": "You're welcome! Hope I was helpful.",
        "bye": "Goodbye! Have a great day!",
        "see you later": "See you soon! Drive safe!",
        "hope it works well": "I hope so too! Let me know if you need anything else.",
        "help": "I can help with car-related issues. Tell me your car model, and I'll check for common problems."
    };

    // Check if the message is a common question
    if (responses[lowerMessage]) {
        return res.json({ reply: responses[lowerMessage] });
    }

    // Extract car model from the message
    const words = lowerMessage.split(" ");
    let carName = "";
    let brand = "";

    // Extract brand and model intelligently
    const knownBrands = ["volkswagen", "toyota", "ford", "honda", "hyundai", "bmw", "audi"];
    words.forEach((word, index) => {
        if (knownBrands.includes(word)) {
            brand = word.charAt(0).toUpperCase() + word.slice(1); // Capitalize brand
            carName = words.slice(index + 1).join(" "); // Get model name after brand
        }
    });

    // If only model name is mentioned, use it as carName
    if (!carName) carName = words.slice(-2).join(" "); // Default to last two words

    db.query("SELECT common_problem, solution FROM cars WHERE name = ?", [carName], (err, results) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ reply: "Error retrieving data from the database." });
        }

        if (results.length > 0) {
            // Format response neatly
            const problems = results.map(row => `🔹 ${row.common_problem}: ${row.solution}`).join("\n\n");
            return res.json({ reply: `Here are the common issues for ${carName}:\n\n${problems}` });
        }

        return res.json({ reply: "I couldn't find that car in my database. Can you try a different name?" });
    });
};
