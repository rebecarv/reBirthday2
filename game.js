// Flappy Bird Game Logic

let chipmunk = document.getElementById('chipmunk');
let gameArea = document.getElementById('game-area');
let pipesContainer = document.getElementById('pipes-container');
let scoreDisplay = document.getElementById('score-display');
let startScreen = document.getElementById('start-screen');
let gameScreen = document.getElementById('game-screen');
let gameOverScreen = document.getElementById('game-over-screen');
let startButton = document.getElementById('start-button');
let restartButton = document.getElementById('restart-button');
let finalScoreDisplay = document.getElementById('final-score');

let gameRunning = false;
let score = 0;
let chipmunkY = 0; // Position in vh units from top
let chipmunkVelocity = 0; // Velocity in vh units per frame
let gravity = 0.25; // Gravity in vh units per frame
let jumpStrength = -7.5; // Jump strength in vh units
let pipeSpeedVh = 0.27; // Pipe speed in vh units per frame (will be converted to vw)
let pipeGap = 30; // Gap size in vh units
let pipeSpacing = 22.5; // Constant spacing between pipes in vh units (50% more than 15)
let lastPipePosition = 100; // Position where the last pipe was spawned in vw
let rightmostPipeAtLastSpawn = 100; // Position of rightmost pipe when we last spawned
let nextSpawnThreshold = 100; // When to spawn next pipe (will be calculated in vw based on vh)
let gameLoop;
let scoredPipes = new Set();

// Game dimensions
let gameWidth, gameHeight;

function initGame() {
    gameWidth = window.innerWidth;
    gameHeight = window.innerHeight;
    // Start chipmunk at middle of screen (50vh from top)
    chipmunkY = window.innerHeight / 2;
    chipmunkVelocity = 0;
    score = 0;
    scoredPipes.clear();
    pipesContainer.innerHTML = '';
    lastPipePosition = 100; // Reset pipe position tracking
    rightmostPipeAtLastSpawn = 100; // Reset tracking
    nextSpawnThreshold = 100; // Will be set when first pipe spawns
    updateScore();
    updateChipmunkPosition();
}

function startGame() {
    initGame();
    startScreen.classList.add('hidden');
    gameScreen.classList.remove('hidden');
    gameOverScreen.classList.add('hidden');
    gameRunning = true;
    
    // Reset pipe tracking
    lastPipePosition = 100; // Start at right edge
    // Calculate initial spawn threshold based on vh spacing converted to vw
    let vhToVw = (window.innerHeight / window.innerWidth) * 100;
    let spacingInVw = (pipeSpacing * vhToVw) / 100;
    nextSpawnThreshold = 100 - spacingInVw; // Initial spawn threshold
    
    // Start game loop
    gameLoop = requestAnimationFrame(updateGame);
    
    // Spawn first pipe immediately
    spawnPipe();
}

function updateGame() {
    if (!gameRunning) return;
    
    // Apply gravity
    chipmunkVelocity += gravity;
    chipmunkY += chipmunkVelocity;
    
    // Update chipmunk position
    updateChipmunkPosition();
    
    // Update pipes
    updatePipes();
    
    // Check collisions
    checkCollisions();
    
    // Check boundaries (in pixels, with margin)
    let margin = 50; // 50px margin
    if (chipmunkY < -margin || chipmunkY > window.innerHeight + margin) {
        endGame(false);
        return;
    }
    
    // Continue game loop
    gameLoop = requestAnimationFrame(updateGame);
}

function updateChipmunkPosition() {
    // Convert pixel position to vh units
    chipmunk.style.top = (chipmunkY / window.innerHeight * 100) + 'vh';
    // Horizontal position: always 20% from the left edge (20vw) regardless of orientation
    chipmunk.style.left = '20vw';
    
    // Update rotation based on velocity
    if (chipmunkVelocity < 0) {
        chipmunk.classList.add('flapping');
        chipmunk.classList.remove('falling');
    } else {
        chipmunk.classList.remove('flapping');
        chipmunk.classList.add('falling');
    }
}

function jump() {
    if (!gameRunning) return;
    chipmunkVelocity = jumpStrength;
}

