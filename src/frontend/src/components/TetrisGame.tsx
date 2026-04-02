import { Button } from "@/components/ui/button";
import { useGetTopScores, useSubmitScore } from "@/hooks/useQueries";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useReducer, useRef } from "react";

// ─── Constants ────────────────────────────────────────────────────────────────

const BOARD_WIDTH = 10;
const BOARD_HEIGHT = 20;

const PIECE_TYPES = ["I", "O", "T", "S", "Z", "J", "L"] as const;
type PieceType = (typeof PIECE_TYPES)[number];

const COLORS: Record<PieceType, string> = {
  I: "#00f0f0",
  O: "#f0f000",
  T: "#a000f0",
  S: "#00f000",
  Z: "#f00000",
  J: "#0000f0",
  L: "#f0a000",
};

const INITIAL_SHAPES: Record<PieceType, number[][]> = {
  I: [[1, 1, 1, 1]],
  O: [
    [1, 1],
    [1, 1],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
  ],
};

const LINE_SCORES = [0, 100, 300, 500, 800];

// ─── Utilities ────────────────────────────────────────────────────────────────

function createEmptyBoard(): string[][] {
  return Array.from({ length: BOARD_HEIGHT }, () =>
    Array(BOARD_WIDTH).fill(""),
  );
}

function rotate90(matrix: number[][]): number[][] {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const result: number[][] = Array.from({ length: cols }, () =>
    Array(rows).fill(0),
  );
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      result[c][rows - 1 - r] = matrix[r][c];
    }
  }
  return result;
}

function randomPiece(): Piece {
  const type = PIECE_TYPES[Math.floor(Math.random() * PIECE_TYPES.length)];
  const shape = INITIAL_SHAPES[type];
  return {
    type,
    shape,
    x: Math.floor((BOARD_WIDTH - shape[0].length) / 2),
    y: 0,
  };
}

function isValid(
  board: string[][],
  shape: number[][],
  x: number,
  y: number,
): boolean {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const nr = y + r;
      const nc = x + c;
      if (nr < 0 || nr >= BOARD_HEIGHT || nc < 0 || nc >= BOARD_WIDTH)
        return false;
      if (board[nr][nc] !== "") return false;
    }
  }
  return true;
}

function placePiece(board: string[][], piece: Piece): string[][] {
  const nb = board.map((row) => [...row]);
  const color = COLORS[piece.type];
  for (let r = 0; r < piece.shape.length; r++) {
    for (let c = 0; c < piece.shape[r].length; c++) {
      if (!piece.shape[r][c]) continue;
      nb[piece.y + r][piece.x + c] = color;
    }
  }
  return nb;
}

function clearLines(board: string[][]): { board: string[][]; cleared: number } {
  const full = board.filter((row) => row.every((cell) => cell !== ""));
  const cleared = full.length;
  const empty = Array.from({ length: cleared }, () =>
    Array(BOARD_WIDTH).fill(""),
  );
  return {
    board: [
      ...empty,
      ...board.filter((row) => !row.every((cell) => cell !== "")),
    ],
    cleared,
  };
}

function getGhostY(board: string[][], piece: Piece): number {
  let gy = piece.y;
  while (isValid(board, piece.shape, piece.x, gy + 1)) gy++;
  return gy;
}

