import { CardData, Rank, Suit, GameStage } from '../types';

export interface OutDetails {
  rank: Rank;
  suit: Suit;
  reason: string;
}

export interface OutsAnalysis {
  stage: GameStage;
  totalOutsCount: number;
  outs: OutDetails[];
  byCategory: {
    category: string;
    outsCount: number;
    description: string;
    cards: CardData[];
  }[];
  probabilities: {
    nextCardExact: number;
    nextCardRule: number;
    byRiverExact?: number;
    byRiverRule?: number;
  };
  educationalTip: string;
}

const RANKS: Rank[] = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const SUITS: Suit[] = ['♠', '♥', '♦', '♣'];

const rankToValue = (rank: Rank): number => {
  const mapping: Record<Rank, number> = {
    '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10,
    'J': 11, 'Q': 12, 'K': 13, 'A': 14
  };
  return mapping[rank];
};

// Check if a list of values contains a 5-card straight
const hasStraight = (values: number[]): boolean => {
  const uniqueVals = Array.from(new Set(values)).sort((a, b) => a - b);
  
  // Handle Ace low straight (A-2-3-4-5)
  if (uniqueVals.includes(14)) {
    uniqueVals.unshift(1); // Add Ace as value 1 at the beginning
  }

  for (let i = 0; i <= uniqueVals.length - 5; i++) {
    // Check if we have 5 consecutive numbers
    let isConsecutive = true;
    for (let j = 0; j < 4; j++) {
      if (uniqueVals[i + j + 1] !== uniqueVals[i + j] + 1) {
        isConsecutive = false;
        break;
      }
    }
    if (isConsecutive) return true;
  }
  
  // Double check any overlapping windows (since uniqueVals might have more than 5 elements and duplicate differences)
  // Let's do a sliding set check of size 5
  for (let start = 1; start <= 10; start++) {
    let count = 0;
    for (let offset = 0; offset < 5; offset++) {
      const val = start + offset;
      const target = val === 1 ? 14 : val; // 1 is Ace
      if (uniqueVals.includes(val) || uniqueVals.includes(target)) {
        count++;
      }
    }
    if (count === 5) return true;
  }

  return false;
};

