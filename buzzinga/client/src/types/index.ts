export interface Clue {
  id: string;
  question: string;
  answer: string;
  value: number;
  orderNum: number;
  isDailyDouble: boolean;
  mediaType?: string | null;
  mediaUrl?: string | null;
  categoryId: string;
}

export interface Category {
  id: string;
  name: string;
  orderNum: number;
  gameId: string;
  clues: Clue[];
}

export interface FinalJeopardy {
  id: string;
  category: string;
  question: string;
  answer: string;
  mediaType?: string | null;
  mediaUrl?: string | null;
  gameId: string;
}

export interface Game {
  id: string;
  title: string;
  description?: string;
  categories: Category[];
  finalJeopardy?: FinalJeopardy | null;
  createdAt: string;
  updatedAt: string;
}

export interface Team {
  id: string;
  name: string;
  color: string;
  score: number;
  sessionId: string;
  players?: Player[];
}

export interface Player {
  id: string;
  name: string;
  score: number;
  sessionId: string;
  teamId?: string | null;
  team?: Team | null;
}

export interface GameSession {
  id: string;
  pin: string;
  gameId: string;
  game: Game;
  status: string;
  teamMode: boolean;
  players: Player[];
  teams: Team[];
  joinUrl?: string;
  qrCode?: string;
}

export interface BuzzEntry {
  playerId: string;
  playerName: string;
  teamId?: string;
  teamName?: string;
  timestamp: number;
}

export interface GameState {
  sessionId: string;
  status: string;
  buzzersOpen: boolean;
  buzzQueue: BuzzEntry[];
  currentClue: Clue | null;
  revealedClues: string[];
  currentBuzzerIndex: number;
  allowBuzzQueue: boolean;
  timerDuration: number;
  timerRunning: boolean;
  timerEnd: number | null;
  dailyDoubleWager: number | null;
  finalJeopardyWagers: Record<string, number>;
  finalJeopardyAnswers: Record<string, string>;
  teamBuzzedThisQuestion: string[];
  teamBuzzMode: boolean;
}
