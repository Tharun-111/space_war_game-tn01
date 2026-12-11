const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const W = canvas.width;
const H = canvas.height;

let score = 0;
let lives = 3;
let level = 1;

let bullets = [];
let enemies = [];
let meteors = [];
let stars = [];

const keys = {
    left: false,
    right: false,
    fire: false
};

let lastTime = 0;
let enemyTimer = 0;
let bulletTimer = 0;
let state = "ready";
let frameId = null;
const menu = document.getElementById("menu");
const status = document.getElementById("status");
const action = document.getElementById("action");
const pause = document.getElementById("pause");
const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
const BEST_KEY = "space-war-best-v1";
let best = 0;
try {
    const stored = Number(window.localStorage.getItem(BEST_KEY));
    if (Number.isSafeInteger(stored) && stored > 0) best = stored;
} catch {
    // A blocked storage API should not block the game.
}

const player = {
    x: W / 2,
    y: H - 70,
    width: 35,
    height: 45,
    speed: 7
};

for (let i = 0; i < 80; i++) {
    stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        size: Math.random() * 2 + 1,
        speed: Math.random() * 2 + 0.5
    });
}

function resetGame() {
    score = 0;
    lives = 3;
    level = 1;
    bullets = [];
    enemies = [];
    meteors = [];
    lastTime = 0;
    enemyTimer = 0;
    bulletTimer = 0;
    player.x = W / 2;
    player.y = H - 70;
    clearInputs();
    updateHud();
    startOrResume();
}