function spawnPipe() {
    if (!gameRunning) return;
    
    // Calculate gap position in vh units
    // Ensure gap is always navigable - bias toward center, but allow variation
    // Gap should be at least 15vh from top and bottom for safety
    let minGapTopVh = 15;
    let maxGapTopVh = 100 - pipeGap - 15; // Leave 15vh margin at bottom
    // Bias toward center (30-70vh range) but allow full range
    let centerBias = 0.7; // 70% chance to be in center range
    let gapTopVh;
    
    if (Math.random() < centerBias) {
        // Bias toward center range (30vh to 70vh - pipeGap)
        let centerMin = Math.max(30, minGapTopVh);
        let centerMax = Math.min(70 - pipeGap, maxGapTopVh);
        gapTopVh = Math.random() * (centerMax - centerMin) + centerMin;
    } else {
        // Allow full range
        gapTopVh = Math.random() * (maxGapTopVh - minGapTopVh) + minGapTopVh;
    }
    
    let gapBottomVh = gapTopVh + pipeGap;
    
    let pipeId = 'pipe-' + Date.now(); // Unique ID for pipe pair
    
    // Top pipe
    let topPipe = document.createElement('div');
    topPipe.className = 'pipe pipe-top';
    topPipe.style.height = gapTopVh + 'vh';
    topPipe.style.left = lastPipePosition + 'vw';
    topPipe.dataset.passed = 'false';
    topPipe.dataset.pipeId = pipeId;
    topPipe.dataset.position = lastPipePosition.toString(); // Store position in vw for movement
    
    // Bottom pipe
    let bottomPipe = document.createElement('div');
    bottomPipe.className = 'pipe pipe-bottom';
    bottomPipe.style.height = (100 - gapBottomVh) + 'vh';
    bottomPipe.style.left = lastPipePosition + 'vw';
    bottomPipe.dataset.passed = 'false';
    bottomPipe.dataset.pipeId = pipeId;
    bottomPipe.dataset.position = lastPipePosition.toString(); // Store position in vw for movement
    
    // Store gap position for collision detection (in vh)
    topPipe.dataset.gapTop = gapTopVh;
    topPipe.dataset.gapBottom = gapBottomVh;
    bottomPipe.dataset.gapTop = gapTopVh;
    bottomPipe.dataset.gapBottom = gapBottomVh;
    
    pipesContainer.appendChild(topPipe);
    pipesContainer.appendChild(bottomPipe);
    
    // Update last pipe position for next spawn (constant spacing in vh, converted to vw)
    // Convert vh spacing to vw based on aspect ratio
    let vhToVw = (window.innerHeight / window.innerWidth) * 100;
    lastPipePosition += (pipeSpacing * vhToVw) / 100;
}

function updatePipes() {
    let pipes = document.querySelectorAll('.pipe');
    let chipmunkRect = chipmunk.getBoundingClientRect();
    let rightmostPipePosition = -Infinity;
    
    // Convert pipe speed from vh to vw for horizontal movement
    let vhToVw = (window.innerHeight / window.innerWidth) * 100;
    let pipeSpeed = (pipeSpeedVh * vhToVw) / 100; // Convert vh speed to vw
    
    pipes.forEach(pipe => {
        // Get current position in vw units
        let leftVw = parseFloat(pipe.dataset.position || '100');
        leftVw -= pipeSpeed;
        pipe.dataset.position = leftVw.toString();
        pipe.style.left = leftVw + 'vw';
        
        // Track rightmost pipe position for spawning
        if (leftVw > rightmostPipePosition) {
            rightmostPipePosition = leftVw;
        }
        
        // Check if chipmunk passed the pipe (for scoring)
        let pipeRect = pipe.getBoundingClientRect();
        let pipeId = pipe.dataset.pipeId;
        
        if (pipe.dataset.passed === 'false' && pipeRect.right < chipmunkRect.left) {
            pipe.dataset.passed = 'true';
            // Only score once per pipe pair
            if (pipe.classList.contains('pipe-top') && !scoredPipes.has(pipeId)) {
                scoredPipes.add(pipeId);
                score++;
                updateScore();
                
                // Check for birthday reveal
                if (score >= /*23*/3) {
                    endGame(true);
                    return;
                }
            }
        }
        
        // Remove pipes that are fully off screen (in vw units)
        // Calculate pipe width in vw to ensure it's fully off screen before removing
        let pipeWidthVw = (pipeRect.width / window.innerWidth) * 100;
        // Remove when the pipe's right edge (leftVw + pipeWidthVw) is off the left edge of screen
        if (leftVw + pipeWidthVw < 0) {
            pipe.remove();
        }
    });
    
    // Spawn new pipe when rightmost pipe crosses the spawn threshold
    // This ensures constant spacing regardless of frame rate or lag
    // Convert vh spacing to vw for threshold calculation (reuse vhToVw and pipeSpeed from above)
    let spacingInVw = (pipeSpacing * vhToVw) / 100;
    
    // Spawn new pipe if no pipes exist
    if (pipes.length === 0) {
        // Capture position before spawning
        let spawnPosition = lastPipePosition;
        spawnPipe();
        // After spawning, the new pipe is at spawnPosition (before lastPipePosition was incremented)
        rightmostPipeAtLastSpawn = spawnPosition;
        // Set threshold: spawn next pipe when rightmost pipe has moved spacingInVw distance
        nextSpawnThreshold = rightmostPipeAtLastSpawn - spacingInVw;
    } 
    // Spawn when rightmost pipe has moved spacingInVw distance from where it was at last spawn
    else if (rightmostPipePosition <= nextSpawnThreshold) {
        // Capture position before spawning
        let spawnPosition = lastPipePosition;
        spawnPipe();
        // After spawning, the new pipe is at spawnPosition (before lastPipePosition was incremented)
        rightmostPipeAtLastSpawn = spawnPosition;
        // Set threshold: spawn next pipe when rightmost pipe has moved spacingInVw more
        nextSpawnThreshold = rightmostPipeAtLastSpawn - spacingInVw;
    }
}

