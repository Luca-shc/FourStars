// Main game engine
class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        // Set canvas size based on window
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
        
        // Game systems
        this.input = new InputManager();
        this.gameState = new GameState();
        this.uiManager = new UIManager();
        
        // Game objects
        this.player = null;
        this.players = [];
        this.attacks = [];
        this.particles = new ParticleSystem();
        this.camera = new Camera(this.canvas.width, this.canvas.height);
        this.map = null;
        
        // Game timing
        this.lastTime = Date.now();
        this.running = false;
        this.deltaTime = 0;
        
        // Store reference for UI
        window.gameInstance = this;
        
        // Start game loop
        this.gameLoop();
    }
    
    resizeCanvas() {
        // Keep 16:9 aspect ratio
        const maxWidth = window.innerWidth;
        const maxHeight = window.innerHeight;
        
        let width = 1280;
        let height = 720;
        
        if (maxWidth < width) {
            width = maxWidth;
            height = (width * 720) / 1280;
        }
        if (maxHeight < height) {
            height = maxHeight;
            width = (height * 1280) / 720;
        }
        
        this.canvas.width = width;
        this.canvas.height = height;
    }
    
    selectBrawler(brawlerType) {
        this.gameState.selectedBrawler = brawlerType;
    }
    
    startGame() {
        if (!this.gameState.selectedBrawler) return;
        
        this.gameState.reset();
        
        // Create map
        const mapTypes = ['arena', 'jungle', 'factory'];
        const selectedMap = mapTypes[Math.floor(Math.random() * mapTypes.length)];
        this.map = new GameMap(1600, 900, selectedMap);
        
        // Create player
        this.player = new Brawler(
            this.gameState.selectedBrawler,
            this.map.width / 2,
            this.map.height / 2,
            false
        );
        
        this.players = [this.player];
        
        // Create AI opponents
        for (let i = 0; i < 5; i++) {
            const brawlerTypes = Object.keys(BRAWLERS);
            let randomType = brawlerTypes[Math.floor(Math.random() * brawlerTypes.length)];
            
            // Avoid duplicate player type
            while (randomType === this.gameState.selectedBrawler && brawlerTypes.length > 1) {
                randomType = brawlerTypes[Math.floor(Math.random() * brawlerTypes.length)];
            }
            
            const x = Math.random() * (this.map.width - 200) + 100;
            const y = Math.random() * (this.map.height - 200) + 100;
            
            const ai = new Brawler(randomType, x, y, true);
            this.players.push(ai);
        }
        
        this.gameState.state = 'playing';
        this.running = true;
        this.uiManager.showGame();
    }
    
    gameLoop() {
        const now = Date.now();
        this.deltaTime = Math.min((now - this.lastTime) / 1000, 0.016); // Cap at 60 FPS
        this.lastTime = now;
        
        // Handle menu state
        if (this.gameState.state === 'menu') {
            this.uiManager.showMainMenu();
        } else if (this.gameState.state === 'characterSelect') {
            this.uiManager.showCharacterSelect();
        } else if (this.gameState.state === 'playing' && this.running) {
            this.update();
            this.draw();
        } else if (this.gameState.state === 'gameOver') {
            // Show game over screen
        }
        
        requestAnimationFrame(() => this.gameLoop());
    }
    
    update() {
        if (!this.player || this.player.isDead()) {
            this.endGame();
            return;
        }
        
        // Get player input
        const movement = this.input.getMovementInput();
        const attacking = this.input.isAttacking();
        const usingAbility = this.input.isUsingAbility();
        
        // Update player
        if (movement.magnitude() > 0) {
            this.player.move(movement.x * this.player.maxSpeed, movement.y * this.player.maxSpeed);
        }
        
        this.player.update(this.deltaTime, this);
        
        // Handle player attack
        if (attacking && this.player.attackTimer <= 0) {
            const direction = this.input.getAttackDirection(
                this.player.x,
                this.player.y
            );
            const attack = this.player.attack(direction.x * 100, direction.y * 100);
            if (attack) {
                this.attacks.push(attack);
                this.particles.emit(
                    this.player.x + direction.x * 40,
                    this.player.y + direction.y * 40,
                    8,
                    direction.x * 50,
                    direction.y * 50,
                    100,
                    0.5,
                    this.player.color
                );
            }
        }
        
        // Handle ability
        if (usingAbility && this.player.abilityTimer <= 0) {
            this.player.useAbility();
            this.useSpecialAbility(this.player);
        }
        
        // Update AI
        for (const ai of this.players) {
            if (ai === this.player) continue;
            ai.update(this.deltaTime, this);
            
            if (ai.aiTarget && !ai.aiTarget.isDead() && ai.attackTimer <= 0) {
                const dx = ai.aiTarget.x - ai.x;
                const dy = ai.aiTarget.y - ai.y;
                const attack = ai.attack(dx, dy);
                if (attack) {
                    this.attacks.push(attack);
                    this.particles.emit(
                        ai.x + (dx / Math.sqrt(dx * dx + dy * dy)) * 40,
                        ai.y + (dy / Math.sqrt(dx * dx + dy * dy)) * 40,
                        5,
                        dx / Math.sqrt(dx * dx + dy * dy) * 30,
                        dy / Math.sqrt(dx * dx + dy * dy) * 30,
                        80,
                        0.3,
                        ai.color
                    );
                }
            }
        }
        
        // Update attacks
        for (let i = this.attacks.length - 1; i >= 0; i--) {
            const attack = this.attacks[i];
            let hit = false;
            
            for (const target of this.players) {
                if (target === attack.source) continue;
                
                const dist = Math.sqrt(
                    (target.x - attack.x) ** 2 +
                    (target.y - attack.y) ** 2
                );
                
                if (dist < target.radius + attack.size) {
                    target.takeDamage(attack.damage);
                    
                    // Special effects based on brawler type
                    if (attack.type === 'frostbyte') {
                        target.applyFreeze(0.5);
                    } else if (attack.type === 'venom') {
                        target.applyPoison(3);
                    }
                    
                    this.particles.emit(target.x, target.y, 15, 0, 0, 200, 0.5, attack.source.color);
                    this.attacks.splice(i, 1);
                    hit = true;
                    
                    if (target.isDead()) {
                        this.gameState.score += 100 * this.gameState.level;
                        this.gameState.enemiesDefeated++;
                        
                        if (this.gameState.enemiesDefeated % 5 === 0) {
                            this.gameState.level++;
                            this.spawnNewEnemy();
                        }
                    }
                    break;
                }
            }
            
            if (!hit) {
                this.attacks.splice(i, 1);
            }
        }
        
        // Update particles
        this.particles.update(this.deltaTime);
        
        // Map collisions
        for (const player of this.players) {
            this.map.checkCollisions(player);
        }
        
        // Update camera
        this.camera.follow(this.player, this.map.width, this.map.height);
    }
    
    useSpecialAbility(brawler) {
        const ability = brawler.abilityName;
        
        switch (brawler.type) {
            case 'pyro':
                // Inferno - large damage explosion
                this.particles.emit(brawler.x, brawler.y, 30, 0, 0, 300, 0.8, brawler.color);
                for (const target of this.players) {
                    if (target === brawler) continue;
                    const dist = brawler.distanceTo(target);
                    if (dist < 200) {
                        target.takeDamage(150);
                    }
                }
                break;
            
            case 'frostbyte':
                // Freeze - freeze all nearby enemies
                for (const target of this.players) {
                    if (target === brawler) continue;
                    const dist = brawler.distanceTo(target);
                    if (dist < 250) {
                        target.applyFreeze(2);
                        this.particles.emit(target.x, target.y, 20, 0, 0, 150, 0.5, '#00ccff');
                    }
                }
                break;
            
            case 'thunderstrike':
                // Chain lightning
                let targets = this.players
                    .filter(t => t !== brawler && t.distanceTo(brawler) < 300)
                    .sort((a, b) => brawler.distanceTo(a) - brawler.distanceTo(b))
                    .slice(0, 3);
                
                for (const target of targets) {
                    target.takeDamage(120);
                    this.particles.emit(target.x, target.y, 15, 0, 0, 200, 0.4, '#ffff00');
                }
                break;
            
            case 'venom':
                // Toxic cloud
                for (const target of this.players) {
                    if (target === brawler) continue;
                    const dist = brawler.distanceTo(target);
                    if (dist < 280) {
                        target.applyPoison(5);
                        this.particles.emit(target.x, target.y, 10, 0, 0, 100, 0.6, '#99ff00');
                    }
                }
                break;
            
            case 'tank':
                // Shield bash - knockback
                for (const target of this.players) {
                    if (target === brawler) continue;
                    const dist = brawler.distanceTo(target);
                    if (dist < 150) {
                        target.takeDamage(100);
                        const dx = target.x - brawler.x;
                        const dy = target.y - brawler.y;
                        const mag = Math.sqrt(dx * dx + dy * dy) || 1;
                        target.velocity.x = (dx / mag) * 400;
                        target.velocity.y = (dy / mag) * 400;
                    }
                }
                break;
            
            case 'scout':
                // Dash - speed boost and rapid fire
                brawler.maxSpeed *= 2;
                brawler.attackCooldown *= 0.3;
                setTimeout(() => {
                    brawler.maxSpeed /= 2;
                    brawler.attackCooldown /= 0.3;
                }, 3000);
                break;
        }
    }
    
    spawnNewEnemy() {
        const brawlerTypes = Object.keys(BRAWLERS);
        const randomType = brawlerTypes[Math.floor(Math.random() * brawlerTypes.length)];
        
        const x = Math.random() * (this.map.width - 200) + 100;
        const y = Math.random() * (this.map.height - 200) + 100;
        
        const ai = new Brawler(randomType, x, y, true);
        this.players.push(ai);
    }
    
    endGame() {
        this.running = false;
        this.gameState.state = 'gameOver';
        
        this.uiManager.showGameOver(
            this.gameState.score,
            this.gameState.level,
            this.gameState.enemiesDefeated,
            this.gameState.getTimeSurvived()
        );
    }
    
    draw() {
        // Clear canvas
        this.ctx.fillStyle = 'rgba(10, 17, 40, 0.2)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw map
        this.map.draw(this.ctx, this.camera);
        
        // Draw particles
        this.particles.draw(this.ctx);
        
        // Draw attacks
        for (const attack of this.attacks) {
            const screenX = this.camera.toScreenX(attack.x);
            const screenY = this.camera.toScreenY(attack.y);
            
            this.ctx.fillStyle = attack.source.color;
            this.ctx.globalAlpha = 0.8;
            this.ctx.beginPath();
            this.ctx.arc(screenX, screenY, attack.size, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.globalAlpha = 1;
        }
        
        // Draw players
        for (const player of this.players) {
            if (!player.isDead()) {
                player.draw(this.ctx, this.camera);
            }
        }
        
        // Update UI
        this.uiManager.updateHUD(this.player);
        this.uiManager.updateEnemyList(this.players);
    }
}