function getSpeed(level: number): number {
  return Math.max(80, 900 - (level - 1) * 85);
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface Piece {
  type: PieceType;
  shape: number[][];
  x: number;
  y: number;
}

interface GameState {
  board: string[][];
  current: Piece | null;
  next: Piece | null;
  score: number;
  lines: number;
  level: number;
  gameOver: boolean;
  started: boolean;
}

type Action =
  | { type: "START" }
  | { type: "TICK" }
  | { type: "MOVE"; dx: number }
  | { type: "ROTATE" }
  | { type: "SOFT_DROP" }
  | { type: "HARD_DROP" };

// ─── Reducer ─────────────────────────────────────────────────────────────────

function lockPiece(state: GameState): GameState {
  const { board, current, next, score, lines, level } = state;
  if (!current || !next) return state;

  const placed = placePiece(board, current);
  const { board: cleared, cleared: linesCleared } = clearLines(placed);
  const addScore = (LINE_SCORES[linesCleared] ?? 0) * level;
  const newLines = lines + linesCleared;
  const newLevel = Math.floor(newLines / 10) + 1;

  const spawn: Piece = {
    ...next,
    x: Math.floor((BOARD_WIDTH - next.shape[0].length) / 2),
    y: 0,
  };

  if (!isValid(cleared, spawn.shape, spawn.x, spawn.y)) {
    return { ...state, board: cleared, gameOver: true };
  }

  return {
    ...state,
    board: cleared,
    current: spawn,
    next: randomPiece(),
    score: score + addScore,
    lines: newLines,
    level: newLevel,
  };
}

function reducer(state: GameState, action: Action): GameState {
  const { board, current, gameOver, started } = state;

  if (!started && action.type !== "START") return state;
  if (gameOver && action.type !== "START") return state;

  switch (action.type) {
    case "START": {
      const p1 = randomPiece();
      const p2 = randomPiece();
      return {
        board: createEmptyBoard(),
        current: p1,
        next: p2,
        score: 0,
        lines: 0,
        level: 1,
        gameOver: false,
        started: true,
      };
    }

    case "TICK": {
      if (!current) return state;
      if (isValid(board, current.shape, current.x, current.y + 1)) {
        return { ...state, current: { ...current, y: current.y + 1 } };
      }
      return lockPiece(state);
    }

    case "MOVE": {
      if (!current) return state;
      const nx = current.x + action.dx;
      if (isValid(board, current.shape, nx, current.y)) {
        return { ...state, current: { ...current, x: nx } };
      }
      return state;
    }

    case "ROTATE": {
      if (!current) return state;
      const rotated = rotate90(current.shape);
      const offsets = [0, -1, 1, -2, 2];
      for (const ox of offsets) {
        if (isValid(board, rotated, current.x + ox, current.y)) {
          return {
            ...state,
            current: { ...current, shape: rotated, x: current.x + ox },
          };
        }
      }
      return state;
    }

    case "SOFT_DROP": {
      if (!current) return state;
      if (isValid(board, current.shape, current.x, current.y + 1)) {
        return {
          ...state,
          current: { ...current, y: current.y + 1 },
          score: state.score + 1,
        };
      }
      return lockPiece(state);
    }

    case "HARD_DROP": {
      if (!current) return state;
      let dropY = current.y;
      let dropped = 0;
      while (isValid(board, current.shape, current.x, dropY + 1)) {
        dropY++;
        dropped++;
      }
      return lockPiece({
        ...state,
        current: { ...current, y: dropY },
        score: state.score + dropped * 2,
      });
    }

    default:
      return state;
  }
}

const INITIAL_STATE: GameState = {
  board: createEmptyBoard(),
  current: null,
  next: null,
  score: 0,
  lines: 0,
  level: 1,
  gameOver: false,
  started: false,
};

// ─── Hook ────────────────────────────────────────────────────────────────────

function useTetris() {
  const [state, dispatch] = useReducer(reducer, INITIAL_STATE);
  const speed = getSpeed(state.level);

  // Game loop
  useEffect(() => {
    if (!state.started || state.gameOver) return;
    const id = setInterval(() => dispatch({ type: "TICK" }), speed);
    return () => clearInterval(id);
  }, [state.started, state.gameOver, speed]);

  // Keyboard controls
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if (!state.started || state.gameOver) return;
      switch (e.key) {
        case "ArrowLeft":
          e.preventDefault();
          dispatch({ type: "MOVE", dx: -1 });
          break;
        case "ArrowRight":
          e.preventDefault();
          dispatch({ type: "MOVE", dx: 1 });
          break;
        case "ArrowDown":
          e.preventDefault();
          dispatch({ type: "SOFT_DROP" });
          break;
        case "ArrowUp":
          e.preventDefault();
          dispatch({ type: "ROTATE" });
          break;
        case " ":
          e.preventDefault();
          dispatch({ type: "HARD_DROP" });
          break;
      }
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [state.started, state.gameOver]);

  const start = useCallback(() => dispatch({ type: "START" }), []);

  return { state, start };
}

// ─── Board Rendering ─────────────────────────────────────────────────────────