function checkCollisions() {
    let chipmunkRect = chipmunk.getBoundingClientRect();
    let pipes = document.querySelectorAll('.pipe');
    
    // Add collision padding to account for transparent areas in the chipmunk image
    // This makes collisions more forgiving - only count when there's significant overlap
    let collisionPadding = 0.2; // 20% padding on all sides (more forgiving)
    let chipmunkWidth = chipmunkRect.width * (1 - collisionPadding * 2);
    let chipmunkHeight = chipmunkRect.height * (1 - collisionPadding * 2);
    let chipmunkCenterX = chipmunkRect.left + chipmunkRect.width / 2;
    let chipmunkCenterY = chipmunkRect.top + chipmunkRect.height / 2;
    
    // Create a smaller collision box for the chipmunk (only check center area)
    let chipmunkCollisionBox = {
        left: chipmunkCenterX - chipmunkWidth / 2,
        right: chipmunkCenterX + chipmunkWidth / 2,
        top: chipmunkCenterY - chipmunkHeight / 2,
        bottom: chipmunkCenterY + chipmunkHeight / 2
    };
    
    pipes.forEach(pipe => {
        let pipeRect = pipe.getBoundingClientRect();
        
        // Only check collisions if pipe is actually visible on screen
        // This prevents false collisions with pipes that are off-screen
        if (pipeRect.right < 0 || pipeRect.left > window.innerWidth) {
            return; // Pipe is off-screen, skip collision check
        }
        
        // Check collision with the padded chipmunk box
        // Only trigger if there's actual overlap (not just touching edges)
        let overlapX = Math.min(chipmunkCollisionBox.right, pipeRect.right) - Math.max(chipmunkCollisionBox.left, pipeRect.left);
        let overlapY = Math.min(chipmunkCollisionBox.bottom, pipeRect.bottom) - Math.max(chipmunkCollisionBox.top, pipeRect.top);
        
        if (overlapX > 0 && overlapY > 0) {
            // Only end game if there's meaningful overlap (at least 5px)
            if (overlapX > 5 && overlapY > 5) {
                endGame(false);
                return;
            }
        }
    });
}

function updateScore() {
    scoreDisplay.textContent = 'Score: ' + score;
}

function endGame(isBirthday) {
    gameRunning = false;
    cancelAnimationFrame(gameLoop);
    
    if (isBirthday) {
        // Redirect to birthday page
        window.location.href = 'birthday.html?score=' + score;
    } else {
        // Show game over screen
        gameScreen.classList.add('hidden');
        gameOverScreen.classList.remove('hidden');
        finalScoreDisplay.textContent = 'Score: ' + score;
    }
}

// Event listeners
startButton.addEventListener('click', startGame);
restartButton.addEventListener('click', startGame);

// Input handlers
// Desktop: Click on game area to jump
gameArea.addEventListener('click', (e) => {
    // Don't jump if clicking on buttons or other UI elements
    if (e.target.tagName === 'BUTTON' || e.target.closest('button')) {
        return;
    }
    if (gameRunning) {
        e.preventDefault();
        jump();
    }
});

// Mobile: Touch on game area to jump
gameArea.addEventListener('touchstart', (e) => {
    // Don't jump if touching buttons or other UI elements
    if (e.target.tagName === 'BUTTON' || e.target.closest('button')) {
        return;
    }
    if (gameRunning) {
        e.preventDefault();
        jump();
    }
});

// Desktop: Spacebar to jump
document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === ' ') {
        e.preventDefault();
        if (gameRunning) {
            jump();
        } else if (startScreen.classList.contains('hidden') === false) {
            startGame();
        }
    }
});

// Handle window resize
window.addEventListener('resize', () => {
    if (gameRunning) {
        gameWidth = window.innerWidth;
        gameHeight = window.innerHeight;
    }
});

// Prevent default touch behaviors on game area (prevents scrolling)
gameArea.addEventListener('touchmove', (e) => {
    if (gameRunning) {
        e.preventDefault();
    }
}, { passive: false });
