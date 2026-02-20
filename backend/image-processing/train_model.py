import torch
import torch.nn as nn
import torch.optim as optim
import torchvision.transforms as transforms
import torchvision.models as models
import torchvision.datasets as datasets
from torch.utils.data import DataLoader, Dataset
import os
import pandas as pd
from PIL import Image

# Dataset Path
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATASET_DIR = os.path.join(BASE_DIR, "../dataset/CarPartsDataset/images")
CSV_FILE = os.path.join(BASE_DIR, "../dataset/CarPartsDataset/parts.csv")

# Check if dataset file exists
if not os.path.exists(CSV_FILE):
    print(f"Error: CSV dataset not found at {CSV_FILE}")
    exit(1)

# Load dataset CSV
df = pd.read_csv(CSV_FILE)

# Create class mapping
part_names = df["Part Name"].unique()
class_to_idx = {name: idx for idx, name in enumerate(part_names)}

# Custom Dataset
class CarPartsDataset(Dataset):
    def __init__(self, df, transform=None):
        self.df = df
        self.transform = transform

    def __len__(self):
        return len(self.df)

    def __getitem__(self, idx):
        row = self.df.iloc[idx]
        img_path = os.path.join(DATASET_DIR, row["Brand"], row["Image"])  # Ensure brand folder is included
        image = Image.open(img_path).convert("RGB")

        if self.transform:
            image = self.transform(image)

        label = class_to_idx[row["Part Name"]]
        return image, label

# Define Transforms (With Augmentation)
transform = transforms.Compose([
    transforms.RandomResizedCrop(224, scale=(0.8, 1.0)),  # Random crop with 80%-100% scaling
    transforms.RandomHorizontalFlip(p=0.5),  # 50% chance to flip image
    transforms.RandomRotation(degrees=30),  # Rotate image within ±30 degrees
    transforms.ColorJitter(brightness=0.2, contrast=0.2, saturation=0.2),  # Random color changes
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
])

# Load Dataset
dataset = CarPartsDataset(df, transform=transform)
train_loader = DataLoader(dataset, batch_size=16, shuffle=True)

# Define Model
model = models.resnet18(pretrained=True)

# Freeze early layers & Fine-tune deeper layers
for param in model.parameters():
    param.requires_grad = False  # Freeze all layers

for param in model.layer4.parameters():
    param.requires_grad = True  # Unfreeze layer4 for fine-tuning

num_classes = len(class_to_idx)
model.fc = nn.Linear(model.fc.in_features, num_classes)

# Loss and Optimizer
criterion = nn.CrossEntropyLoss()
optimizer = optim.Adam(model.parameters(), lr=0.0001)  # Lower learning rate for fine-tuning

# Train Model
num_epochs = 30  # Adjust as needed
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
model.to(device)

print(f"Training on {device}...")

for epoch in range(num_epochs):
    model.train()
    running_loss = 0.0

    for images, labels in train_loader:
        images, labels = images.to(device), labels.to(device)

        optimizer.zero_grad()
        outputs = model(images)
        loss = criterion(outputs, labels)
        loss.backward()
        optimizer.step()

        running_loss += loss.item()

    print(f"Epoch [{epoch+1}/{num_epochs}], Loss: {running_loss / len(train_loader):.4f}")

# Save Model
MODEL_PATH = os.path.join(BASE_DIR, "model.pth")
torch.save({
    'model_state_dict': model.state_dict(),
    'class_to_idx': class_to_idx
}, MODEL_PATH)

print(f"Model saved to {MODEL_PATH}")
