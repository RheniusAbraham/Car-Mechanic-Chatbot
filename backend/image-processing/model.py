import torch
import torchvision.transforms as transforms
import torch.nn as nn
from torchvision import models
import numpy as np
import cv2
import pandas as pd
import os
from flask import Flask, request, jsonify
from flask_cors import CORS

# Ensure correct dataset path
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
CSV_FILE = os.path.join(BASE_DIR, "../dataset/CarPartsDataset/parts.csv")

if not os.path.exists(CSV_FILE):
    print(f"Error: Dataset file not found at {CSV_FILE}")
    exit(1)

# Load dataset CSV
df = pd.read_csv(CSV_FILE)

# Create a direct mapping from class label (predicted class) to part name
class_to_part = {img.split("_")[0]: part for img, part in zip(df["Image"], df["Part Name"])}

# Load Pretrained Model (ResNet)
model = models.resnet18(pretrained=True)
num_classes = len(df["Part Name"].unique())
model.fc = nn.Linear(model.fc.in_features, num_classes)

# Ensure model weights file exists before loading
MODEL_PATH = os.path.join(BASE_DIR, "model.pth")
if not os.path.exists(MODEL_PATH):
    print(f"Error: Model file not found at {MODEL_PATH}")
    exit(1)

# Load model with correct class mappings
checkpoint = torch.load(MODEL_PATH, map_location=torch.device("cpu"))
model.load_state_dict(checkpoint["model_state_dict"], strict=False)
model.eval()

# Fix class index mapping
idx_to_class = {v: k for k, v in checkpoint["class_to_idx"].items()}

# Image Preprocessing
transform = transforms.Compose([
    transforms.ToPILImage(),
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
])

# Flask API
app = Flask(__name__)
CORS(app)

@app.route('/predict', methods=['POST'])
def predict():
    if 'image' not in request.files:
        return jsonify({"error": "No image provided"}), 400

    file = request.files['image']
    image = cv2.imdecode(np.frombuffer(file.read(), np.uint8), cv2.IMREAD_COLOR)

    if image is None:
        return jsonify({"error": "Invalid image format"}), 400

    image = transform(image).unsqueeze(0)

    with torch.no_grad():
        output = model(image)
        _, predicted = torch.max(output, 1)
        predicted_label = idx_to_class[predicted.item()]  # e.g., "brakes"

    # Extract part name correctly
    part_name = class_to_part.get(predicted_label, "Unknown Part")

    # Debugging: Print predictions
    print(f"Predicted label: {predicted_label}, Mapped Part Name: {part_name}")

    return jsonify({"part_name": part_name})

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5001, debug=True)