function buildDisplayBoard(
  state: GameState,
): Array<{ color: string; ghost: boolean }[]> {
  const { board, current } = state;
  const display: Array<{ color: string; ghost: boolean }[]> = board.map((row) =>
    row.map((cell) => ({ color: cell, ghost: false })),
  );

  if (!current) return display;

  // Ghost
  const gy = getGhostY(board, current);
  const ghostColor = COLORS[current.type];
  for (let r = 0; r < current.shape.length; r++) {
    for (let c = 0; c < current.shape[r].length; c++) {
      if (!current.shape[r][c]) continue;
      const nr = gy + r;
      const nc = current.x + c;
      if (
        nr >= 0 &&
        nr < BOARD_HEIGHT &&
        nc >= 0 &&
        nc < BOARD_WIDTH &&
        display[nr][nc].color === ""
      ) {
        display[nr][nc] = { color: ghostColor, ghost: true };
      }
    }
  }

  // Current piece
  for (let r = 0; r < current.shape.length; r++) {
    for (let c = 0; c < current.shape[r].length; c++) {
      if (!current.shape[r][c]) continue;
      const nr = current.y + r;
      const nc = current.x + c;
      if (nr >= 0 && nr < BOARD_HEIGHT && nc >= 0 && nc < BOARD_WIDTH) {
        display[nr][nc] = { color: COLORS[current.type], ghost: false };
      }
    }
  }

  return display;
}

function buildPreviewBoard(
  piece: Piece | null,
): Array<{ color: string; filled: boolean }[]> {
  const grid: Array<{ color: string; filled: boolean }[]> = Array.from(
    { length: 4 },
    () => Array.from({ length: 4 }, () => ({ color: "", filled: false })),
  );
  if (!piece) return grid;

  const shape = piece.shape;
  const offsetR = Math.floor((4 - shape.length) / 2);
  const offsetC = Math.floor((4 - shape[0].length) / 2);

  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (shape[r][c]) {
        grid[offsetR + r][offsetC + c] = {
          color: COLORS[piece.type],
          filled: true,
        };
      }
    }
  }
  return grid;
}

// ─── Component ───────────────────────────────────────────────────────────────

