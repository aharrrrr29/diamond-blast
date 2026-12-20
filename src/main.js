
import {
  auth,
  registerPlayer,
  loginPlayer,
  logoutPlayer,
  watchLogin,
  savePlayerScore
} from "./firebase.js";

const SIZE = 8;
const TYPES = ["💎", "🔷", "🔮", "🟣", "💚", "❤️"];

let board = [];
let selected = null;
let score = 0;
let moves = 25;
let level = 1;
let mode = "match3";
let gameOver = false;

const $ = (id) => document.getElementById(id);

const boardElement = $("board");
const scoreElement = $("score");
const movesElement = $("moves");
const levelElement = $("level");
const messageElement = $("gameMessage");

// Membuat tombol pilihan mode secara otomatis.
const modeButton = document.createElement("button");
modeButton.id = "modeBtn";
modeButton.className = "secondary";
modeButton.textContent = "MODE: MATCH-3";
modeButton.style.width = "100%";
modeButton.style.marginTop = "12px";
document.querySelector(".game-info")?.after(modeButton);

function randomGem() {
  return Math.floor(Math.random() * TYPES.length);
}

function makeBoard() {
  board = [];

  for (let row = 0; row < SIZE; row++) {
    board[row] = [];

    for (let col = 0; col < SIZE; col++) {
      let gem;
      do {
        gem = randomGem();
      } while (
        (col >= 2 &&
          board[row][col - 1] === gem &&
          board[row][col - 2] === gem) ||
        (row >= 2 &&
          board[row - 1][col] === gem &&
          board[row - 2][col] === gem)
      );

      board[row][col] = gem;
    }
  }

  renderBoard();
}

function renderBoard() {
  boardElement.innerHTML = "";

  for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) {
      const gem = document.createElement("button");
      gem.className = "gem";
      gem.type = "button";
      gem.textContent = TYPES[board[row][col]];
      gem.dataset.row = row;
      gem.dataset.col = col;
      gem.setAttribute("aria-label", `Berlian baris ${row + 1}, kolom ${col + 1}`);

      if (
        selected &&
        selected.row === row &&
        selected.col === col
      ) {
        gem.classList.add("selected");
      }

      gem.addEventListener("click", () => handleGemClick(row, col));
      boardElement.appendChild(gem);
    }
  }

  updateStats();
}

function updateStats() {
  scoreElement.textContent = score;
  movesElement.textContent = moves;
  levelElement.textContent = level;
} 

function setMessage(text) {
  messageElement.textContent = text;
}

function saveProgress() {
  if (!currentUser) return;

  savePlayerScore(currentUser, score, level)
    .catch((error) => {
      console.error("Gagal menyimpan skor:", error);
      setMessage("Skor belum berhasil disimpan.");
    });
}


function findMatches() {
  const matched = new Set();

  // Periksa garis mendatar.
  for (let row = 0; row < SIZE; row++) {
    let start = 0;

    while (start < SIZE) {
      let end = start + 1;

      while (
        end < SIZE &&
        board[row][end] === board[row][start]
      ) {
        end++;
      }

      if (board[row][start] !== null && end - start >= 3) {
        for (let col = start; col < end; col++) {
          matched.add(`${row},${col}`);
        }
      }

      start = end;
    }
  }

  // Periksa garis vertikal.
  for (let col = 0; col < SIZE; col++) {
    let start = 0;

    while (start < SIZE) {
      let end = start + 1;

      while (
        end < SIZE &&
        board[end][col] === board[start][col]
      ) {
        end++;
      }

      if (board[start][col] !== null && end - start >= 3) {
        for (let row = start; row < end; row++) {
          matched.add(`${row},${col}`);
        }
      }

      start = end;
    }
  }

  return [...matched].map((position) => {
    const [row, col] = position.split(",").map(Number);
    return { row, col };
  });
}

function clearGems(gems) {
  for (const gem of gems) {
    board[gem.row][gem.col] = null;
  }

  score += gems.length * 10;
  level = Math.floor(score / 1000) + 1;
}

function dropGems() {
  for (let col = 0; col < SIZE; col++) {
    const remaining = [];

    for (let row = SIZE - 1; row >= 0; row--) {
      if (board[row][col] !== null) {
        remaining.push(board[row][col]);
      }
    }

    for (let row = SIZE - 1; row >= 0; row--) {
      board[row][col] =
        remaining[SIZE - 1 - row] ?? randomGem();
    }
  }
}

function resolveMatches() {
  let matches = findMatches();
  let rounds = 0;

  while (matches.length > 0 && rounds < 20) {
    clearGems(matches);
    dropGems();
    rounds++;
    matches = findMatches();
  }

  renderBoard();
}

function areAdjacent(a, b) {
  return (
    Math.abs(a.row - b.row) +
    Math.abs(a.col - b.col) === 1
  );
}

function swapGems(a, b) {
  const temp = board[a.row][a.col];
  board[a.row][a.col] = board[b.row][b.col];
  board[b.row][b.col] = temp;
}

