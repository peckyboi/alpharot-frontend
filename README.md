# AlphaRot 🧠💀

A reverse TikTok-style learning platform for understanding Gen Alpha "brainrot" content. Learn to identify and categorize different types of slop through an engaging, reinforcement-based learning experience.

## 📖 Overview

AlphaRot is an educational app that helps users understand Gen Alpha internet culture and content trends (commonly referred to as "slop" or "brainrot"). Instead of traditional learning methods, users learn through exposure and interactive quizzes embedded in a TikTok-like video feed.

## ✨ Key Features

### 🏠 Home Feed
- **Personalized Video Feed**: Shows videos from all categories the user has already learned
- **Doomscroll Experience**: TikTok-style infinite scroll interface
- **Smart Recommendations**: Algorithm-based video suggestions based on user behavior and reactions
- **Multi-Category Support**: Videos can belong to multiple slop categories

### 📈 Trending
- Browse all available slop categories
- Discover new trends and content types
- View category definitions and examples

### 🎓 Learning Mode
When users select a category from Trending:

1. **Definition Display**: First shows the definition of the selected category
2. **Focused Feed**: Temporarily replaces home feed with videos only from that category
3. **Interactive Quizzes**: After a certain number of scrolls, the feed pauses with quiz questions
   - Users identify whether a video belongs to the selected category
   - Reinforcement-based learning through exposure rather than memorization
   - Helps users understand slop variations beyond cookie-cutter definitions
4. **Progress Tracking**: 
   - Progress bar increases with correct answers
   - Completed categories move to the "Completed" tab

### ✅ Completed Tab
- View all completed slop categories
- Revisit category videos with practice quiz questions
- Reinforce learning through continued exposure

### 🏆 Achievements (Planned)
- Sort slop by year
- Earn badges for completing multiple categories from specific years
- Track learning milestones

### 🎬 Video Management
- **Categorization**: Videos are uploaded and tagged with slop categories
- **Multi-Category Support**: Videos can belong to multiple categories simultaneously
- **Source Attribution**: Video sources and definitions can be scraped from the internet (legality to be verified)

### 👮 Moderation System
- **Contributor Uploads**: Content uploaded by approved contributors
- **Moderator Review**: Moderators vet content and definitions to ensure:
  - No random AI-generated slop
  - Content is part of actual trends
  - No harmful or inaccurate content
- **Recategorization**: Moderators can recategorize miscategorized videos

## Tech Stack

- **React 19** - UI library
- **Vite 7** - Build tool and dev server
- **Tailwind CSS 4** - Utility-first CSS framework
- **Lucide React** - Icon library


## Getting Started

### Prerequisites

- Node.js 18+ and npm

### Installation

1. Navigate to the frontend directory (when created)
```bash
cd alpharot-frontend
```

2. Install dependencies
```bash
npm install
```

3. Start the development server
```bash
npm run dev
```

4. Build for production
```bash
npm run build
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build locally
- `npm run lint` - Run ESLint
