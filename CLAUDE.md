# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Hakubun is a cross-platform Japanese learning app built with React, Ionic, and Capacitor that integrates with WaniKani's API. It's a web-based application that runs natively on iOS and Android, focusing on SRS-based learning through reviews and lessons.

**WaniKani** is an SRS (Spaced Repetition System) service for learning Japanese radicals, kanji, and vocabulary. Users progress through 60 levels, reviewing items at increasing intervals based on their performance. Hakubun acts as a third-party client for WaniKani, providing an alternative interface for completing lessons and reviews.

## Development Commands

### Starting the App

```bash
# Web development (recommended for general development)
npm run start
# App available at http://localhost:5173/

# iOS simulator with hot reload (requires two terminals)
npm run start-exposed  # Terminal 1
npm run ios-live-reload  # Terminal 2

# Android simulator with hot reload (requires two terminals)
npm run start-exposed  # Terminal 1
npm run android-live-reload  # Terminal 2
```

### Testing

```bash
# Run all tests in watch mode
npm run test

# Run tests with coverage
npm run coverage
```

**Note**: To run a single test file, use:
```bash
npx vitest src/path/to/file.test.tsx
```

### Code Quality

```bash
# Check formatting
npm run check-format

# Fix formatting
npm run format

# Lint (all warnings and errors)
npm run lint

# Lint (errors only)
npm run lint-err-only

# TypeScript type checking
npm run tsc-check
```

### Building

```bash
# Build for production
npm run build
```

## Architecture

### Core Technologies

- **React 18** with TypeScript (strict mode enabled)
- **Vite** for build tooling
- **Ionic/React** for mobile UI components
- **Capacitor** for native iOS/Android functionality
- **Vitest** + React Testing Library for testing
- **TanStack Query** for server state management
- **Zustand** for client state management
- **Styled Components** for styling
- **MSW** (Mock Service Worker) for API mocking in tests

### Project Structure

```
src/
├── api/              # API clients (WaniKani, Jotoba, Octokit)
├── components/       # React components (one per directory)
├── contexts/         # React contexts (Theme, TabBarHeight, BottomSheet)
├── hooks/            # Custom React hooks organized by domain
│   ├── assignments/  # Assignment-related hooks
│   ├── subjects/     # Subject-related hooks
│   ├── study-materials/
│   └── user/
├── pages/            # Top-level page components
├── navigation/       # React Router routes and navigation logic
├── services/         # Business logic and utility services
├── stores/           # Zustand stores for global state
├── types/            # TypeScript type definitions
├── styles/           # Global styles and theme
└── testing/          # Test setup and utilities
```

### State Management Pattern

The app uses a hybrid state management approach:

1. **Zustand Stores** (`src/stores/`): Client-side state with persistence
   - Each store has a main file (`.ts`), facade (`.facade.ts`), and tests (`.test.ts`)
   - Facades provide hooks that combine store state with TanStack Query data
   - Key stores: `useAssignmentQueueStore`, `useAuthTokenStore`, `useUserInfoStore`, `useUserSettingsStore`

2. **TanStack Query**: Server state and caching
   - Query hooks are in `src/hooks/` organized by domain (assignments, subjects, etc.)
   - Centralized error handling in `ApiQueryService`

3. **React Context**: UI state (theme, tab bar height, bottom sheet state)

### Key Architectural Patterns

#### Assignment Queue System

The heart of the review/lesson system:

- **AssignmentQueueItem** (`types/AssignmentQueueTypes.ts`): Core data structure combining Subject + Assignment with review state
- **AssignmentQueueService** (`services/AssignmentQueueService/`): Business logic for queue management, answer validation, and review completion
- **useAssignmentQueueStore**: Manages the queue state, current index, and session progress
- Review types: "reading" and "meaning" cards are created for each item and can be ordered differently

#### WaniKani API Integration

**Official API Documentation**: https://docs.api.wanikani.com/20170710/

The app integrates with WaniKani's REST API (version 20170710):

- **Authentication**: Bearer token (stored in `useAuthTokenStore`, set via axios interceptors in `ApiConfig.ts`)
- **Rate Limiting**: 60 requests per minute
- **WaniKaniAPI** (`api/WaniKaniApi.ts`): All WaniKani API calls
  - `getUser()`: Fetch user information and subscription level
  - `getAssignmentsAvailForReview()`: Get subjects ready for review
  - `getLessons()`: Get subjects available for lessons
  - `getSubjectsByLevel()`: Fetch subjects for a specific level
  - `postReview()`: Submit review results
  - `postStartAssignment()`: Mark lesson as started
- **PagingAPI** (`api/PagingApi.ts`): Handles cursor-based pagination (max 500-1000 items per page)
  - `iterateOverPages()`: Automatically fetches all pages for a resource
  - `combinePages()`: Merges paginated responses into a single collection

**Key WaniKani Resources Used**:
- **Subjects**: Radicals, kanji, vocabulary, kana_vocabulary with meanings, readings, components, and visual data
- **Assignments**: Track user's progress through 9 SRS stages (Lesson → Apprentice 1-4 → Guru 1-2 → Master → Enlightened → Burned)
- **Reviews**: Submit user answers to update assignment SRS stages
- **Study Materials**: User-created meaning synonyms and notes

**Data Transformation**:
- API returns "PreFlattened" types (e.g., `PreFlattenedAssignment`, `PreFlattenedSubject`)
- These are transformed into app types that combine subject and assignment data into `AssignmentQueueItem` for the review/lesson queue

#### Component Organization

- Each component has its own directory with the component file and optional test file
- Components use styled-components for styling
- Ionic components are used for mobile-optimized UI elements
- Complex components often have accompanying service files for business logic

### Testing Patterns

- Tests use Vitest with React Testing Library
- MSW handlers in `src/testing/` mock WaniKani API responses
- Follow existing test patterns: render component, interact with user events, assert outcomes
- Zustand stores have dedicated tests with mock implementations

### Mobile Considerations

- **Capacitor plugins** provide native functionality (Keyboard, Haptics, StatusBar, etc.)
- **capacitor.config.ts**: Configure app ID, web directory, and development server URL
- For iOS/Android debugging:
  - iOS: Use Safari Web Inspector (Develop menu → iOS device → IP address)
  - Android: Use chrome://inspect/#devices
- The app uses native-like gestures and animations for mobile feel

### Important Constraints

- **WaniKani API**:
  - All operations require a valid authentication token (obtained from WaniKani user settings)
  - Rate limited to 60 requests per minute
  - See official docs: https://docs.api.wanikani.com/20170710/
- **capacitor.config.ts** server URL (line 16) may need updating for your local network when using simulators with hot reload
- The app uses strict TypeScript mode - all types must be properly defined
- Components should be responsive and work on both web and mobile platforms
- Pitch accent data comes from Jotoba API (separate from WaniKani)

## Development Notes

- Prefer using `Read` tool over bash commands for file operations
- The project uses styled-components - style definitions should follow existing patterns
- When adding new components, follow the one-component-per-directory structure
- API responses from WaniKani are paginated - use `PagingAPI.iterateOverPages()` to handle this
- Session state (reviews/lessons in progress) should be carefully managed to avoid data loss
- The app logs errors to Sentry and user behavior to LogRocket in production

## Formatting Conventions

- Use Prettier (`.prettierrc` config) for code formatting
- Install Prettier VS Code extension for format-on-save
- TypeScript strict mode is enabled - handle null/undefined explicitly
- Follow existing naming conventions: PascalCase for components, camelCase for functions/variables