// Start game when document is loaded
document.addEventListener('DOMContentLoaded', () => {
    const game = new Game();
    
    // Handle character selection
    document.addEventListener('click', (e) => {
        if (e.target.classList.contains('brawler-card')) {
            // Find the brawler type from the card content
            const cards = document.querySelectorAll('.brawler-card');
            let index = 0;
            for (let i = 0; i < cards.length; i++) {
                if (cards[i] === e.target.closest('.brawler-card')) {
                    index = i;
                    break;
                }
            }
            
            const brawlerTypes = Object.keys(BRAWLERS);
            if (index < brawlerTypes.length) {
                game.gameState.selectedBrawler = brawlerTypes[index];
                
                // Show play confirmation
                const playConfirmBtn = document.createElement('button');
                playConfirmBtn.className = 'btn-primary';
                playConfirmBtn.textContent = 'START GAME';
                playConfirmBtn.addEventListener('click', () => {
                    game.startGame();
                });
                
                const existingBtn = document.querySelector('.btn-primary');
                if (existingBtn && existingBtn.textContent !== 'PLAY') {
                    existingBtn.replaceWith(playConfirmBtn);
                } else {
                    document.querySelector('.menu-content').appendChild(playConfirmBtn);
                }
            }
        }
    });
    
    // Allow starting game by pressing Enter after character selection
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && game.gameState.selectedBrawler && game.gameState.state === 'characterSelect') {
            game.startGame();
        }
    });
});