function handleMatch3(row, col) {
  const current = { row, col };

  if (!selected) {
    selected = current;
    renderBoard();
    return;
  }

  if (selected.row === row && selected.col === col) {
    selected = null;
    renderBoard();
    return;
  }

  if (!areAdjacent(selected, current)) {
    selected = current;
    renderBoard();
    return;
  }

  const previous = { ...selected };
  selected = null;

  swapGems(previous, current);
  const matches = findMatches();

  if (matches.length === 0) {
    swapGems(previous, current);
    setMessage("Tidak ada kombinasi! Coba langkah lain.");
    renderBoard();
    return;
  }

  moves--;
  clearGems(matches);
  dropGems();
  resolveMatches();

  setMessage("Hebat! Berlian berhasil dicocokkan.");
checkGameOver();
saveProgress();
}

function findConnectedGroup(row, col) {
  const target = board[row][col];

  if (target === null) return [];

  const visited = new Set();
  const stack = [{ row, col }];
  const group = [];

  while (stack.length > 0) {
    const current = stack.pop();
    const key = `${current.row},${current.col}`;

    if (
      current.row < 0 ||
      current.row >= SIZE ||
      current.col < 0 ||
      current.col >= SIZE ||
      visited.has(key) ||
      board[current.row][current.col] !== target
    ) {
      continue;
    }

    visited.add(key);
    group.push(current);

    stack.push(
      { row: current.row - 1, col: current.col },
      { row: current.row + 1, col: current.col },
      { row: current.row, col: current.col - 1 },
      { row: current.row, col: current.col + 1 }
    );
  }

  return group;
}

function handleBlast(row, col) {
  const group = findConnectedGroup(row, col);

  if (group.length < 2) {
    setMessage("Pilih minimal 2 berlian yang berdekatan!");
    return;
  }

  moves--;
  clearGems(group);
  dropGems();
  resolveMatches();

  setMessage(`BLAST! ${group.length} berlian dihancurkan!`);
checkGameOver();
saveProgress();
}

function handleGemClick(row, col) {
  if (gameOver || moves <= 0) return;

  if (mode === "match3") {
    handleMatch3(row, col);
  } else {
    handleBlast(row, col);
  }
}

function checkGameOver() {
  if (moves <= 0) {
    gameOver = true;
    setMessage(`Permainan selesai! Skor akhir: ${score}`);
  }
}

function restartGame() {
  score = 0;
  moves = 25;
  level = 1;
  selected = null;
  gameOver = false;

  makeBoard();
  setMessage("Permainan baru dimulai. Semangat!");
}

modeButton.addEventListener("click", () => {
  mode = mode === "match3" ? "blast" : "match3";
  modeButton.textContent =
    mode === "match3" ? "MODE: MATCH-3" : "MODE: BLAST";

  selected = null;

  setMessage(
    mode === "match3"
      ? "Tukar dua berlian yang bersebelahan."
      : "Ketuk kelompok minimal 2 berlian sewarna."
  );

  renderBoard();
});

$("restartBtn").addEventListener("click", restartGame);

$("soundBtn").addEventListener("click", () => {
  $("soundBtn").textContent =
    $("soundBtn").textContent.includes("🔊")
      ? "🔇 SUARA"
      : "🔊 SUARA";
});


let currentUser = null;

async function handleLogin() {
  const email = $("email").value.trim();
  const password = $("password").value;

  if (!email || !password) {
    $("authMessage").textContent = "Isi email dan password terlebih dahulu.";
    return;
  }

  try {
    $("authMessage").textContent = "Sedang masuk...";
    await loginPlayer(email, password);
  } catch (error) {
    $("authMessage").textContent =
      "Login gagal: " + error.message;
  }
}

async function handleRegister() {
  const email = $("email").value.trim();
  const password = $("password").value;

  if (!email || !password) {
    $("authMessage").textContent = "Isi email dan password terlebih dahulu.";
    return;
  }

  if (password.length < 6) {
    $("authMessage").textContent =
      "Password minimal 6 karakter.";
    return;
  }

  try {
    $("authMessage").textContent = "Membuat akun...";
    await registerPlayer(email, password);
  } catch (error) {
    $("authMessage").textContent =
      "Pendaftaran gagal: " + error.message;
  }
}

$("loginBtn").addEventListener("click", handleLogin);
$("registerBtn").addEventListener("click", handleRegister);

$("logoutBtn").addEventListener("click", async () => {
  try {
    await logoutPlayer();
  } catch (error) {
    setMessage("Gagal keluar: " + error.message);
  }
});

watchLogin((user) => {
  currentUser = user;

  if (user) {
    $("playerName").textContent =
      user.email.split("@")[0];

    $("auth").classList.add("hidden");
    $("game").classList.remove("hidden");

    setMessage("Selamat bermain, petualang!");
  } else {
    $("game").classList.add("hidden");
    $("auth").classList.remove("hidden");
    $("password").value = "";
  }
});

makeBoard();

