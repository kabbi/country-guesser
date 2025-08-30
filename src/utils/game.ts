import {getCountryNames, getRandomCountryWithNeighbours, makeColorMap} from "./data";

export type GameState = {
  statsLoaded: boolean;
  stats: {
    skippedRuns: number;
    successfullRuns: number;
    failedGuesses: number;
    successfullGuesses: number;
    totalGuesses: number;
  };
  key: string;
  colorByCountry: Record<string, string>;
  knownCountries: string[];
  unknownCountries: string[];
  currentGuess: {
    key: string;
    clickCoords: [number, number];
    forCountry: string;
    failed: boolean;
  } | null;
};

export type GameAction =
  | {type: "load-stats"; stats: GameState["stats"] | null}
  | {type: "click-nothing"}
  | {type: "click-country"; country: string; clickCoords: [number, number]}
  | {type: "submit-guess"; guess: string}
  | {type: "next-run"}
  | {type: "give-up"};

export const getInitialGameState = (): GameState => {
  const {country, neighbours} = getRandomCountryWithNeighbours();
  return {
    statsLoaded: false,
    stats: {
      skippedRuns: 0,
      successfullRuns: 0,
      failedGuesses: 0,
      successfullGuesses: 0,
      totalGuesses: 0,
    },
    key: `${Math.random()}`,
    colorByCountry: makeColorMap([country, ...neighbours]),
    knownCountries: [country],
    unknownCountries: neighbours,
    currentGuess: null,
  };
};

export const handleGameAction = (state: GameState, action: GameAction): GameState => {
  if (action.type === "load-stats") {
    return {
      ...state,
      stats: action.stats ? action.stats : state.stats,
      statsLoaded: true,
    };
  }

  if (action.type === "click-nothing") {
    return {
      ...state,
      currentGuess: null,
    };
  }

  if (action.type === "click-country") {
    return {
      ...state,
      currentGuess: {
        key: `${Math.random()}`,
        forCountry: action.country,
        clickCoords: action.clickCoords,
        failed: false,
      },
    };
  }

  if (action.type === "submit-guess" && state.currentGuess) {
    const guess = action.guess.toLowerCase();
    const names = getCountryNames(state.currentGuess.forCountry);
    const success = names.some((name) => name.toLowerCase() === guess);
    return success
      ? {
          ...state,
          stats: {
            ...state.stats,
            successfullRuns: state.stats.successfullRuns + 1,
            successfullGuesses: state.stats.successfullGuesses + 1,
            totalGuesses: state.stats.totalGuesses + 1,
          },
          knownCountries: [...state.knownCountries, state.currentGuess.forCountry],
          unknownCountries: state.unknownCountries.filter((country) => country !== state.currentGuess?.forCountry),
          currentGuess: null,
        }
      : {
          ...state,
          stats: {
            ...state.stats,
            failedGuesses: state.stats.failedGuesses + 1,
            totalGuesses: state.stats.totalGuesses + 1,
          },
          currentGuess: {
            ...state.currentGuess,
            failed: true,
          },
        };
  }

  if (action.type === "give-up") {
    return {
      ...state,
      currentGuess: null,
      knownCountries: [...state.knownCountries, ...state.unknownCountries],
      unknownCountries: [],
    };
  }

  if (action.type === "next-run") {
    const {country, neighbours} = getRandomCountryWithNeighbours();
    const runComplete = state.unknownCountries.length === 0;
    return {
      ...state,
      stats: {
        ...state.stats,
        skippedRuns: state.stats.skippedRuns + (runComplete ? 0 : 1),
        successfullRuns: state.stats.successfullRuns + (runComplete ? 1 : 0),
      },
      key: `${Math.random()}`,
      currentGuess: null,
      colorByCountry: makeColorMap([country, ...neighbours]),
      knownCountries: [country],
      unknownCountries: neighbours,
    };
  }

  return state;
};
