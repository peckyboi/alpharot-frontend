# AlphaRot

A reverse TikTok-style learning platform for understanding Gen Alpha "brainrot" content. Learn to identify and categorize different types of slop through an engaging, reinforcement-based experience.

## Overview

AlphaRot helps users understand Gen Alpha internet culture and content trends (commonly referred to as "slop" or "brainrot"). Instead of traditional learning methods, users learn through exposure and interactive quizzes embedded in a TikTok-like video feed.

## Key Features

### Home Feed
- TikTok-style infinite scroll video feed
- Shows videos from all categories the user has already learned
- Videos can belong to multiple slop categories simultaneously

### Trending / Dictionary
- Browse all available slop categories with definitions and examples
- Discover new trends and content types
- AI-generated slop tab for additional content

### Learning Mode
When a user selects a category from Trending:
1. **Definition Display** — shows the category definition before starting
2. **Focused Feed** — replaces the home feed with videos from that category only
3. **Interactive Quizzes** — periodic quizzes ask users to identify whether a video belongs to the category, reinforcing learning through exposure
4. **Boss Battle** — gamified final quiz challenge to complete a category
5. **Progress Tracking** — progress bar advances on correct answers; completed categories move to the Completed tab

### Completed Tab
- View all completed slop categories
- Revisit videos and take practice quizzes for reinforcement

### Achievements & Badges
- Earn badges for completing multiple categories
- Sort and track slop by year

### Contributor Portal
- Apply to become a contributor
- Upload videos tagged with slop categories
- Multi-step upload flow with async video processing and job status tracking
- Circuit breaker system controlled by admins to pause uploads

### Forum
- Community discussion platform organized by slop categories (Skibidi, Rizz, Sigma, Ohio, etc.)
- Create threads, post replies, and like content

### Moderation System
- **Video Review**: Moderators approve or reject uploaded content
- **Dictionary Management**: Moderators vet and manage definitions and examples
- **Content Flagging**: Users can flag videos; moderators review flagged content
- **User Management**: Moderators can ban/unban users
- **Tag Management**: Moderators manage slop category tags

### Admin Dashboard
- Quiz management (create, edit, delete quizzes)
- Circuit breaker control for video uploads
- Contributor application approvals

## Tech Stack

| Category | Technology |
|---|---|
| Framework | React 19, Vite 7 |
| Styling | Tailwind CSS 4, shadcn/retroUI, Radix UI |
| Icons | Lucide React |
| Routing | React Router DOM v7 |
| State / Data Fetching | TanStack React Query v5, Axios |
| Authentication | Firebase v12 (Email/Password, Google OAuth) |
| Video Playback | React Player, HLS.js |
| Notifications | Sonner |

## Project Structure

```
src/
├── main.jsx              # Entry point, React Query setup
├── App.jsx               # Router and top-level layout
├── components/           # Reusable UI components
│   ├── auth/             # Login, signup, email verification
│   ├── contributor/      # Upload flow, video details
│   ├── layout/           # Header, Sidebar, Layout wrapper
│   ├── moderation/       # Moderation modals
│   ├── quiz-management/  # Quiz UI and management
│   ├── router/           # Route guards (Protected, Admin, Moderator, etc.)
│   └── retroui/          # shadcn-style UI primitives (50+ components)
├── pages/                # Full page components (23 pages)
├── services/             # Axios-based API service modules (14 services)
├── queries/              # TanStack Query hooks
├── config/
│   └── firebase.js       # Firebase initialization
├── constants/            # App-wide constants
├── lib/                  # Utility functions (cn, etc.)
└── utils/                # Formatters and helpers
```

## User Roles

| Role | Access |
|---|---|
| **User** | Home feed, trending, forum, dictionary, contributor application |
| **Contributor** | All user access + video upload portal |
| **Moderator** | All contributor access + user management, video review, tag/dictionary management, moderation queue |
| **Admin** | All moderator access + quiz management, circuit breaker control |

## Getting Started

### Prerequisites

- Node.js 18+
- npm

### Installation

1. Clone the repository and navigate to the frontend directory:
   ```bash
   cd alpharot-frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables by copying the example file:
   ```bash
   cp .env.example .env
   ```

4. Update `.env` with your values:
   ```env
   VITE_API_URL=http://localhost:8080/api
   ```

   > For production, point `VITE_API_URL` to your deployed backend (e.g. `https://your-backend.com/api`).

5. Start the development server:
   ```bash
   npm run dev
   ```
   The app runs at `http://localhost:5173` by default.

### Firebase Setup

The Firebase project is pre-configured in `src/config/firebase.js`. If you need to use your own Firebase project:

1. Create a project at [Firebase Console](https://console.firebase.google.com)
2. Enable **Authentication** with Email/Password and Google providers
3. Enable **Firestore**
4. Replace the config values in `src/config/firebase.js` with your project's credentials

### Backend

This frontend requires the AlphaRot backend API. Set `VITE_API_URL` to point to a running backend instance. The backend handles:
- User authentication verification
- Video processing and storage
- Forum, dictionary, moderation, and quiz data

## Available Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build locally |
| `npm run lint` | Run ESLint |
