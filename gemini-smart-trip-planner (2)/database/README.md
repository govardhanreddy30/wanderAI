# WanderAI Database & Cloud Architecture

This directory (`database/`) contains the database schemas, blueprints, and Cloud Firestore security rules for WanderAI.

## Contents
- **[firestore.rules](file:///C:/Users/D.MANJUNATH REDDY/Downloads/WanderAI_Gradle_Fixed/gemini-smart-trip-planner (2)/database/firestore.rules)**: Production-ready Firestore security rules ensuring authenticated users can only access and modify their own user profile, saved trips, and chat threads.
- **[firebase-blueprint.json](file:///C:/Users/D.MANJUNATH REDDY/Downloads/WanderAI_Gradle_Fixed/gemini-smart-trip-planner (2)/gemini-smart-trip-planner (2)/database/firebase-blueprint.json)**: JSON schema specification defining Firestore collections (`UserProfile`, `SavedTrip`, `ChatThread`, `ChatMessage`) and hierarchical relationships.

## Firestore Collections Hierarchy
```text
/users/{userId}
  ├── /savedTrips/{tripId}
  └── /chatThreads/{threadId}
        └── /messages/{messageId}
```
