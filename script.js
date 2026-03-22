const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const highScoreElement = document.getElementById('high-score');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const overlay = document.getElementById('overlay');
const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const finalScoreElement = document.getElementById('final-score');

// 游戏常量
const GRID_SIZE = 20;
const TILE_COUNT = canvas.width / GRID_SIZE;
const GAME_SPEED = 120; // 毫秒，越小越快

// 游戏状态
let snake = [{ x: 10, y: 10 }];
let food = { x: 5, y: 5 };
let dx = 0;
let dy = 0;
let nextDx = 0;
let nextDy = 0;
let score = 0;
let highScore = localStorage.getItem('snakeHighScore') || 0;
let gameLoopId = null;
let isGameRunning = false;

// 初始化最高分
highScoreElement.textContent = highScore;

// 触摸控制相关变量
let touchStartX = 0;
let touchStartY = 0;
const SWIPE_THRESHOLD = 30; // 最小滑动距离

// 检测设备类型并显示对应提示
function checkDevice() {
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) 
                    || (window.innerWidth <= 500);
    
    if (isMobile) {
        document.getElementById('pc-controls').classList.add('hidden');
        document.getElementById('mobile-controls').classList.remove('hidden');
    } else {
        document.getElementById('pc-controls').classList.remove('hidden');
        document.getElementById('mobile-controls').classList.add('hidden');
    }
}

// 监听键盘事件
document.addEventListener('keydown', handleKeyDown);

// 监听触摸事件
canvas.addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
}, { passive: false });

canvas.addEventListener('touchmove', (e) => {
    // 防止滑动时页面滚动
    if (isGameRunning) {
        e.preventDefault();
    }
}, { passive: false });

canvas.addEventListener('touchend', (e) => {
    if (!isGameRunning) return;

    const touchEndX = e.changedTouches[0].clientX;
    const touchEndY = e.changedTouches[0].clientY;

    const diffX = touchEndX - touchStartX;
    const diffY = touchEndY - touchStartY;

    // 判断滑动方向
    if (Math.abs(diffX) > Math.abs(diffY)) {
        // 横向滑动
        if (Math.abs(diffX) > SWIPE_THRESHOLD) {
            if (diffX > 0 && dx !== -1) { // 右滑
                nextDx = 1;
                nextDy = 0;
            } else if (diffX < 0 && dx !== 1) { // 左滑
                nextDx = -1;
                nextDy = 0;
            }
        }
    } else {
        // 纵向滑动
        if (Math.abs(diffY) > SWIPE_THRESHOLD) {
            if (diffY > 0 && dy !== -1) { // 下滑
                nextDx = 0;
                nextDy = 1;
            } else if (diffY < 0 && dy !== 1) { // 上滑
                nextDx = 0;
                nextDy = -1;
            }
        }
    }
}, { passive: false });

// 页面加载和调整窗口大小时执行设备检查
checkDevice();
window.addEventListener('resize', checkDevice);

// 按钮点击事件
startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);

function startGame() {
    resetGame();
    overlay.classList.add('hidden');
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    isGameRunning = true;
    gameLoop();
}

function resetGame() {
    snake = [{ x: 10, y: 10 }];
    dx = 1;
    dy = 0;
    nextDx = 1;
    nextDy = 0;
    score = 0;
    scoreElement.textContent = score;
    createFood();
}

function gameLoop() {
    if (!isGameRunning) return;

    setTimeout(() => {
        clearCanvas();
        drawGrid();
        moveSnake();
        checkCollision();
        drawFood();
        drawSnake();
        gameLoop();
    }, GAME_SPEED);
}