export const calculateOuts = (playerHand: CardData[], communityCards: CardData[], stage: GameStage): OutsAnalysis => {
  const emptyAnalysis = (tip: string): OutsAnalysis => ({
    stage,
    totalOutsCount: 0,
    outs: [],
    byCategory: [],
    probabilities: { nextCardExact: 0, nextCardRule: 0 },
    educationalTip: tip
  });

  if (stage === GameStage.PRE_FLOP) {
    return emptyAnalysis("Pre-flop: Too many cards are left to be dealt to calculate specific card outs. Focus on starting hand strength! High cards (A, K, Q) and pocket pairs are great pre-flop hands.");
  }

  if (stage === GameStage.SHOWDOWN || stage === GameStage.GAME_OVER) {
    return emptyAnalysis("The hand is over. No more cards are left to be dealt, so there are no remaining outs!");
  }

  const allVisible = [...playerHand, ...communityCards];
  const visibleKeys = new Set(allVisible.map(c => `${c.rank}${c.suit}`));

  // 1. Identify Flush Draws
  const suitCounts: Record<Suit, number> = { '♠': 0, '♥': 0, '♦': 0, '♣': 0 };
  allVisible.forEach(c => suitCounts[c.suit]++);

  const flushOuts: CardData[] = [];
  let flushSuit: Suit | null = null;

  for (const suit of SUITS) {
    if (suitCounts[suit] === 4) {
      flushSuit = suit;
      // All remaining cards of this suit are outs
      for (const rank of RANKS) {
        const cardKey = `${rank}${suit}`;
        if (!visibleKeys.has(cardKey)) {
          flushOuts.push({ rank, suit });
        }
      }
    }
  }

  // 2. Identify Straight Draws
  // An out for a straight is any card rank that, when added to our unique ranks, forms a straight.
  const straightOuts: CardData[] = [];
  const currentUniqueRanks = Array.from(new Set(allVisible.map(c => c.rank)));
  const currentUniqueValues = currentUniqueRanks.map(rankToValue);

  // Only check if we don't already have a straight
  const currentHasStraight = hasStraight(currentUniqueValues);

  if (!currentHasStraight) {
    for (const rank of RANKS) {
      const val = rankToValue(rank);
      // If we don't already have this rank, let's see if adding it creates a straight
      if (!currentUniqueRanks.includes(rank)) {
        const testValues = [...currentUniqueValues, val];
        if (hasStraight(testValues)) {
          // All 4 suits of this rank are potential outs, unless they are visible
          for (const suit of SUITS) {
            const cardKey = `${rank}${suit}`;
            if (!visibleKeys.has(cardKey)) {
              straightOuts.push({ rank, suit });
            }
          }
        }
      }
    }
  }

  // 3. Identify Set / Full House Draws (if player has pocket pair)
  const setOuts: CardData[] = [];
  const playerRanks = playerHand.map(c => c.rank);
  const isPocketPair = playerHand.length === 2 && playerHand[0].rank === playerHand[1].rank;

  if (isPocketPair) {
    const pairRank = playerHand[0].rank;
    // Check if there is already a third one on the board (if so, we already have a set)
    const countOnBoard = communityCards.filter(c => c.rank === pairRank).length;
    if (countOnBoard === 0) {
      // Hitting either of the other 2 suits of this rank makes a set!
      for (const suit of SUITS) {
        const cardKey = `${pairRank}${suit}`;
        if (!visibleKeys.has(cardKey)) {
          setOuts.push({ rank: pairRank, suit });
        }
      }
    }
  }

  // 4. Identify Overcard / Top Pair Draws (for unpaired high cards)
  const overcardOuts: CardData[] = [];
  if (!isPocketPair && playerHand.length === 2) {
    const boardValues = communityCards.map(c => rankToValue(c.rank));
    const maxBoardValue = boardValues.length > 0 ? Math.max(...boardValues) : 0;
    
    // Check player cards higher than board and unpaired on the board
    playerHand.forEach(card => {
      const val = rankToValue(card.rank);
      const isOvercard = val > maxBoardValue;
      const alreadyPaired = communityCards.some(c => c.rank === card.rank);
      
      if (isOvercard && !alreadyPaired) {
        // Hitting this rank makes top pair!
        for (const suit of SUITS) {
          const cardKey = `${card.rank}${suit}`;
          if (!visibleKeys.has(cardKey)) {
            overcardOuts.push({ rank: card.rank, suit });
          }
        }
      }
    });
  }

  // Combine outs uniquely to avoid double counting
  const uniqueOutsMap = new Map<string, OutDetails>();

  flushOuts.forEach(card => {
    uniqueOutsMap.set(`${card.rank}${card.suit}`, {
      ...card,
      reason: `Completes a Flush (5 cards of suit ${card.suit})`
    });
  });

  straightOuts.forEach(card => {
    const key = `${card.rank}${card.suit}`;
    const existing = uniqueOutsMap.get(key);
    if (existing) {
      existing.reason += ` & Completes a Straight`;
    } else {
      uniqueOutsMap.set(key, {
        ...card,
        reason: `Completes a Straight`
      });
    }
  });

  setOuts.forEach(card => {
    const key = `${card.rank}${card.suit}`;
    if (!uniqueOutsMap.has(key)) {
      uniqueOutsMap.set(key, {
        ...card,
        reason: `Improves your pocket pair to Three of a Kind (Set)`
      });
    }
  });

  overcardOuts.forEach(card => {
    const key = `${card.rank}${card.suit}`;
    if (!uniqueOutsMap.has(key)) {
      uniqueOutsMap.set(key, {
        ...card,
        reason: `Pairs your high card [${card.rank}] to make Top Pair`
      });
    }
  });

  const allUniqueOuts = Array.from(uniqueOutsMap.values());
  const totalOutsCount = allUniqueOuts.length;

  // Build categorizations
  const byCategory: OutsAnalysis['byCategory'] = [];
  if (flushOuts.length > 0) {
    byCategory.push({
      category: "Flush Draw",
      outsCount: flushOuts.length,
      description: `You have 4 cards of suit ${flushSuit}. Hitting any of the remaining 9 ${flushSuit}s completes a flush.`,
      cards: flushOuts
    });
  }
  if (straightOuts.length > 0) {
    const straightRanks = Array.from(new Set(straightOuts.map(c => c.rank))).join(', ');
    byCategory.push({
      category: "Straight Draw",
      outsCount: straightOuts.length,
      description: `Need a ${straightRanks} to complete a 5-card consecutive straight.`,
      cards: straightOuts
    });
  }
  if (setOuts.length > 0) {
    byCategory.push({
      category: "Set Draw",
      outsCount: setOuts.length,
      description: `You have pocket ${playerHand[0].rank}s. Hitting one of the other 2 makes Three of a Kind.`,
      cards: setOuts
    });
  }
  if (overcardOuts.length > 0) {
    const overcardRanks = Array.from(new Set(overcardOuts.map(c => c.rank))).join(' or ');
    byCategory.push({
      category: "Overcards (Top Pair Draw)",
      outsCount: overcardOuts.length,
      description: `Your ${overcardRanks} is higher than any card on the board. Hitting one makes a strong Top Pair.`,
      cards: overcardOuts
    });
  }

  // Math Probabilities
  // Unseen cards in deck:
  // After Flop: 52 - 2 (player) - 3 (board) = 47 unseen cards.
  // After Turn: 52 - 2 (player) - 4 (board) = 46 unseen cards.
  const unseenCount = stage === GameStage.FLOP ? 47 : 46;

  const nextCardExact = Math.round((totalOutsCount / unseenCount) * 1000) / 10;
  const nextCardRule = totalOutsCount * 2; // Rule of 2

  let probabilities: OutsAnalysis['probabilities'] = {
    nextCardExact,
    nextCardRule
  };

  if (stage === GameStage.FLOP) {
    // Probability of hitting by river (2 cards to come)
    // P(at least one out) = 1 - P(no outs in turn) * P(no outs in river)
    const noOutsTurn = unseenCount - totalOutsCount;
    const noOutsRiver = unseenCount - 1 - totalOutsCount;
    const byRiverExact = Math.round((1 - (noOutsTurn / unseenCount) * (noOutsRiver / (unseenCount - 1))) * 1000) / 10;
    const byRiverRule = totalOutsCount * 4; // Rule of 4

    probabilities = {
      ...probabilities,
      byRiverExact,
      byRiverRule
    };
  }

  // Educational Tips
  let educationalTip = "";
  if (totalOutsCount === 0) {
    educationalTip = "No active draws detected. You might have the best hand already, or you might need to fold if Jax bets heavily. Pay attention to board textures!";
  } else if (totalOutsCount >= 8) {
    educationalTip = `Wow! You have a huge draw with ${totalOutsCount} outs (${probabilities.byRiverRule || probabilities.nextCardRule}% chance to hit). This is highly profitable to play. It is often correct to call big bets here because of your high probability of drawing the winning hand!`;
  } else if (totalOutsCount >= 4) {
    educationalTip = `You have a moderate draw of ${totalOutsCount} outs (~${probabilities.byRiverRule || probabilities.nextCardRule}% chance to hit). Look at the Pot Odds! If the pot odds require less equity than your chance of hitting, it's a mathematically correct call.`;
  } else {
    educationalTip = `You have a weak draw of ${totalOutsCount} outs (~${probabilities.byRiverRule || probabilities.nextCardRule}% chance to hit). Be careful calling bets unless they are very cheap. It is usually best to check or fold weak draws.`;
  }

  return {
    stage,
    totalOutsCount,
    outs: allUniqueOuts,
    byCategory,
    probabilities,
    educationalTip
  };
};
