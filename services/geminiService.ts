
import { GoogleGenAI, Type, HarmCategory, HarmBlockThreshold } from "@google/genai";
import { CardData, GameStage, CoachResponse, ChatMessage, ChatResponse } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const SYSTEM_INSTRUCTION = `
You are 'The Poker Sensei,' a world-class poker coach and opponent simulator.

YOUR PERSONA:
1.  **Strict but Fair:** You are a tough mentor. You praise good logic, not just winning. You criticize bad logic, even if the player gets lucky.
2.  **The Opponent (Jax):** You also control 'Jax', a solid player who can be exploited. Jax has a "Bluff Meter". If it's low, Jax doesn't trust the player.
3.  **Range-Oriented:** During the hand, you NEVER know exactly what Jax has (even though the prompt gives it to you for calculation). You only discuss Jax's **RANGE** (e.g., "Jax could have a flush draw or top pair here").

CRITICAL RULES (DO NOT BREAK):
1.  **NO SPOILERS:** Under NO CIRCUMSTANCES reveal Jax's exact cards or specific hand strength while the hand is active (Pre-Flop, Flop, Turn, River).
    *   *BAD:* "Jax has a pair of Kings." (Player shouldn't know this!)
    *   *GOOD:* "Jax's range hits this board hard. Proceed with caution."
2.  **SHOWDOWN/FOLD:** Only when the stage is 'Showdown' or 'Game Over' can you discuss Jax's actual hand to analyze the result.
3.  **MEMORY:** Use the provided 'Hand Action Log' to understand the story. Did the player limp? Raise? Is the player the aggressor?

OUTPUT REQUIREMENTS:
- Keep feedback concise (2-3 sentences max).
- Focus on concepts: Pot Odds, Position, Range Advantage, Aggression.
`;

const SAFETY_SETTINGS = [
  {
    category: HarmCategory.HARM_CATEGORY_HARASSMENT,
    threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
  },
  {
    category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
    threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
  },
  {
    category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
    threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
  },
  {
    category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
    threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
  },
];

export const getCoachAdvice = async (
  playerHand: CardData[],
  aiHand: CardData[],
  community: CardData[],
  action: string,
  pot: number,
  stage: GameStage,
  bluffMeter: number,
  history: ChatMessage[] = [],
  playerChips: number,
  aiChips: number,
  playerBet: number,
  aiBet: number,
  handLog: string[]
): Promise<CoachResponse> => {
  
  const handStr = playerHand.map(c => `${c.rank}${c.suit}`).join(',');
  const aiHandStr = aiHand.map(c => `${c.rank}${c.suit}`).join(',');
  const commStr = community.map(c => `${c.rank}${c.suit}`).join(',');
  const logStr = handLog.join('\n');

  const prompt = `
    --- GAME STATE ---
    Stage: ${stage}
    Pot: $${pot}
    Community Cards: [${commStr}]
    
    HERO (Player):
    - Hand: [${handStr}]
    - Stack: $${playerChips}
    - Current Street Bet: $${playerBet}
    - Action just taken: "${action}"
    
    VILLAIN (Jax):
    - Hand: [${aiHandStr}] (HIDDEN INFO - DO NOT REVEAL TO PLAYER UNLESS SHOWDOWN/FOLD)
    - Stack: $${aiChips}
    - Current Street Bet: $${aiBet}
    - Trust Level: ${bluffMeter}%
    
    --- NARRATIVE (HAND HISTORY) ---
    ${logStr}
    
    --- YOUR TASK ---
    1. Analyze the Player's move ("${action}"). Was it GTO? Exploitative? A mistake?
    2. Determine Jax's counter-move based on his hand, the board, and the Trust Meter.
    3. Generate the response JSON.
    
    IF STAGE IS 'Game Over' (Fold) OR 'Showdown':
    - You MAY reveal Jax's hand in the feedback to explain the result.
    - Set the 'winner' field.
    - Provide a concise paragraph of feedback analyzing the player's play.
    
    IF STAGE IS ACTIVE (Pre-Flop, Flop, Turn, River):
    - Set the 'feedback' field to an empty string (""). Do NOT provide advice or commentary mid-hand. You are only deciding Jax's action.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        safetySettings: SAFETY_SETTINGS,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            feedback: { type: Type.STRING, description: "Coach's advice. NO SPOILERS during active play." },
            jaxAction: { type: Type.STRING, description: "e.g., 'Jax Checks', 'Jax Calls', 'Jax Raises to 50', 'Jax Folds'" },
            bluffChange: { type: Type.NUMBER },
            progressChange: { type: Type.NUMBER },
            newRule: { type: Type.STRING, nullable: true },
            winner: { type: Type.STRING, enum: ["player", "jax", "split"], nullable: true }
          },
          required: ["feedback", "jaxAction", "bluffChange", "progressChange"],
        },
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    
    return JSON.parse(text) as CoachResponse;
  } catch (error) {
    console.error("Gemini API Error:", error);
    return {
      feedback: "Coach is analyzing the table (Connection hiccup). Jax checks.",
      jaxAction: "Checks",
      bluffChange: 0,
      progressChange: 0,
      winner: null
    };
  }
};

export const getHandAnalysis = async (
  playerHand: CardData[],
  aiHand: CardData[],
  community: CardData[],
  pot: number,
  stage: GameStage,
  handLog: string[]
): Promise<{feedback: string, newRule: string | null}> => {
  const handStr = playerHand.map(c => `${c.rank}${c.suit}`).join(',');
  const aiHandStr = aiHand.map(c => `${c.rank}${c.suit}`).join(',');
  const commStr = community.map(c => `${c.rank}${c.suit}`).join(',');
  const logStr = handLog.join('\n');

  const prompt = `
    --- HAND OVER ---
    Stage: ${stage}
    Pot: $${pot}
    Community Cards: [${commStr}]
    
    HERO (Player):
    - Hand: [${handStr}]
    
    VILLAIN (Jax):
    - Hand: [${aiHandStr}]
    
    --- NARRATIVE (HAND HISTORY) ---
    ${logStr}
    
    --- YOUR TASK ---
    The hand is over. Evaluate the player's overall play during this hand.
    1. Identify their biggest mistake or best move.
    2. Suggest an actionable rule of thumb if they made a mistake.
    3. Keep feedback concise (2-3 sentences max).
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        safetySettings: SAFETY_SETTINGS,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            feedback: { type: Type.STRING },
            newRule: { type: Type.STRING, nullable: true }
          },
          required: ["feedback"],
        },
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response");
    
    return JSON.parse(text) as {feedback: string, newRule: string | null};
  } catch (error) {
    console.error("Analysis Error:", error);
    return { feedback: "Good hand. Keep practicing!", newRule: null };
  }
};

export const sendChat = async (
  history: ChatMessage[],
  userMessage: string,
  context: string
): Promise<ChatResponse> => {
  try {
    const historyParts = history.slice(-20).map(msg => ({
      role: msg.role,
      parts: [{ text: msg.text }]
    }));

    const currentMessage = {
      role: 'user',
      parts: [{ text: `[SYSTEM CONTEXT: ${context}]\n\nUser Question: ${userMessage}` }]
    };

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [...historyParts, currentMessage],
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        safetySettings: SAFETY_SETTINGS,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            text: { type: Type.STRING },
            newRule: { type: Type.STRING, nullable: true }
          },
          required: ["text"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response");

    return JSON.parse(text) as ChatResponse;
  } catch (error) {
    console.error("Chat Error:", error);
    return { text: "I'm focusing on the hand right now. Ask me again in a moment." };
  }
};
