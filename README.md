# ApexHelper - Field Sales & Store Intelligence Platform for Regional Managers 🎯

ApexHelper is a field-sales execution and store intelligence platform built specifically for Regional Managers working in the consumer durables industry. It helps track showroom opportunities, manage store onboarding, monitor EW/AMC performance, plan visits, capture field insights, and prioritize high-potential stores from a single dashboard.

## 🌟 Key Features

*   **Action Center Dashboard**: A real-time overview of your personal pipeline, displaying KPI cards for total stores, achieved warranties, and live conversion rates.
*   **My Confidence Stores**: A dedicated pipeline allowing managers to manually curate and track stores they are personally confident will generate high business volume. Features inline, rapid-editing capabilities.
*   **Store Management**: Detailed tracking of store owners, contacts, addresses, current funnel statuses, and available vs. onboarded brands.
*   **AI Assistant Integration**: Features intelligent tooling and voice-note capabilities to assist in logging showroom visits and parsing insights directly into the CRM.
*   **Data Export**: One-click functionality to export your filtered, essential pipeline data into clean CSV files for external reporting.
*   **Modern UI**: Built with a sleek, dark-themed responsive interface using CSS Grid/Flexbox and Lucide icons.

## 🛠️ Technology Stack

**Frontend:**
*   React (Vite)
*   Lucide React (Icons)
*   Vanilla CSS (Modern Dark UI)

**Backend:**
*   Node.js & Express.js
*   MongoDB (Mongoose ODM)
*   RESTful API Architecture

## 🚀 Getting Started

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) and [MongoDB](https://www.mongodb.com/) installed on your machine.

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/ydvanuragcreates/ApexHelper.git
   cd ApexHelper
   ```

2. **Install Frontend Dependencies:**
   ```bash
   npm install
   ```

3. **Install Backend Dependencies:**
   ```bash
   cd server
   npm install
   ```

4. **Environment Setup:**
   Create a `.env` file in the `server/` directory and add your MongoDB connection string and necessary API keys:
   ```env
   MONGO_URI=your_mongodb_connection_string
   PORT=5000
   ```

### Running the Application Locally

You will need to run both the frontend and backend servers simultaneously.

**Start the Backend (from the `server/` directory):**
```bash
npm run dev
```

**Start the Frontend (from the root directory):**
```bash
npm run dev
```

The application will now be running on `http://localhost:5173`.
