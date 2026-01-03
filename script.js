// キャンバスの設定
const canvas = document.getElementById('tetris-canvas');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-canvas');
const nextCtx = nextCanvas.getContext('2d');

// ゲーム設定
const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;
const COLORS = [
    null,
    '#FF0D72', // I
    '#0DC2FF', // O
    '#0DFF72', // T
    '#F538FF', // S
    '#FF8E0D', // Z
    '#FFE138', // J
    '#3877FF'  // L
];

// テトリミノの形状
const SHAPES = [
    [],
    [[1,1,1,1]], // I
    [[2,2],[2,2]], // O
    [[0,3,0],[3,3,3]], // T
    [[0,4,4],[4,4,0]], // S
    [[5,5,0],[0,5,5]], // Z
    [[6,0,0],[6,6,6]], // J
    [[0,0,7],[7,7,7]]  // L
];

// ゲーム状態
let board = [];
let currentPiece = null;
let nextPiece = null;
let score = 0;
let level = 1;
let lines = 0;
let gameLoop = null;
let dropInterval = 1000;
let lastDropTime = 0;
let gameStarted = false;
let isGameOver = false;

// ボードの初期化
function initBoard() {
    board = Array(ROWS).fill().map(() => Array(COLS).fill(0));
}

// ランダムなピースを生成
function randomPiece() {
    const type = Math.floor(Math.random() * 7) + 1;
    return {
        shape: SHAPES[type],
        color: type,
        x: Math.floor(COLS / 2) - Math.floor(SHAPES[type][0].length / 2),
        y: 0
    };
}

// ボードを描画
function drawBoard() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            if (board[row][col]) {
                drawBlock(ctx, col, row, COLORS[board[row][col]]);
            }
        }
    }
}

// ブロックを描画
function drawBlock(context, x, y, color) {
    context.fillStyle = color;
    context.fillRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
    context.strokeStyle = '#000';
    context.lineWidth = 2;
    context.strokeRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);

    // ハイライト効果
    context.fillStyle = 'rgba(255, 255, 255, 0.3)';
    context.fillRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE / 3, BLOCK_SIZE / 3);
}

// 現在のピースを描画
function drawPiece() {
    if (!currentPiece) return;

    for (let row = 0; row < currentPiece.shape.length; row++) {
        for (let col = 0; col < currentPiece.shape[row].length; col++) {
            if (currentPiece.shape[row][col]) {
                drawBlock(
                    ctx,
                    currentPiece.x + col,
                    currentPiece.y + row,
                    COLORS[currentPiece.color]
                );
            }
        }
    }
}

// 次のピースを描画
function drawNextPiece() {
    nextCtx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);

    if (!nextPiece) return;

    const blockSize = 25;
    const offsetX = (nextCanvas.width - nextPiece.shape[0].length * blockSize) / 2;
    const offsetY = (nextCanvas.height - nextPiece.shape.length * blockSize) / 2;

    for (let row = 0; row < nextPiece.shape.length; row++) {
        for (let col = 0; col < nextPiece.shape[row].length; col++) {
            if (nextPiece.shape[row][col]) {
                nextCtx.fillStyle = COLORS[nextPiece.color];
                nextCtx.fillRect(
                    offsetX + col * blockSize,
                    offsetY + row * blockSize,
                    blockSize,
                    blockSize
                );
                nextCtx.strokeStyle = '#fff';
                nextCtx.lineWidth = 2;
                nextCtx.strokeRect(
                    offsetX + col * blockSize,
                    offsetY + row * blockSize,
                    blockSize,
                    blockSize
                );
            }
        }
    }
}

// 衝突判定
function collision(piece, x, y) {
    for (let row = 0; row < piece.shape.length; row++) {
        for (let col = 0; col < piece.shape[row].length; col++) {
            if (piece.shape[row][col]) {
                const newX = x + col;
                const newY = y + row;

                if (newX < 0 || newX >= COLS || newY >= ROWS) {
                    return true;
                }

                if (newY >= 0 && board[newY][newX]) {
                    return true;
                }
            }
        }
    }
    return false;
}

// ピースを固定
function mergePiece() {
    for (let row = 0; row < currentPiece.shape.length; row++) {
        for (let col = 0; col < currentPiece.shape[row].length; col++) {
            if (currentPiece.shape[row][col]) {
                const boardY = currentPiece.y + row;
                const boardX = currentPiece.x + col;
                if (boardY >= 0) {
                    board[boardY][boardX] = currentPiece.color;
                }
            }
        }
    }
}

// ラインを消去
function clearLines() {
    let linesCleared = 0;

    for (let row = ROWS - 1; row >= 0; row--) {
        if (board[row].every(cell => cell !== 0)) {
            board.splice(row, 1);
            board.unshift(Array(COLS).fill(0));
            linesCleared++;
            row++;
        }
    }

    if (linesCleared > 0) {
        lines += linesCleared;
        score += [0, 100, 300, 500, 800][linesCleared] * level;
        level = Math.floor(lines / 10) + 1;
        dropInterval = Math.max(100, 1000 - (level - 1) * 100);
        updateStats();
    }
}

// 統計情報を更新
function updateStats() {
    document.getElementById('score').textContent = score;
    document.getElementById('level').textContent = level;
    document.getElementById('lines').textContent = lines;
}

