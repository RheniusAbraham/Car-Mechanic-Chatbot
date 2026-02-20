import React, { useState } from "react";  
import "../styles/Chatbot.css";  
import TypingIndicator from "./TypingIndicator";  
import axios from "axios";  
import uploadIcon from "../assets/attach-icon.jpg"; // ✅ Import Upload Icon  

const Chatbot = () => {  
  const [messages, setMessages] = useState([  
    { text: "Hello! How can I help you?", sender: "bot" }  
  ]);  
  const [input, setInput] = useState("");  
  const [isTyping, setIsTyping] = useState(false);  
  const [selectedFile, setSelectedFile] = useState(null);  

  const sendMessage = async () => {  
    if (!input.trim()) return;  

    setMessages((prevMessages) => [  
      ...prevMessages,  
      { text: input, sender: "user" }  
    ]);  
    setInput("");  
    setIsTyping(true);  

    try {  
      const response = await fetch("http://localhost:5000/api/chatbot", {  
        method: "POST",  
        headers: { "Content-Type": "application/json" },  
        body: JSON.stringify({ message: input })  
      });  

      if (!response.ok) throw new Error("Server error");  

      const data = await response.json();  
      setMessages((prevMessages) => [  
        ...prevMessages,  
        { text: data.reply, sender: "bot" }  
      ]);  
    } catch (error) {  
      setMessages((prevMessages) => [  
        ...prevMessages,  
        { text: "Error connecting to server", sender: "bot" }  
      ]);  
    } finally {  
      setIsTyping(false);  
    }  
  };  

  const handleFileChange = (event) => {  
    const file = event.target.files[0];  
    if (file) {  
      if (!file.type.startsWith("image/")) {  
        alert("Please upload a valid image file.");  
        return;  
      }  
      setSelectedFile(file);  
    }  
  };  

  const handleDrop = (event) => {  
    event.preventDefault();  
    if (event.dataTransfer.files.length) {  
      const file = event.dataTransfer.files[0];  
      if (!file.type.startsWith("image/")) {  
        alert("Please upload a valid image file.");  
        return;  
      }  
      setSelectedFile(file);  
    }  
  };  

  const sendImage = async () => {  
    if (!selectedFile) return;  

    const formData = new FormData();  
    formData.append("image", selectedFile);  

    setMessages((prevMessages) => [  
      ...prevMessages,  
      { text: "Uploading image...", sender: "user" }  
    ]);  
    setIsTyping(true);  

    try {  
      const response = await axios.post("http://localhost:5000/chatbot/upload", formData);  

      if (!response.status === 200) throw new Error("Server error");  

      const data = response.data;  
      setMessages((prevMessages) => [  
        ...prevMessages,  
        { text: "Image uploaded successfully!", sender: "user" },  
        { text: data.message, sender: "bot" },  
      ]);  
    } catch (error) {  
      const errorMessage = error.response?.data?.error || "Error identifying part"; // Improved error handling  
      setMessages((prevMessages) => [  
        ...prevMessages,  
        { text: errorMessage, sender: "bot" }  
      ]);  
    } finally {  
      setSelectedFile(null);  
      setIsTyping(false);  
    }  
  };  

  return (  
    <div className="chatbot-container" onDrop={handleDrop} onDragOver={(e) => e.preventDefault()}>  
      <div className="chat-header">  
        <h2>MyRepairPal</h2>  
        <p>Helping one at a time</p>  
      </div>  

      <div className="chatbox">  
        {messages.map((msg, index) => (  
          <div key={index} className={`message ${msg.sender}`}>  
            {msg.text}  
          </div>  
        ))}  
        {isTyping && <TypingIndicator />}  
      </div>  

      <div className="input-container">  
        <input  
          type="text"  
          value={input}  
          onChange={(e) => setInput(e.target.value)}  
          placeholder="Type a message..."  
        />  
        <button onClick={sendMessage}>Send</button>  
      </div>  

      <div className="image-upload-container">  
        <label htmlFor="file-upload">  
          <img src={uploadIcon} alt="Upload" className="upload-icon" />  
        </label>  
        <input  
          id="file-upload"  
          type="file"  
          accept="image/*"  
          onChange={handleFileChange}  
          hidden  
        />  
        
        <button onClick={sendImage} disabled={!selectedFile}>  
          Upload & Identify  
        </button>  
      </div>  
    </div>  
  );  
};  

export default Chatbot;  