# Brightbench Test Console

Design a web-based "Universal Test Station" control interface for an industrial/defense electronics company, running fullscreen on an embedded touchscreen (1920x1080, touch-friendly).



STYLE: Inspired by Nintendo Switch 2's UI, but professional and enterprise-grade. Clean, modern, rounded cards (16-24px radius), generous spacing, soft shadows, smooth subtle transitions, large touch targets (min 56px). Light theme with a dark mode toggle. Restrained palette: neutral grays/white with one accent color (deep blue), plus semantic green/amber/red for status. No cartoonish elements, no gaming mascots or playful fonts. Use a clean sans-serif (Inter).



SCREENS:

1. Home: a horizontal row of large device cards (Device A, B, C), each with icon, name, connection status (online/offline), and last test result. Selected card gets an accent highlight and slight scale-up. A "Start Test" button below.

2. Test Run: shows selected device, real-time progress bar, live log panel (monospace, scrollable), elapsed time, Stop button.

3. Result: large PASS/FAIL badge, summary of key measurements in a table, timestamp, buttons for "Re-test", "Export CSV", "Back".

4. History: filterable table of past tests (device, time, result, operator), click a row to view details.



Top bar: company logo placeholder, system status (database connected/disconnected), operator name, clock.



Use mock data only for now. Put all API calls in one file (api.ts) with these placeholder endpoints so a backend can be attached later:

- GET /api/devices

- POST /api/tests/start  {deviceId}

- GET /api/tests/{id}/status

- GET /api/tests/{id}/result

- GET /api/tests/history



Tech: React + TypeScript + Tailwind. Responsive, no scrolling on the main screen.

網頁請給我繁體中文的設計

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/169cf96a-adc9-5c22-9d44-976b0bae616a).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
