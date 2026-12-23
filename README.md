# DevTrack — GitHub Developer Analytics

A responsive developer analytics dashboard built with React, TypeScript, Vite and the GitHub REST API.

## Features
- Search public GitHub users
- Profile metrics and repository overview
- Recent public activity heatmap (not the official contributions graph)
- Top languages by repository count
- Public repository list and profile comparison
- Responsive dark interface

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Build for production

```bash
npm run build
npm run preview
```

## API note
Uses unauthenticated GitHub REST API endpoints. GitHub applies rate limits to unauthenticated requests. The activity heatmap visualizes recent public events returned by `/users/{username}/events/public`; it does not represent the complete contribution calendar. Private activity is not accessible.

## Suggested next improvements
- Add GitHub OAuth for higher API limits and private account insights with user consent.
- Add persistent comparison history.
- Add tests for API error handling and UI states.
- Add accessibility checks and automated CI.

## License
MIT