export function TetrisGame() {
  const { state, start } = useTetris();
  const { data: topScores, isLoading: scoresLoading } = useGetTopScores();
  const submitScore = useSubmitScore();
  const submittedRef = useRef(false);

  // Submit score on game over
  useEffect(() => {
    if (state.gameOver && state.score > 0 && !submittedRef.current) {
      submittedRef.current = true;
      submitScore.mutate({ name: null, score: state.score });
    }
    if (!state.gameOver) {
      submittedRef.current = false;
    }
  }, [state.gameOver, state.score, submitScore]);

  const displayBoard = buildDisplayBoard(state);
  const previewGrid = buildPreviewBoard(state.next);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="py-6 px-8 flex items-center justify-center border-b border-border">
        <h1
          className="font-display font-extrabold text-4xl tracking-[0.3em] uppercase glow-cyan"
          style={{ color: "#00f0f0" }}
        >
          TETRIS
        </h1>
      </header>

      {/* Main game area */}
      <main className="flex-1 flex flex-col items-center justify-start py-8 px-4 gap-10">
        <div className="flex gap-6 items-start">
          {/* Board */}
          <div className="relative flex-shrink-0">
            <div
              className="tetris-grid border-2"
              style={{
                borderColor: "oklch(0.24 0.04 260)",
                boxShadow:
                  "0 0 30px rgba(0, 240, 240, 0.08), inset 0 0 30px rgba(0,0,0,0.5)",
                background: "oklch(0.07 0.015 260)",
              }}
              data-ocid="game.canvas_target"
            >
              {displayBoard.map((row, ri) =>
                row.map((cell, ci) => (
                  <div
                    // biome-ignore lint/suspicious/noArrayIndexKey: stable grid positions
                    key={`${ri}-${ci}`}
                    className="tetris-cell"
                    style={{
                      backgroundColor:
                        cell.color && !cell.ghost ? cell.color : "transparent",
                      border: cell.color
                        ? cell.ghost
                          ? `1px solid ${cell.color}55`
                          : `1px solid ${cell.color}aa`
                        : "1px solid rgba(255,255,255,0.04)",
                      boxShadow:
                        cell.color && !cell.ghost
                          ? `inset 0 1px 0 rgba(255,255,255,0.2), 0 0 8px ${cell.color}66`
                          : "none",
                    }}
                  />
                )),
              )}
            </div>

            {/* Scanline overlay */}
            <div className="absolute inset-0 scanlines pointer-events-none" />

            {/* Game over overlay */}
            <AnimatePresence>
              {state.gameOver && (
                <motion.div
                  className="absolute inset-0 flex flex-col items-center justify-center gap-4"
                  style={{
                    background: "rgba(0, 0, 10, 0.88)",
                    backdropFilter: "blur(2px)",
                  }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  data-ocid="game.modal"
                >
                  <motion.p
                    className="font-display font-black text-3xl tracking-[0.2em] uppercase"
                    style={{
                      color: "#f00000",
                      textShadow: "0 0 20px #f0000099, 0 0 40px #f0000044",
                    }}
                    initial={{ scale: 0.7, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.1, type: "spring" }}
                  >
                    GAME OVER
                  </motion.p>
                  <motion.div
                    className="text-center"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                  >
                    <p className="font-mono text-muted-foreground text-sm uppercase tracking-widest mb-1">
                      Final Score
                    </p>
                    <p
                      className="font-mono font-bold text-2xl"
                      style={{ color: "#f0f000" }}
                    >
                      {state.score.toLocaleString()}
                    </p>
                  </motion.div>
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.45 }}
                  >
                    <Button
                      onClick={start}
                      className="mt-2 font-display font-bold tracking-widest uppercase"
                      style={{
                        background: "#00f0f0",
                        color: "#0d0d1a",
                        boxShadow: "0 0 16px #00f0f099",
                      }}
                      data-ocid="game.confirm_button"
                    >
                      Play Again
                    </Button>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Start screen */}
            <AnimatePresence>
              {!state.started && !state.gameOver && (
                <motion.div
                  className="absolute inset-0 flex flex-col items-center justify-center gap-6"
                  style={{ background: "rgba(0, 0, 10, 0.9)" }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <motion.p
                    className="font-display font-black text-5xl tracking-[0.3em] uppercase glow-cyan animate-flicker"
                    style={{ color: "#00f0f0" }}
                    initial={{ scale: 0.9 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring" }}
                  >
                    TETRIS
                  </motion.p>
                  <Button
                    onClick={start}
                    size="lg"
                    className="font-display font-bold tracking-[0.15em] uppercase px-10"
                    style={{
                      background: "#00f0f0",
                      color: "#0d0d1a",
                      boxShadow: "0 0 20px #00f0f099",
                    }}
                    data-ocid="game.primary_button"
                  >
                    Start Game
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Side panel */}
          <div className="flex flex-col gap-4 w-36">
            {/* Next piece */}
            <div
              className="border border-border rounded p-3"
              style={{ background: "oklch(0.11 0.02 260)" }}
            >
              <p className="font-display font-bold text-xs uppercase tracking-[0.2em] text-muted-foreground mb-3">
                Next
              </p>
              <div className="preview-grid mx-auto w-fit">
                {previewGrid.map((row, ri) =>
                  row.map((cell, ci) => (
                    <div
                      // biome-ignore lint/suspicious/noArrayIndexKey: stable grid positions
                      key={`p-${ri}-${ci}`}
                      className="preview-cell"
                      style={{
                        backgroundColor: cell.filled
                          ? cell.color
                          : "transparent",
                        border: cell.filled
                          ? `1px solid ${cell.color}aa`
                          : "1px solid rgba(255,255,255,0.04)",
                        boxShadow: cell.filled
                          ? `inset 0 1px 0 rgba(255,255,255,0.2), 0 0 6px ${cell.color}55`
                          : "none",
                      }}
                    />
                  )),
                )}
              </div>
            </div>

            {/* Stats */}
            <div
              className="border border-border rounded p-3 flex flex-col gap-3"
              style={{ background: "oklch(0.11 0.02 260)" }}
            >
              <StatBlock
                label="Score"
                value={state.score.toLocaleString()}
                color="#f0f000"
              />
              <StatBlock
                label="Level"
                value={String(state.level)}
                color="#00f0f0"
              />
              <StatBlock
                label="Lines"
                value={String(state.lines)}
                color="#a000f0"
              />
            </div>

            {/* Controls */}
            <div
              className="border border-border rounded p-3"
              style={{ background: "oklch(0.11 0.02 260)" }}
            >
              <p className="font-display font-bold text-xs uppercase tracking-[0.2em] text-muted-foreground mb-2">
                Controls
              </p>
              <div className="flex flex-col gap-1">
                {[
                  ["←→", "Move"],
                  ["↑", "Rotate"],
                  ["↓", "Soft Drop"],
                  ["Space", "Hard Drop"],
                ].map(([key, action]) => (
                  <div key={key} className="flex items-center justify-between">
                    <span
                      className="font-mono text-xs px-1.5 py-0.5 rounded text-center"
                      style={{
                        background: "oklch(0.18 0.03 260)",
                        color: "#00f0f0",
                        minWidth: "2.5rem",
                        border: "1px solid oklch(0.28 0.05 260)",
                      }}
                    >
                      {key}
                    </span>
                    <span className="text-xs text-muted-foreground ml-1">
                      {action}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Restart button */}
            {state.started && !state.gameOver && (
              <Button
                variant="outline"
                size="sm"
                onClick={start}
                className="w-full font-display text-xs uppercase tracking-widest border-border"
                data-ocid="game.secondary_button"
              >
                Restart
              </Button>
            )}
          </div>
        </div>

        {/* High Scores */}
        <HighScores scores={topScores} isLoading={scoresLoading} />
      </main>

      {/* Footer */}
      <footer className="py-4 text-center">
        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()}. Built with ❤️ using{" "}
          <a
            href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-foreground transition-colors"
          >
            caffeine.ai
          </a>
        </p>
      </footer>
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatBlock({
  label,
  value,
  color,
}: { label: string; value: string; color: string }) {
  return (
    <div>
      <p className="font-display font-bold text-xs uppercase tracking-[0.15em] text-muted-foreground mb-0.5">
        {label}
      </p>
      <p className="font-mono font-bold text-xl leading-none" style={{ color }}>
        {value}
      </p>
    </div>
  );
}

interface Score {
  player: { id: unknown; name: string };
  points: bigint;
}

function HighScores({
  scores,
  isLoading,
}: { scores?: Score[]; isLoading: boolean }) {
  return (
    <motion.section
      className="w-full max-w-md"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      data-ocid="scores.section"
    >
      <h2
        className="font-display font-bold text-lg uppercase tracking-[0.25em] mb-4 text-center"
        style={{ color: "#f0f000", textShadow: "0 0 12px #f0f00055" }}
      >
        High Scores
      </h2>

      <div
        className="border border-border rounded-lg overflow-hidden"
        style={{ background: "oklch(0.11 0.02 260)" }}
      >
        {isLoading ? (
          <div
            className="flex items-center justify-center py-8"
            data-ocid="scores.loading_state"
          >
            <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : !scores || scores.length === 0 ? (
          <div className="py-8 text-center" data-ocid="scores.empty_state">
            <p className="text-muted-foreground font-display text-sm uppercase tracking-widest">
              No scores yet. Be the first!
            </p>
          </div>
        ) : (
          <table className="w-full" data-ocid="scores.table">
            <thead>
              <tr style={{ borderBottom: "1px solid oklch(0.24 0.04 260)" }}>
                <th className="text-left py-2 px-4 font-display font-bold text-xs uppercase tracking-widest text-muted-foreground">
                  Rank
                </th>
                <th className="text-left py-2 px-4 font-display font-bold text-xs uppercase tracking-widest text-muted-foreground">
                  Player
                </th>
                <th className="text-right py-2 px-4 font-display font-bold text-xs uppercase tracking-widest text-muted-foreground">
                  Score
                </th>
              </tr>
            </thead>
            <tbody>
              {scores.slice(0, 10).map((s, i) => (
                <tr
                  // biome-ignore lint/suspicious/noArrayIndexKey: score rank order is stable
                  key={i}
                  className="transition-colors hover:bg-accent/30"
                  style={{
                    borderBottom:
                      i < scores.length - 1
                        ? "1px solid oklch(0.18 0.03 260)"
                        : "none",
                  }}
                  data-ocid={`scores.row.item.${i + 1}`}
                >
                  <td className="py-2 px-4">
                    <span
                      className="font-mono font-bold text-sm"
                      style={{
                        color:
                          i === 0
                            ? "#f0f000"
                            : i === 1
                              ? "#c0c0c0"
                              : i === 2
                                ? "#cd7f32"
                                : "oklch(0.55 0.04 250)",
                      }}
                    >
                      #{i + 1}
                    </span>
                  </td>
                  <td className="py-2 px-4">
                    <span className="font-display text-sm text-foreground">
                      {s.player.name || "Anonymous"}
                    </span>
                  </td>
                  <td className="py-2 px-4 text-right">
                    <span
                      className="font-mono font-bold text-sm"
                      style={{ color: "#00f0f0" }}
                    >
                      {Number(s.points).toLocaleString()}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </motion.section>
  );
}