function clearCanvas() {
    ctx.fillStyle = '#2c3e50';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function drawGrid() {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;

    for (let i = 0; i <= TILE_COUNT; i++) {
        // 垂直线
        ctx.beginPath();
        ctx.moveTo(i * GRID_SIZE, 0);
        ctx.lineTo(i * GRID_SIZE, canvas.height);
        ctx.stroke();

        // 水平线
        ctx.beginPath();
        ctx.moveTo(0, i * GRID_SIZE);
        ctx.lineTo(canvas.width, i * GRID_SIZE);
        ctx.stroke();
    }
}

function drawSnake() {
    snake.forEach((segment, index) => {
        const x = segment.x * GRID_SIZE;
        const y = segment.y * GRID_SIZE;
        const radius = 4; // 圆角半径

        // 蛇头和蛇身的颜色区分
        if (index === 0) {
            ctx.fillStyle = '#2E7D32'; // 深绿
        } else {
            ctx.fillStyle = '#66BB6A'; // 浅绿
        }

        // 绘制带圆角的矩形
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + GRID_SIZE - radius, y);
        ctx.quadraticCurveTo(x + GRID_SIZE, y, x + GRID_SIZE, y + radius);
        ctx.lineTo(x + GRID_SIZE, y + GRID_SIZE - radius);
        ctx.quadraticCurveTo(x + GRID_SIZE, y + GRID_SIZE, x + GRID_SIZE - radius, y + GRID_SIZE);
        ctx.lineTo(x + radius, y + GRID_SIZE);
        ctx.quadraticCurveTo(x, y + GRID_SIZE, x, y + GRID_SIZE - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
        ctx.fill();

        // 为蛇头添加眼睛，使其更精致
        if (index === 0) {
            ctx.fillStyle = 'white';
            // 根据移动方向绘制眼睛
            let eyeX1, eyeY1, eyeX2, eyeY2;
            if (dx === 1) { // 右
                eyeX1 = x + 14; eyeY1 = y + 5; eyeX2 = x + 14; eyeY2 = y + 15;
            } else if (dx === -1) { // 左
                eyeX1 = x + 6; eyeY1 = y + 5; eyeX2 = x + 6; eyeY2 = y + 15;
            } else if (dy === 1) { // 下
                eyeX1 = x + 5; eyeY1 = y + 14; eyeX2 = x + 15; eyeY2 = y + 14;
            } else { // 上
                eyeX1 = x + 5; eyeY1 = y + 6; eyeX2 = x + 15; eyeY2 = y + 6;
            }
            ctx.beginPath();
            ctx.arc(eyeX1, eyeY1, 2, 0, Math.PI * 2);
            ctx.arc(eyeX2, eyeY2, 2, 0, Math.PI * 2);
            ctx.fill();
        }

        // 绘制轮廓线，增加层次感
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.1)';
        ctx.lineWidth = 1;
        ctx.stroke();
    });
}

function moveSnake() {
    // 使用 nextDx/Dy 避免在一个帧内多次改变方向导致掉头
    dx = nextDx;
    dy = nextDy;

    const head = { x: snake[0].x + dx, y: snake[0].y + dy };
    snake.unshift(head);

    // 检查是否吃到食物
    if (head.x === food.x && head.y === food.y) {
        score += 10;
        scoreElement.textContent = score;
        if (score > highScore) {
            highScore = score;
            highScoreElement.textContent = highScore;
            localStorage.setItem('snakeHighScore', highScore);
        }
        createFood();
    } else {
        snake.pop();
    }
}

function createFood() {
    food = {
        x: Math.floor(Math.random() * TILE_COUNT),
        y: Math.floor(Math.random() * TILE_COUNT)
    };
    // 确保食物不出现在蛇身上
    while (snake.some(segment => segment.x === food.x && segment.y === food.y)) {
        food = {
            x: Math.floor(Math.random() * TILE_COUNT),
            y: Math.floor(Math.random() * TILE_COUNT)
        };
    }
}

function drawFood() {
    const centerX = food.x * GRID_SIZE + GRID_SIZE / 2;
    const centerY = food.y * GRID_SIZE + GRID_SIZE / 2;
    const radius = GRID_SIZE / 2 - 3;

    // 添加外部发光
    ctx.shadowBlur = 10;
    ctx.shadowColor = 'rgba(255, 82, 82, 0.5)';

    // 创建径向渐变，营造 3D 立体感
    const gradient = ctx.createRadialGradient(
        centerX - radius/3, centerY - radius/3, radius/10,
        centerX, centerY, radius
    );
    gradient.addColorStop(0, '#ff8a80'); // 高光部分
    gradient.addColorStop(1, '#d32f2f'); // 阴影部分

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.fill();

    // 添加精致的高光小白点
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.beginPath();
    ctx.arc(centerX - radius/3, centerY - radius/3, radius/4, 0, Math.PI * 2);
    ctx.fill();

    // 重置阴影，避免影响后续绘制
    ctx.shadowBlur = 0;
}

function handleKeyDown(e) {
    const key = e.key;
    const LEFT_KEY = 'ArrowLeft';
    const RIGHT_KEY = 'ArrowRight';
    const UP_KEY = 'ArrowUp';
    const DOWN_KEY = 'ArrowDown';

    // 避免掉头
    if (key === LEFT_KEY && dx !== 1) {
        nextDx = -1;
        nextDy = 0;
    }
    if (key === UP_KEY && dy !== 1) {
        nextDx = 0;
        nextDy = -1;
    }
    if (key === RIGHT_KEY && dx !== -1) {
        nextDx = 1;
        nextDy = 0;
    }
    if (key === DOWN_KEY && dy !== -1) {
        nextDx = 0;
        nextDy = 1;
    }
}

function checkCollision() {
    const head = snake[0];

    // 撞墙
    if (head.x < 0 || head.x >= TILE_COUNT || head.y < 0 || head.y >= TILE_COUNT) {
        gameOver();
    }

    // 撞到自己
    for (let i = 1; i < snake.length; i++) {
        if (head.x === snake[i].x && head.y === snake[i].y) {
            gameOver();
        }
    }
}

function gameOver() {
    isGameRunning = false;
    finalScoreElement.textContent = score;
    overlay.classList.remove('hidden');
    gameOverScreen.classList.remove('hidden');
}
