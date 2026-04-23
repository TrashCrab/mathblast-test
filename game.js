const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const scoreDisplay = document.getElementById('score-display');
const livesDisplay = document.getElementById('lives-display');
const problemDisplay = document.getElementById('problem-display');
const gameOverScreen = document.getElementById('game-over-screen');
const finalScoreDisplay = document.getElementById('final-score');
const restartBtn = document.getElementById('restart-btn');

// Game State
let score = 0;
let lives = 3;
let gameOver = false;
let currentProblem = {};
let asteroids = [];
let lasers = [];
let particles = [];

// Ship configuration
const ship = {
    x: canvas.width / 2,
    y: canvas.height - 50,
    width: 40,
    height: 40,
    speed: 7,
    movingLeft: false,
    movingRight: false,
    color: '#0ff'
};

// Controls
document.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowLeft') ship.movingLeft = true;
    if (e.code === 'ArrowRight') ship.movingRight = true;
    if (e.code === 'Space' && !gameOver) shootLaser();
});

document.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft') ship.movingLeft = false;
    if (e.code === 'ArrowRight') ship.movingRight = false;
});

restartBtn.addEventListener('click', resetGame);

// Math Logic
function generateProblem() {
    const operators = ['+', '-', '*'];
    const op = operators[Math.floor(Math.random() * operators.length)];
    let num1, num2, answer;

    if (op === '+') {
        num1 = Math.floor(Math.random() * 20) + 1;
        num2 = Math.floor(Math.random() * 20) + 1;
        answer = num1 + num2;
    } else if (op === '-') {
        num1 = Math.floor(Math.random() * 20) + 10;
        num2 = Math.floor(Math.random() * num1);
        answer = num1 - num2;
    } else {
        num1 = Math.floor(Math.random() * 10) + 1;
        num2 = Math.floor(Math.random() * 10) + 1;
        answer = num1 * num2;
    }

    currentProblem = { text: `${num1} ${op} ${num2} = ?`, answer };
    problemDisplay.textContent = currentProblem.text;
    spawnAsteroids(answer);
}

// Entities
function spawnAsteroids(correctAnswer) {
    asteroids = [];
    const numAsteroids = 3 + Math.floor(score / 50);
    const answers = [correctAnswer];
    
    // Generate wrong answers
    while (answers.length < numAsteroids) {
        let offset = Math.floor(Math.random() * 10) - 5;
        if (offset === 0) offset = 1;
        const wrongAnswer = correctAnswer + offset;
        if (!answers.includes(wrongAnswer) && wrongAnswer >= 0) {
            answers.push(wrongAnswer);
        }
    }

    // Shuffle answers
    answers.sort(() => Math.random() - 0.5);

    const sectionWidth = canvas.width / numAsteroids;
    for (let i = 0; i < numAsteroids; i++) {
        asteroids.push({
            x: (i * sectionWidth) + (sectionWidth / 2) + (Math.random() * 40 - 20),
            y: -50 - (Math.random() * 100),
            radius: 30,
            speed: 1 + (score / 100) + Math.random(),
            value: answers[i]
        });
    }
}

function shootLaser() {
    lasers.push({
        x: ship.x,
        y: ship.y - ship.height / 2,
        width: 4,
        height: 15,
        speed: 10,
        color: '#ff0'
    });
}

function createExplosion(x, y, color) {
    for (let i = 0; i < 15; i++) {
        particles.push({
            x: x,
            y: y,
            vx: (Math.random() - 0.5) * 10,
            vy: (Math.random() - 0.5) * 10,
            life: 1,
            color: color
        });
    }
}