// ピースを回転
function rotate() {
    const rotated = currentPiece.shape[0].map((_, i) =>
        currentPiece.shape.map(row => row[i]).reverse()
    );

    const previousShape = currentPiece.shape;
    currentPiece.shape = rotated;

    if (collision(currentPiece, currentPiece.x, currentPiece.y)) {
        currentPiece.shape = previousShape;
    }
}

// ピースを移動
function move(dir) {
    currentPiece.x += dir;
    if (collision(currentPiece, currentPiece.x, currentPiece.y)) {
        currentPiece.x -= dir;
    }
}

// ピースを落下
function drop() {
    currentPiece.y++;
    if (collision(currentPiece, currentPiece.x, currentPiece.y)) {
        currentPiece.y--;
        mergePiece();
        clearLines();
        spawnPiece();
    }
}

// 即座に落下
function hardDrop() {
    while (!collision(currentPiece, currentPiece.x, currentPiece.y + 1)) {
        currentPiece.y++;
    }
    mergePiece();
    clearLines();
    spawnPiece();
}

// 新しいピースを生成
function spawnPiece() {
    currentPiece = nextPiece || randomPiece();
    nextPiece = randomPiece();
    drawNextPiece();

    if (collision(currentPiece, currentPiece.x, currentPiece.y)) {
        gameOver();
    }
}

// ゲームオーバー
function gameOver() {
    isGameOver = true;
    gameStarted = false;
    cancelAnimationFrame(gameLoop);
    document.getElementById('final-score').textContent = score;
    document.getElementById('game-over').classList.add('show');
    document.getElementById('start-btn').disabled = false;
}

// ゲームループ
function update(timestamp = 0) {
    if (!gameStarted || isGameOver) return;

    const deltaTime = timestamp - lastDropTime;

    if (deltaTime > dropInterval) {
        drop();
        lastDropTime = timestamp;
    }

    drawBoard();
    drawPiece();

    gameLoop = requestAnimationFrame(update);
}

// ゲーム開始
function startGame() {
    if (gameStarted) return;

    initBoard();
    score = 0;
    level = 1;
    lines = 0;
    dropInterval = 1000;
    isGameOver = false;
    updateStats();

    document.getElementById('game-over').classList.remove('show');
    document.getElementById('start-btn').disabled = true;

    nextPiece = randomPiece();
    spawnPiece();

    gameStarted = true;
    lastDropTime = 0;
    update();
}

// キーボード操作
document.addEventListener('keydown', (e) => {
    if (!gameStarted || isGameOver) return;

    switch(e.key) {
        case 'ArrowLeft':
            move(-1);
            break;
        case 'ArrowRight':
            move(1);
            break;
        case 'ArrowDown':
            drop();
            break;
        case 'ArrowUp':
            rotate();
            break;
        case ' ':
            e.preventDefault();
            hardDrop();
            break;
    }

    drawBoard();
    drawPiece();
});

// スタートボタン
document.getElementById('start-btn').addEventListener('click', startGame);

// モバイル用タッチコントロール
document.getElementById('left-btn')?.addEventListener('click', () => {
    if (!gameStarted || isGameOver) return;
    move(-1);
    drawBoard();
    drawPiece();
});

document.getElementById('right-btn')?.addEventListener('click', () => {
    if (!gameStarted || isGameOver) return;
    move(1);
    drawBoard();
    drawPiece();
});

document.getElementById('rotate-btn')?.addEventListener('click', () => {
    if (!gameStarted || isGameOver) return;
    rotate();
    drawBoard();
    drawPiece();
});

document.getElementById('down-btn')?.addEventListener('click', () => {
    if (!gameStarted || isGameOver) return;
    drop();
    drawBoard();
    drawPiece();
});

document.getElementById('drop-btn')?.addEventListener('click', () => {
    if (!gameStarted || isGameOver) return;
    hardDrop();
    drawBoard();
    drawPiece();
});

// スワイプジェスチャー対応
let touchStartX = 0;
let touchStartY = 0;
let touchEndX = 0;
let touchEndY = 0;

canvas.addEventListener('touchstart', (e) => {
    if (!gameStarted || isGameOver) return;
    touchStartX = e.changedTouches[0].screenX;
    touchStartY = e.changedTouches[0].screenY;
}, { passive: true });

canvas.addEventListener('touchend', (e) => {
    if (!gameStarted || isGameOver) return;
    touchEndX = e.changedTouches[0].screenX;
    touchEndY = e.changedTouches[0].screenY;
    handleSwipe();
}, { passive: true });

function handleSwipe() {
    const deltaX = touchEndX - touchStartX;
    const deltaY = touchEndY - touchStartY;
    const minSwipeDistance = 30;

    // 横方向のスワイプ
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > minSwipeDistance) {
        if (deltaX > 0) {
            move(1); // 右
        } else {
            move(-1); // 左
        }
    }
    // 縦方向のスワイプ
    else if (Math.abs(deltaY) > minSwipeDistance) {
        if (deltaY > 0) {
            drop(); // 下
        } else {
            rotate(); // 上（回転）
        }
    }
    // タップ（短い距離）
    else if (Math.abs(deltaX) < 10 && Math.abs(deltaY) < 10) {
        rotate(); // タップで回転
    }

    drawBoard();
    drawPiece();
}

// 初期描画
initBoard();
drawBoard();
drawNextPiece();
