
export type Suit = '♠' | '♥' | '♦' | '♣';
export type Rank = '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K' | 'A';

export interface CardData {
  rank: Rank;
  suit: Suit;
}

export enum GameStage {
  PRE_FLOP = 'Pre-Flop',
  FLOP = 'Flop',
  TURN = 'Turn',
  RIVER = 'River',
  SHOWDOWN = 'Showdown',
  GAME_OVER = 'Game Over'
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export interface GameState {
  deck: CardData[];
  playerHand: CardData[];
  aiHand: CardData[];
  communityCards: CardData[];
  pot: number;
  stage: GameStage;
  progress: number;
  bluffMeter: number;
  feedback: string;
  chatHistory: ChatMessage[];
  thumbRules: string[];
  isProcessing: boolean;
  jaxReaction: string;
  
  // Economy & Betting
  playerChips: number;
  aiChips: number;
  playerBet: number; // Amount put in current street
  aiBet: number;     // Amount put in current street
  winner: 'player' | 'jax' | 'split' | null;
  
  // Logic Memory
  handLog: string[]; // Tracks actions within the current hand (e.g. "Player raises", "Jax calls")
  isHandEvaluated: boolean;
}

export interface CoachResponse {
  feedback: string;
  jaxAction: string;
  bluffChange: number;
  progressChange: number;
  newRule?: string;
  winner?: 'player' | 'jax' | 'split' | null; // AI determines winner at showdown/fold
}

export interface ChatResponse {
  text: string;
  newRule?: string;
}