// Update Loop
function update() {
    if (gameOver) return;

    // Move Ship
    if (ship.movingLeft) ship.x -= ship.speed;
    if (ship.movingRight) ship.x += ship.speed;
    ship.x = Math.max(ship.width / 2, Math.min(canvas.width - ship.width / 2, ship.x));

    // Move Lasers
    for (let i = lasers.length - 1; i >= 0; i--) {
        lasers[i].y -= lasers[i].speed;
        if (lasers[i].y < 0) lasers.splice(i, 1);
    }

    // Move Particles
    for (let i = particles.length - 1; i >= 0; i--) {
        particles[i].x += particles[i].vx;
        particles[i].y += particles[i].vy;
        particles[i].life -= 0.05;
        if (particles[i].life <= 0) particles.splice(i, 1);
    }

    // Move Asteroids and Check Collisions
    let needNewProblem = false;
    for (let i = asteroids.length - 1; i >= 0; i--) {
        asteroids[i].y += asteroids[i].speed;

        // Check if asteroid fell off screen
        if (asteroids[i].y - asteroids[i].radius > canvas.height) {
            if (asteroids[i].value === currentProblem.answer) {
                // Missed the correct answer
                loseLife();
                needNewProblem = true;
            }
            asteroids.splice(i, 1);
            continue;
        }

        // Check laser collision
        for (let j = lasers.length - 1; j >= 0; j--) {
            const dx = asteroids[i].x - lasers[j].x;
            const dy = asteroids[i].y - lasers[j].y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < asteroids[i].radius) {
                // Hit!
                if (asteroids[i].value === currentProblem.answer) {
                    score += 10;
                    scoreDisplay.textContent = `Score: ${score}`;
                    createExplosion(asteroids[i].x, asteroids[i].y, '#0f0');
                    needNewProblem = true;
                } else {
                    loseLife();
                    createExplosion(asteroids[i].x, asteroids[i].y, '#f00');
                }
                lasers.splice(j, 1);
                asteroids.splice(i, 1);
                break;
            }
        }
    }

    if (needNewProblem && !gameOver) {
        asteroids = []; // Clear remaining
        generateProblem();
    }
}

function loseLife() {
    lives--;
    livesDisplay.textContent = `Lives: ${lives}`;
    
    // Visual flash
    canvas.style.backgroundColor = 'rgba(255, 0, 0, 0.3)';
    setTimeout(() => {
        canvas.style.backgroundColor = 'transparent';
    }, 100);

    if (lives <= 0) {
        gameOver = true;
        showGameOver();
    }
}

function showGameOver() {
    gameOverScreen.classList.remove('hidden');
    finalScoreDisplay.textContent = score;
}

function resetGame() {
    score = 0;
    lives = 3;
    gameOver = false;
    asteroids = [];
    lasers = [];
    particles = [];
    
    scoreDisplay.textContent = `Score: ${score}`;
    livesDisplay.textContent = `Lives: ${lives}`;
    gameOverScreen.classList.add('hidden');
    
    generateProblem();
}

// Render Loop
function drawShip(x, y) {
    ctx.fillStyle = ship.color;
    ctx.beginPath();
    ctx.moveTo(x, y - ship.height / 2); // Nose
    ctx.lineTo(x + ship.width / 2, y + ship.height / 2); // Right wing
    ctx.lineTo(x, y + ship.height / 4); // Engine indent
    ctx.lineTo(x - ship.width / 2, y + ship.height / 2); // Left wing
    ctx.closePath();
    ctx.fill();
    
    // Engine flame
    if (Math.random() > 0.3) {
        ctx.fillStyle = '#f80';
        ctx.beginPath();
        ctx.moveTo(x - ship.width/4, y + ship.height/4);
        ctx.lineTo(x + ship.width/4, y + ship.height/4);
        ctx.lineTo(x, y + ship.height/2 + Math.random() * 15);
        ctx.closePath();
        ctx.fill();
    }
}

function draw() {
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw Lasers
    for (const laser of lasers) {
        ctx.fillStyle = laser.color;
        ctx.fillRect(laser.x - laser.width / 2, laser.y, laser.width, laser.height);
        // Glow
        ctx.shadowBlur = 10;
        ctx.shadowColor = laser.color;
        ctx.fillRect(laser.x - laser.width / 2, laser.y, laser.width, laser.height);
        ctx.shadowBlur = 0;
    }

    // Draw Ship
    drawShip(ship.x, ship.y);

    // Draw Particles
    for (const p of particles) {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.life;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1.0;

    // Draw Asteroids
    for (const a of asteroids) {
        ctx.fillStyle = '#555';
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.radius, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = '#888';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Draw Value
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 24px Courier New';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(a.value, a.x, a.y);
    }
}

function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

// Start Game
generateProblem();
gameLoop();