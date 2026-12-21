# AccessiCheck – AI-Powered Web Accessibility Evaluation Platform

<p align="center">
  <strong>Making the Web More Accessible for Everyone</strong>
</p>

AccessiCheck is an AI-powered web accessibility evaluation platform designed to help developers and website owners identify, understand, and improve accessibility issues on their websites.

The platform uses Google Lighthouse to evaluate website accessibility and provides an AI-powered assistant to help users understand accessibility guidelines and implement practical improvements.

## 🚀 Key Features

### 1. Dashboard
- Centralized overview of accessibility audits.
- Displays website accessibility information and audit summaries.
- Provides easy navigation to different platform modules.

### 2. Website Accessibility Audit
- Evaluate website accessibility using Google Lighthouse.
- Generate accessibility audit scores.
- Identify potential accessibility issues.
- View audit results to understand areas requiring improvement.

### 3. AI Assistant
- Integrated with Google Gemini API.
- Answers questions related to digital accessibility.
- Explains WCAG guidelines and accessibility concepts.
- Provides practical suggestions and code examples.
- Helps developers understand and resolve accessibility issues.

### 4. Reports
- View accessibility audit results.
- Organize and review website evaluation information.
- Understand accessibility performance.

### 5. Improvement Lab
- Provides guidance for improving website accessibility.
- Helps developers understand common accessibility problems.
- Supports better accessible web development practices.

### 6. User Authentication
- Firebase Authentication integration.
- Secure user authentication.
- Protected backend API routes.

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| HTML5 | Frontend structure |
| CSS3 | Styling and responsive interface |
| JavaScript | Frontend functionality |
| Node.js | Backend runtime |
| Express.js | Backend framework |
| Google Lighthouse | Accessibility evaluation |
| Firebase Authentication | User authentication |
| Firebase Admin SDK | Backend authentication verification |
| Google Gemini API | AI-powered assistant |

## 📁 Project Structure

```text
AccessiCheck/
│
├── public/                 # Frontend assets and pages
├── server.js               # Express backend server
├── firebase-config.js      # Firebase configuration
├── auth.js                 # Authentication functionality
├── login.js                # Login functionality
├── assistant.js            # AI assistant functionality
├── package.json            # Project dependencies
├── package-lock.json       # Dependency lock file
├── .gitignore              # Git ignored files
├── .env                    # Environment variables (not uploaded)
└── README.md               # Project documentation
```

*Note: The structure above is illustrative; filenames and folders should match the actual repository.*

## ⚙️ Installation and Setup

### Prerequisites

- Node.js and npm
- Git
- Firebase project
- Google Gemini API key
- Google Chrome or Chromium-based browser

### Step 1: Clone the Repository

```bash
git clone https://github.com/msmustafa0821/AccessiCheck.git
```

### Step 2: Navigate to the Project Directory

```bash
cd AccessiCheck
```

### Step 3: Install Dependencies

```bash
npm install
```

### Step 4: Configure Environment Variables

Create a `.env` file in the project root directory.

```env
GEMINI_API_KEY=your_gemini_api_key
```

Configure Firebase credentials according to your backend authentication setup.

**Important:** Never upload API keys, service-account credentials, or other sensitive information to GitHub.

### Step 5: Start the Backend Server

```bash
node server.js
```

The backend server runs at:

```text
https://accessicheck-u9la.onrender.com
```

## 🔍 How It Works

1. The user accesses the AccessiCheck platform.
2. The user authenticates through Firebase Authentication.
3. The user submits a website URL for accessibility evaluation.
4. The backend processes the audit using Google Lighthouse.
5. Accessibility results are presented through the platform.
6. Users can consult the AI Assistant for explanations and improvement suggestions.
7. Users can review audit information and explore accessibility improvements.

## 🎯 Project Objectives

- Promote awareness of digital accessibility.
- Help developers identify website accessibility barriers.
- Simplify understanding of WCAG guidelines.
- Integrate AI to provide accessible development guidance.
- Encourage inclusive and user-friendly website design.

## 🔮 Future Enhancements

- Automated accessibility improvement suggestions.
- More comprehensive WCAG compliance analysis.
- Historical audit comparison and tracking.
- Enhanced accessibility reporting.
- Expanded support for accessibility testing tools.
- Additional AI-powered recommendations.


## 📄 License

This project is developed for academic and educational purposes.

---

<p align="center">
  <strong>AccessiCheck – Building a More Inclusive Digital World.</strong>
</p>
