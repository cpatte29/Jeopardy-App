# Buzzinga! - Jeopardy-Style Game Show App

A locally-hosted Jeopardy game app with real-time buzzing. Players join from their phones by scanning a QR code or entering a game PIN.

## Quick Start

### Prerequisites
- **Node.js 18+** — Download from https://nodejs.org
- All devices must be on the **same Wi-Fi network**

### Installation

```bash
cd buzzinga
npm run setup
```

### Run the App

```bash
npm start
```

This starts both the backend (port 3001) and frontend (port 5173).

The console will show your local network URL:
```
🎮 Buzzinga Server Running!
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Local:    http://localhost:3001
  Network:  http://192.168.1.25:3001
  Players join at: http://192.168.1.25:5173
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

Open **http://localhost:5173** in your browser to access the host dashboard.

## How to Play

### Host (Laptop/Desktop)
1. Open http://localhost:5173
2. Create a game with categories, clues, and point values
3. Click "Play Solo" or "Play Teams" to start a session
4. Share the QR code or PIN with players
5. Run the game from the host dashboard

### Players (Phones)
1. Connect to the same Wi-Fi as the host
2. Scan the QR code or go to the join URL shown on the host screen
3. Enter your name (and pick a team if in team mode)
4. Use the big red BUZZ button when buzzers are open

## Features

### Game Creation
- Custom categories, point values, and question counts
- Daily Double support
- Final Jeopardy
- Media attachments (images, video, audio, YouTube)
- Import/export games as JSON
- Save game templates

### Gameplay
- Classic Jeopardy board with categories and dollar values
- Host controls: select clues, open/lock buzzers, mark correct/incorrect
- Server-authoritative buzz order with exact timestamps
- Buzz queue with full order display
- Configurable buzzer timer (10-60 seconds)
- Automatic scoreboard updates
- Daily Double with player wagers
- Final Jeopardy with wagers and answers
- Score adjustment by host

### Buzzer Modes
- **Buzz Queue** (default): All players can buzz; host works through queue
- **First Only**: First buzz locks everyone else
- **Team Buzz**: Each team gets one buzz per question

### Media Support
- Images: PNG, JPG, GIF, WebP
- Video: MP4, WebM, MOV
- Audio: MP3, WAV, OGG, M4A
- YouTube embeds via URL
- Drag-and-drop upload
- Files stored locally in `server/uploads/`

## Socket.io Events

### Host → Server
| Event | Description |
|-------|-------------|
| `session:join` | Join a session room |
| `game:start` | Start the game |
| `clue:select` | Select a clue from the board |
| `buzzer:open` | Open buzzers for players |
| `buzzer:lock` | Lock all buzzers |
| `answer:correct` | Mark answer correct (+points) |
| `answer:incorrect` | Mark answer incorrect (-points) |
| `clue:skip` | Skip clue, return to board |
| `daily-double:wager` | Submit Daily Double wager |
| `final-jeopardy:start` | Begin Final Jeopardy |
| `final-jeopardy:judge` | Judge a Final Jeopardy answer |
| `settings:update` | Update game settings |
| `score:adjust` | Manually adjust a player's score |
| `game:end` | End the game |

### Player → Server
| Event | Description |
|-------|-------------|
| `buzzer:buzz` | Player buzzes in |
| `final-jeopardy:wager` | Submit FJ wager |
| `final-jeopardy:answer` | Submit FJ answer |

### Server → All
| Event | Description |
|-------|-------------|
| `game:state` | Full game state update |
| `game:started` | Game has started |
| `clue:show` | Display a clue |
| `buzzer:opened` | Buzzers are open |
| `buzzer:locked` | Buzzers are locked |
| `buzzer:first` | First buzz received |
| `buzzer:queue` | Updated buzz order |
| `buzzer:next` | Next player in queue |
| `buzzer:reopened` | Buzzers reopened after incorrect |
| `answer:result` | Answer judged correct/incorrect |
| `scores:update` | Updated scores |
| `game:daily-double` | Daily Double revealed |
| `final-jeopardy:started` | FJ phase started |
| `game:over` | Game ended, final standings |

## Database

SQLite database stored at `server/buzzinga.db`. Tables:
- `games` — Game definitions
- `categories` — Categories per game
- `clues` — Questions/answers per category
- `final_jeopardy` — Final Jeopardy per game
- `game_sessions` — Active/completed game sessions
- `players` — Players in sessions
- `teams` — Teams in sessions
- `game_templates` — Saved game templates

## Tech Stack

- **Frontend**: React 18 + TypeScript + Vite + TailwindCSS + Framer Motion
- **Backend**: Node.js + Express + TypeScript
- **Real-time**: Socket.io
- **Database**: SQLite via better-sqlite3
- **QR Codes**: qrcode library
- **Media**: multer for file uploads

## Project Structure

```
buzzinga/
├── package.json              # Root scripts (setup, dev, start)
├── server/
│   ├── src/
│   │   ├── index.ts          # Express + Socket.io server
│   │   ├── db.ts             # SQLite database setup
│   │   ├── routes/
│   │   │   ├── games.ts      # Game CRUD + import/export
│   │   │   ├── sessions.ts   # Session + player management
│   │   │   ├── media.ts      # File upload handling
│   │   │   └── templates.ts  # Game template storage
│   │   ├── socket/
│   │   │   └── handlers.ts   # All Socket.io event handlers
│   │   └── utils/
│   │       └── network.ts    # Local IP detection + PIN generation
│   └── uploads/              # Media file storage
│       ├── images/
│       ├── videos/
│       └── audio/
├── client/
│   ├── src/
│   │   ├── App.tsx           # Routes
│   │   ├── main.tsx          # Entry point
│   │   ├── index.css         # Tailwind + custom styles
│   │   ├── types/index.ts    # TypeScript interfaces
│   │   ├── utils/
│   │   │   ├── api.ts        # REST API client
│   │   │   └── sounds.ts     # Sound effects (Web Audio API)
│   │   ├── hooks/
│   │   │   └── useSocket.ts  # Socket.io React hook
│   │   └── components/
│   │       ├── host/
│   │       │   ├── Home.tsx           # Game list + dashboard
│   │       │   ├── GameEditor.tsx     # Create/edit games
│   │       │   ├── HostLobby.tsx      # QR code + player list
│   │       │   └── HostGame.tsx       # Main game controls
│   │       ├── player/
│   │       │   ├── PlayerJoin.tsx     # Join screen (phone)
│   │       │   └── PlayerGame.tsx     # Buzzer + FJ (phone)
│   │       ├── game/
│   │       │   ├── JeopardyBoard.tsx  # Category/value grid
│   │       │   ├── ClueDisplay.tsx    # Full-screen clue
│   │       │   ├── Scoreboard.tsx     # Player/team scores
│   │       │   ├── FinalJeopardyHost.tsx
│   │       │   └── GameOver.tsx       # Winner screen
│   │       ├── media/
│   │       │   ├── MediaUpload.tsx    # Drag-and-drop upload
│   │       │   └── MediaPlayer.tsx    # Image/video/audio/YT
│   │       └── common/
│   │           └── Timer.tsx          # Countdown timer bar
│   └── index.html
└── README.md
```

## Troubleshooting

### Players can't connect
1. Ensure all devices are on the **same Wi-Fi network**
2. Check that your firewall allows ports 3001 and 5173
   - **Windows**: Allow Node.js through Windows Firewall (it will prompt you)
   - **Mac**: System Settings → Network → Firewall → allow Node.js
3. Try the IP address shown in the server console
4. Some public/guest Wi-Fi networks block device-to-device communication — use a home or private network

### Port already in use
```bash
# Find and kill the process on the port
# Mac/Linux:
lsof -i :3001
kill -9 <PID>