function drawPlayer() {
    ctx.save();
    ctx.translate(player.x, player.y);

    ctx.fillStyle = "#4d9dff";
    ctx.beginPath();
    ctx.moveTo(0, -25);
    ctx.lineTo(-20, 22);
    ctx.lineTo(0, 12);
    ctx.lineTo(20, 22);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#dff7ff";
    ctx.beginPath();
    ctx.arc(0, -5, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ff7a3d";
    ctx.fillRect(-7, 18, 5, 10);
    ctx.fillRect(2, 18, 5, 10);

    ctx.restore();
}

function drawStars(delta) {
    ctx.fillStyle = "white";

    for (const star of stars) {
        if (!motion.matches) star.y += star.speed * delta;

        if (star.y > H) {
            star.y = 0;
            star.x = Math.random() * W;
        }

        ctx.globalAlpha = 0.5;
        ctx.fillRect(star.x, star.y, star.size, star.size);
    }

    ctx.globalAlpha = 1;
}

function shoot() {
    bullets.push({
        x: player.x,
        y: player.y - 25,
        width: 5,
        height: 14,
        speed: 10
    });
}

function drawBullets(delta) {
    ctx.fillStyle = "#65e8ff";

    for (const bullet of bullets) {
        bullet.y -= bullet.speed * delta;
        ctx.fillRect(bullet.x - 2, bullet.y, bullet.width, bullet.height);
    }

    bullets = bullets.filter((bullet) => bullet.y > -20);
}

function spawnEnemy() {
    enemies.push({
        x: 25 + Math.random() * (W - 50),
        y: -40,
        width: 42,
        height: 35,
        speed: 2 + Math.random() * 2 + level * 0.25
    });
}

function drawEnemies(delta) {
    for (const enemy of enemies) {
        enemy.y += enemy.speed * delta;

        ctx.fillStyle = "#d94b63";
        ctx.beginPath();
        ctx.moveTo(enemy.x, enemy.y + 20);
        ctx.lineTo(enemy.x - 22, enemy.y - 15);
        ctx.lineTo(enemy.x, enemy.y - 7);
        ctx.lineTo(enemy.x + 22, enemy.y - 15);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#ffd34d";
        ctx.fillRect(enemy.x - 5, enemy.y - 2, 10, 5);
    }
}

function spawnMeteor() {
    meteors.push({
        x: 20 + Math.random() * (W - 40),
        y: -40,
        radius: 12 + Math.random() * 14,
        speed: 2 + Math.random() * 2
    });
}

function drawMeteors(delta) {
    for (const meteor of meteors) {
        meteor.y += meteor.speed * delta;

        ctx.fillStyle = "#7d8798";
        ctx.beginPath();
        ctx.arc(meteor.x, meteor.y, meteor.radius, 0, Math.PI * 2);
        ctx.fill();
    }
}

function clearInputs() {
    for (const name of Object.keys(keys)) keys[name] = false;
}

function openMenu(nextState, message, label, focus) {
    state = nextState;
    clearInputs();
    if (frameId !== null) cancelAnimationFrame(frameId);
    frameId = null;
    menu.hidden = false;
    status.textContent = message;
    action.textContent = label;
    pause.disabled = true;
    if (focus) action.focus();
}

function startOrResume() {
    state = "playing";
    menu.hidden = true;
    pause.disabled = false;
    lastTime = 0;
    canvas.focus({ preventScroll: true });
    if (frameId === null) frameId = requestAnimationFrame(update);
}

function pauseGame(message = "Game paused.", focus = true) {
    if (state === "playing") openMenu("paused", message, "Resume game", focus);
}

function gameOver() {
    openMenu("over", "Game over. Score: " + score + ".", "Play again", true);
}

function updateHud() {
    if (score > best) {
        best = score;
        try {
            window.localStorage.setItem(BEST_KEY, String(best));
        } catch {
            // Keep the session best even if persistence is unavailable.
        }
    }
    const values = { score, lives, level, best };
    for (const [id, value] of Object.entries(values)) {
        const element = document.getElementById(id);
        if (element.textContent !== String(value)) element.textContent = value;
    }
}

function hitPlayer() {
    lives--;
    updateHud();

    if (lives <= 0) {
        gameOver();
        return true;
    }

    return false;
}

function update(time) {
    frameId = null;
    if (state !== "playing") return;

    if (!lastTime) {
        lastTime = time;
    }

    const frameMs = Math.min(32, time - lastTime);
    const delta = frameMs / 16;
    lastTime = time;

    if (keys.left) {
        player.x -= player.speed * delta;
    }

    if (keys.right) {
        player.x += player.speed * delta;
    }

    player.x = Math.max(25, Math.min(W - 25, player.x));

    bulletTimer += frameMs;

    if (keys.fire && bulletTimer > 180) {
        bulletTimer = 0;
        shoot();
    }

    enemyTimer += frameMs;

    const spawnRate = Math.max(300, 850 - level * 45);

    if (enemyTimer > spawnRate) {
        enemyTimer = 0;
        spawnEnemy();

        if (Math.random() < 0.35) {
            spawnMeteor();
        }
    }

    ctx.fillStyle = "#050817";
    ctx.fillRect(0, 0, W, H);

    drawStars(delta);
    drawBullets(delta);
    drawEnemies(delta);
    drawMeteors(delta);
    drawPlayer();

    for (let i = bullets.length - 1; i >= 0; i--) {
        for (let j = enemies.length - 1; j >= 0; j--) {
            const b = bullets[i];
            const e = enemies[j];

            if (Math.abs(b.x - e.x) < 25 && Math.abs(b.y - e.y) < 25) {
                bullets.splice(i, 1);
                enemies.splice(j, 1);
                score += 100;
                break;
            }
        }
    }

    for (let i = bullets.length - 1; i >= 0; i--) {
        for (let j = meteors.length - 1; j >= 0; j--) {
            const b = bullets[i];
            const m = meteors[j];
            const distance = Math.hypot(b.x - m.x, b.y - m.y);

            if (distance < m.radius + 8) {
                bullets.splice(i, 1);
                meteors.splice(j, 1);
                score += 50;
                break;
            }
        }
    }

    for (const enemy of enemies) {
        if (Math.abs(player.x - enemy.x) < 30 && Math.abs(player.y - enemy.y) < 35) {
            enemy.y = H + 100;
            if (hitPlayer()) {
                return;
            }
        }
    }

    for (const meteor of meteors) {
        const distance = Math.hypot(player.x - meteor.x, player.y - meteor.y);

        if (distance < meteor.radius + 18) {
            meteor.y = H + 100;
            if (hitPlayer()) {
                return;
            }
        }
    }

    enemies = enemies.filter((e) => e.y < H + 70);
    meteors = meteors.filter((m) => m.y < H + 70);

    level = 1 + Math.floor(score / 500);
    updateHud();
    frameId = requestAnimationFrame(update);
}

function gameControl(event) {
    switch (event.code) {
        case "ArrowLeft":
        case "KeyA":
            return "left";
        case "ArrowRight":
        case "KeyD":
            return "right";
        case "Space":
            return "fire";
        default:
            return null;
    }
}

action.addEventListener("click", () => {
    if (state === "paused") startOrResume();
    else if (state === "ready" || state === "over") resetGame();
});
pause.addEventListener("click", () => pauseGame());
window.addEventListener("blur", () => pauseGame("Paused while the game was out of focus.", false));
document.addEventListener("visibilitychange", () => {
    if (document.hidden) pauseGame("Paused while the tab was hidden.");
});
canvas.addEventListener("blur", clearInputs);

document.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (state === "over" && event.code === "KeyR" && !event.repeat) {
        event.preventDefault();
        resetGame();
        return;
    }
    if (state !== "playing" || event.target !== canvas) return;
    if (event.code === "KeyP" || event.code === "Escape") {
        event.preventDefault();
        if (!event.repeat) pauseGame();
        return;
    }
    const control = gameControl(event);
    if (control) {
        event.preventDefault();
        keys[control] = true;
    }
});
document.addEventListener("keyup", (event) => {
    const control = gameControl(event);
    if (control) keys[control] = false;
});

function holdButton(id, property) {
    const button = document.getElementById(id);
    const pointers = new Set();
    button.addEventListener("pointerdown", (event) => {
        if (state !== "playing" || event.button !== 0) return;
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        pointers.add(event.pointerId);
        keys[property] = true;
    });
    const release = (event) => {
        pointers.delete(event.pointerId);
        if (!pointers.size) keys[property] = false;
    };
    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", release);
}

holdButton("left", "left");
holdButton("right", "right");
holdButton("fire", "fire");

ctx.fillStyle = "#050817";
ctx.fillRect(0, 0, W, H);
drawStars(0);
drawPlayer();
updateHud();
