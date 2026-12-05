# BloomSpace

A cross-platform flower shopping and floral decoration application.

## Project Structure

- `mobile/` - React Native customer application built with Expo.
- `admin/` - React web admin dashboard (planned).
- `backend/` - Express API for secure Pl@ntNet flower identification.
- `functions/` - Firebase Cloud Functions (planned).
- `docs/` - Project documentation.

## Mobile App Setup

1. Install Node.js LTS.
2. Clone this repository.
3. Open the `mobile` folder in a terminal.
4. Install dependencies:

   ```bash
   npm install
   ```

5. Start Expo:

   ```bash
   npx expo start
   ```

The mobile app currently uses Expo SDK 57 and JavaScript.

## Current Mobile Features

- Flower catalogue, categories, search, and flower care details.
- Camera and gallery photo selection.
- Pl@ntNet identification API integration (requires a private API key and a deployed backend).
- Live weather and weather-based plant care guidance.
- Local favourites and recent identification history saved on the device.

## Backend Setup

See [backend/README.md](backend/README.md) for local setup and Pl@ntNet API configuration.

## Mobile Environment

Copy `mobile/.env.example` to `mobile/.env` and set `EXPO_PUBLIC_API_URL` to your backend URL. Never put private API keys in the Expo app.