# Windows:
netstat -ano | findstr :3001
taskkill /PID <PID> /F
```

### Database issues
Delete `server/buzzinga.db` and restart — the database is auto-created.

### Media not showing
- Check that files exist in `server/uploads/`
- Ensure the file format is supported (PNG, JPG, GIF, MP4, MP3, WAV)
- Video files over 100MB are rejected by default

## Testing with Phones

1. Start the app: `npm start`
2. On your laptop, open http://localhost:5173
3. Create a game and start a session
4. On the lobby screen, you'll see a QR code and PIN
5. On your phone:
   - Make sure you're on the same Wi-Fi as the laptop
   - Scan the QR code with your camera app, OR
   - Open your phone's browser and type the URL shown (e.g., http://192.168.1.25:5173/join/123456)
6. Enter your name and join
7. Your phone becomes a buzzer — the big red BUZZ button appears when the host opens buzzers

## Platform Notes

### Windows
- Install Node.js from https://nodejs.org (LTS recommended)
- Open Command Prompt or PowerShell, navigate to the buzzinga folder
- Run `npm run setup` then `npm start`
- Windows Firewall will ask to allow Node.js — click "Allow"
- Find your IP: run `ipconfig` and look for "IPv4 Address" under your Wi-Fi adapter

### Mac
- Install Node.js from https://nodejs.org or via Homebrew: `brew install node`
- Open Terminal, navigate to the buzzinga folder
- Run `npm run setup` then `npm start`
- If firewall blocks connections: System Settings → Network → Firewall → Allow Node.js
- Find your IP: run `ifconfig | grep "inet " | grep -v 127.0.0.1`
