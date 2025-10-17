# 🔍 Truthy: AI-Powered Social Media Fact Checker

<div align="center">

![Truthy Logo](extension/icons/icon48.png)

**An intelligent browser extension that combats misinformation by fact-checking social media content in real-time using advanced AI.**

[![Python](https://img.shields.io/badge/Python-3.9+-blue.svg)](https://www.python.org/downloads/)
[![Flask](https://img.shields.io/badge/Flask-3.0+-green.svg)](https://flask.palletsprojects.com/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Groq](https://img.shields.io/badge/Powered%20by-Groq%20AI-orange.svg)](https://groq.com/)

</div>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [Architecture](#-architecture)
- [Technology Stack](#-technology-stack)
- [Installation](#-installation)
- [Usage](#-usage)
- [API Documentation](#-api-documentation)
- [Project Structure](#-project-structure)
- [Screenshots](#-screenshots)
- [Contributing](#-contributing)
- [License](#-license)

---

## 🎯 Overview

**Truthy** is a full-stack application designed to combat misinformation on social media platforms. It combines a **Chrome browser extension** with a **Flask-based REST API** to provide real-time fact-checking capabilities. The system leverages **Groq's LLaMA AI models** for claim extraction and verification, offering users instant credibility assessments of online content.

### Problem Statement

In an era of information overload, users struggle to distinguish between accurate information and misinformation on social media. Manual fact-checking is time-consuming and often impractical for the volume of content encountered daily.

### Solution

Truthy automatically analyzes social media posts, extracts factual claims, and provides AI-powered verification with confidence scores—all within seconds and without leaving the platform.

---

## ✨ Key Features

### 🤖 AI-Powered Fact Checking

- **Intelligent Claim Extraction**: Automatically identifies verifiable claims within text using Groq's LLaMA 3.1 models
- **Multi-Source Verification**: Utilizes Groq's Compound model with web search capabilities for accurate fact-checking
- **Confidence Scoring**: Provides transparency with confidence levels for each assessment

### 🌐 Multi-Platform Support

- **YouTube**: Analyzes video titles and descriptions
- **Reddit**: Evaluates post titles and content
- **LinkedIn**: Checks professional posts and articles
- **Instagram**: Verifies post captions with one-click analysis

### 👥 Community Features

- **Community Notes**: Collaborative fact-checking through user-contributed annotations
- **Voting System**: Upvote/downvote mechanism for note quality control
- **User Authentication**: Secure account system with session management

### 📊 Real-Time Visual Indicators

- **Color-Coded Badges**: Instant visual feedback (✅ Approved, ❌ Disputed, ❓ Unverifiable, ⚡ AI-Generated)
- **Detailed Tooltips**: Hover for comprehensive explanations and reasoning
- **Modal Analysis**: In-depth results display for Instagram posts

### 🔒 Privacy & Security

- **Local Processing**: Extension runs client-side with minimal data transmission
- **Secure API**: Password hashing with bcrypt, session-based authentication
- **CORS Protection**: Configured for secure cross-origin requests

---

## 🏗️ Architecture

```mermaid
graph TB
    A[User Browser] -->|Content Script| B[Chrome Extension]
    B -->|API Requests| C[Flask Backend]
    C -->|Authentication| D[MongoDB Database]
    C -->|Fact Checking| E[Groq AI API]
    E -->|Web Search| F[Knowledge Base]
    C -->|Store Results| D
    D -->|Cached Results| C
```

### System Flow

1. **Content Detection**: Extension identifies social media content on supported platforms
2. **Claim Extraction**: Text is sent to Flask API, which uses Groq AI to extract factual claims
3. **Verification**: Extracted claims are fact-checked using Groq's Compound model with web search
4. **Caching**: Results are stored in MongoDB to avoid redundant API calls
5. **Display**: Visual badges and detailed results are injected into the web page

---

## 💻 Technology Stack

### Frontend (Browser Extension)

- **JavaScript (ES6+)**: Core extension logic
- **Chrome Extension Manifest V3**: Modern extension architecture
- **HTML5/CSS3**: User interface and styling
- **Chrome APIs**: Storage, scripting, activeTab, contextMenus

### Backend (API Server)

- **Python 3.9+**: Primary programming language
- **Flask**: Lightweight web framework for RESTful API
- **Flask-CORS**: Cross-Origin Resource Sharing support
- **Flask-Bcrypt**: Secure password hashing

### Database

- **MongoDB**: NoSQL database for storing evaluations, users, and community notes
- **PyMongo**: Python driver for MongoDB operations

### AI/ML

- **Groq API**: LLaMA 3.1 for claim extraction and Compound model for fact-checking
- **HuggingFace Transformers** (Optional Fallback): Zero-shot classification model
- **PyTorch**: Machine learning framework (optional dependency)

### DevOps

- **Docker**: Containerization for easy deployment
- **python-dotenv**: Environment variable management

---

## 🚀 Installation

### Prerequisites

- **Python 3.9 or higher**
- **MongoDB** (local or cloud instance)
- **Groq API Key** ([Get one free here](https://console.groq.com/))
- **Google Chrome** browser

### Step 1: Clone the Repository

```bash
git clone https://github.com/yourusername/truthy.git
cd truthy
```

### Step 2: Set Up Backend

#### Create Virtual Environment

```bash
# Windows
python -m venv .venv
.venv\Scripts\activate

# Linux/Mac
python3 -m venv .venv
source .venv/bin/activate
```

#### Install Dependencies

```bash
pip install -r truthy/requirements.txt
```

#### Configure Environment Variables

Create a `.env` file in the project root:

```env
# Database Configuration
MONGO_URI=mongodb://localhost:27017/

# Security
SECRET_KEY=your_super_secret_key_change_this_in_production

# AI Configuration
GROQ_API_KEY=your_groq_api_key_here

# Flask Configuration
FLASK_ENV=development
```

> **Getting a Groq API Key:**
>
> 1. Visit [console.groq.com](https://console.groq.com/)
> 2. Sign up for a free account
> 3. Navigate to API Keys → Create API Key
> 4. Copy and paste into `.env` file

#### Start MongoDB

Ensure MongoDB is running:

```bash
# Windows (if installed as service)
net start MongoDB

# Linux
sudo systemctl start mongod

# Mac
brew services start mongodb-community
```

#### Run the Flask Server

```bash
# From project root
python -m truthy.main
```

Server will start at `http://127.0.0.1:5000/`

### Step 3: Install Browser Extension

1. Open Google Chrome and navigate to `chrome://extensions/`
2. Enable **Developer mode** (toggle in top-right corner)
3. Click **"Load unpacked"**
4. Select the `extension` folder from the cloned repository
5. The Truthy extension icon should appear in your toolbar

### Step 4: Create an Account

1. Click the Truthy extension icon
2. Navigate to the **Register** tab
3. Create your username and password
4. Start fact-checking!

---

## 📖 Usage

### Automatic Content Analysis

Once installed, Truthy automatically analyzes content on supported platforms:

- **YouTube**: Visit any video to see verification badges on titles
- **Reddit**: Browse posts to see automatic fact-checking
- **LinkedIn**: View professional content with credibility indicators
- **Instagram**: Click the ✓ verification button on any post

### Manual Text Analysis

1. Click the Truthy extension icon
2. Paste any text or URL into the input field
3. Click **"Analyze Content"**
4. View detailed fact-check results

### Understanding Results

| Badge               | Meaning                     | Description                               |
| ------------------- | --------------------------- | ----------------------------------------- |
| ✅ **Approved**     | Factually accurate          | Claim verified by multiple sources        |
| ❌ **Disputed**     | Factually incorrect         | Claim contradicted by evidence            |
| ❓ **Unverifiable** | Cannot verify               | Insufficient information or opinion-based |
| ⚡ **AI-Generated** | Potential synthetic content | May be created by AI systems              |

### Community Notes

Add collaborative fact-checks:

1. Hover over any verified content
2. Click to view detailed results
3. Add your own notes or vote on existing ones

---

## 📚 API Documentation

### Base URL

```
http://127.0.0.1:5000/api
```

### Authentication Endpoints

#### Register User

```http
POST /api/register
Content-Type: application/json

{
  "username": "string",
  "password": "string"
}
```

#### Login

```http
POST /api/login
Content-Type: application/json

{
  "username": "string",
  "password": "string"
}
```

#### Get Current User

```http
GET /api/me
```

#### Logout

```http
GET /api/logout
```

### Fact-Checking Endpoints

#### Analyze Content

```http
POST /api/analyze
Content-Type: application/json

{
  "site": "youtube|reddit|linkedin|instagram|manual",
  "post_id": "unique_identifier",
  "text": "content to analyze",
  "media_url": "optional_image_url"
}
```

**Response:**

```json
{
  "_id": "mongodb_document_id",
  "site": "youtube",
  "post_id": "abc123",
  "text": "Original text",
  "evaluation": {
    "claim": "Extracted claim",
    "status": "approved|disputed|unverifiable|ai-generated",
    "reason": "Explanation for the verdict",
    "confidence": 0.87,
    "ai_generated": false
  },
  "created_at": "2025-10-17T12:00:00Z"
}
```

#### Get Cached Evaluation

```http
GET /api/evaluation/:site/:post_id
```

### Community Notes Endpoints

#### Get Notes for Post

```http
GET /api/notes/:post_id
```

#### Add Note

```http
POST /api/notes/:post_id
Content-Type: application/json

{
  "note": "Your fact-check note"
}
```

#### Vote on Note

```http
POST /api/notes/:post_id/vote
Content-Type: application/json

{
  "note_id": "mongodb_note_id",
  "vote": "up|down"
}
```

### Utility Endpoints

#### Health Check

```http
GET /api/health
```

**Response:**

```json
{
  "status": "ok",
  "db": true,
  "models": true
}
```

---

## 📁 Project Structure

```
Truthy/
├── extension/                 # Chrome Extension (Frontend)
│   ├── manifest.json         # Extension configuration & permissions
│   ├── background.js         # Service worker for API communication
│   ├── content.js            # DOM manipulation & UI injection (800+ lines)
│   ├── popup.html            # Extension popup interface
│   ├── popup.js              # Popup logic & user interactions
│   ├── styles.css            # Custom styling for injected elements
│   └── icons/
│       └── icon48.png        # Extension icon
│
├── truthy/                    # Flask Backend (API)
│   ├── __init__.py           # Package initialization
│   ├── main.py               # Flask app, routes, & database logic (430+ lines)
│   ├── groq_classifier.py    # AI fact-checking engine (300+ lines)
│   └── requirements.txt      # Python dependencies
│
├── .env                       # Environment variables (not in repo)
├── Dockerfile                 # Docker containerization config
├── README.md                  # This file
└── .gitignore                # Git ignore rules
```

### Key Files Explained

- **`content.js`**: Heart of the extension; handles platform detection, content extraction, UI injection, and modal displays
- **`main.py`**: RESTful API with 10+ endpoints, MongoDB integration, session management, and AI pipeline orchestration
- **`groq_classifier.py`**: Wrapper for Groq API with claim extraction, fact-checking, JSON parsing, and error handling

---

## 📸 Screenshots

### Extension in Action

_Coming soon - Add screenshots of:_

- YouTube video with verification badge
- Instagram post analysis modal
- Extension popup interface
- Community notes example

---

## 🤝 Contributing

Contributions are welcome! Here's how you can help:

1. **Fork the repository**
2. **Create a feature branch** (`git checkout -b feature/AmazingFeature`)
3. **Commit your changes** (`git commit -m 'Add some AmazingFeature'`)
4. **Push to the branch** (`git push origin feature/AmazingFeature`)
5. **Open a Pull Request**

### Development Guidelines

- Follow PEP 8 for Python code
- Use ESLint for JavaScript code
- Write clear commit messages
- Add comments for complex logic
- Test thoroughly before submitting PRs

---

## 🐛 Known Issues & Limitations

- **API Rate Limits**: Groq API has rate limits on free tier
- **Platform Changes**: Social media platforms may update their DOM structure, breaking selectors
- **Caching**: Cached results don't update automatically if new information emerges
- **Language Support**: Currently optimized for English content only

---

## 🔮 Future Enhancements

- [ ] Add support for Twitter/X, Facebook, TikTok
- [ ] Implement source citation links
- [ ] Multi-language support
- [ ] Browser compatibility (Firefox, Edge)
- [ ] Chrome Web Store publication
- [ ] Real-time dashboard for statistics
- [ ] Export fact-check reports as PDF
- [ ] Browser notification system
- [ ] Fact-check history tracking

---

## 🛠️ Docker Deployment (Alternative)

For containerized deployment:

### Build and Run

```bash
# Build the Docker image
docker build -t truthy:latest .

# Run with environment variables
docker run -d \
  -p 5000:5000 \
  --env-file .env \
  --name truthy-api \
  truthy:latest
```

### Docker Compose (Recommended for Production)

Create `docker-compose.yml`:

```yaml
version: "3.8"
services:
  mongodb:
    image: mongo:latest
    ports:
      - "27017:27017"
    volumes:
      - mongo-data:/data/db

  truthy-api:
    build: .
    ports:
      - "5000:5000"
    env_file:
      - .env
    depends_on:
      - mongodb

volumes:
  mongo-data:
```

Run with: `docker-compose up -d`

---

## 🧪 Testing

### Test the API

```bash
# Health check
curl http://127.0.0.1:5000/api/health

# Register a test user
curl -X POST http://127.0.0.1:5000/api/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","password":"testpass"}'
```

### Test the Extension

1. Visit YouTube and open any video
2. Look for the verification badge on the video title
3. Visit Instagram and click the ✓ button on a post
4. Open extension popup and try manual analysis

---

## 🎓 Learning Resources

This project demonstrates proficiency in:

- **Full-Stack Development**: Frontend (JavaScript) + Backend (Python/Flask)
- **API Design**: RESTful architecture with proper HTTP methods and status codes
- **Database Management**: MongoDB with indexing and query optimization
- **AI Integration**: LLM API usage, prompt engineering, JSON parsing
- **Browser Extensions**: Chrome API, content scripts, service workers, manifest V3
- **Security**: Authentication, password hashing, session management, CORS
- **DevOps**: Docker containerization, environment configuration
- **Software Architecture**: MVC pattern, separation of concerns, modular design

---

## 📄 License

This project is licensed under the **MIT License**.

```
MIT License

Copyright (c) 2025 [Your Name]

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
```

---

## 🙏 Acknowledgments

- **[Groq](https://groq.com/)** - For providing fast LLM inference API
- **[HuggingFace](https://huggingface.co/)** - For transformer models and ML infrastructure
- **[MongoDB](https://www.mongodb.com/)** - For flexible NoSQL database
- **[Flask](https://flask.palletsprojects.com/)** - For lightweight Python web framework
- **[Chrome Extensions](https://developer.chrome.com/docs/extensions/)** - For comprehensive extension API

---

<div align="center">

**⭐ If you found this project helpful, please consider giving it a star!**

Made with ❤️ and lots of ☕

</div>
