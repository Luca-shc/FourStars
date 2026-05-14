// Player input and management
class InputManager {
    constructor() {
        this.keys = {};
        this.mousePos = { x: 0, y: 0 };
        this.mouseDown = false;
        this.touchDown = false;
        
        window.addEventListener('keydown', (e) => this.keys[e.key.toLowerCase()] = true);
        window.addEventListener('keyup', (e) => this.keys[e.key.toLowerCase()] = false);
        
        window.addEventListener('mousemove', (e) => {
            const rect = document.getElementById('gameCanvas').getBoundingClientRect();
            this.mousePos.x = (e.clientX - rect.left) * (1280 / rect.width);
            this.mousePos.y = (e.clientY - rect.top) * (720 / rect.height);
        });
        
        window.addEventListener('mousedown', () => this.mouseDown = true);
        window.addEventListener('mouseup', () => this.mouseDown = false);
        
        // Touch support
        window.addEventListener('touchmove', (e) => {
            const touch = e.touches[0];
            const rect = document.getElementById('gameCanvas').getBoundingClientRect();
            this.mousePos.x = (touch.clientX - rect.left) * (1280 / rect.width);
            this.mousePos.y = (touch.clientY - rect.top) * (720 / rect.height);
        });
        
        window.addEventListener('touchstart', () => this.touchDown = true);
        window.addEventListener('touchend', () => this.touchDown = false);
    }
    
    getMovementInput() {
        const input = new Vector2(0, 0);
        
        if (this.keys['w'] || this.keys['arrowup']) input.y -= 1;
        if (this.keys['s'] || this.keys['arrowdown']) input.y += 1;
        if (this.keys['a'] || this.keys['arrowleft']) input.x -= 1;
        if (this.keys['d'] || this.keys['arrowright']) input.x += 1;
        
        if (input.magnitude() > 0) {
            input.normalize();
        }
        
        return input;
    }
    
    isAttacking() {
        return this.keys[' '] || this.mouseDown || this.touchDown;
    }
    
    isUsingAbility() {
        return this.keys['e'];
    }
    
    getAttackDirection(playerX, playerY) {
        const dx = this.mousePos.x - playerX;
        const dy = this.mousePos.y - playerY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist > 0) {
            return { x: dx / dist, y: dy / dist };
        }
        return { x: 1, y: 0 };
    }
}

class GameState {
    constructor() {
        this.state = 'menu'; // menu, characterSelect, playing, gameOver
        this.selectedBrawler = null;
        this.score = 0;
        this.level = 1;
        this.timeStarted = 0;
        this.enemiesDefeated = 0;
    }
    
    reset() {
        this.score = 0;
        this.level = 1;
        this.timeStarted = Date.now();
        this.enemiesDefeated = 0;
    }
    
    getTimeSurvived() {
        return Math.floor((Date.now() - this.timeStarted) / 1000);
    }
}

class UIManager {
    constructor() {
        this.mainMenu = document.getElementById('mainMenu');
        this.characterSelect = document.getElementById('characterSelect');
        this.gameHUD = document.getElementById('gameHUD');
        this.gameOverScreen = document.getElementById('gameOverScreen');
        
        this.setupEventListeners();
        this.renderBrawlerSelection();
    }
    
    setupEventListeners() {
        document.getElementById('playBtn').addEventListener('click', () => {
            this.showCharacterSelect();
        });
        
        document.getElementById('backBtn').addEventListener('click', () => {
            this.showMainMenu();
        });
        
        document.getElementById('restartBtn').addEventListener('click', () => {
            window.location.reload();
        });
        
        document.getElementById('menuBtn').addEventListener('click', () => {
            window.location.reload();
        });
    }
    
    renderBrawlerSelection() {
        const grid = document.getElementById('brawlerGrid');
        grid.innerHTML = '';
        
        for (const [key, brawler] of Object.entries(BRAWLERS)) {
            const card = document.createElement('div');
            card.className = 'brawler-card';
            card.innerHTML = `
                <div class="brawler-icon">${brawler.icon}</div>
                <div class="brawler-name">${brawler.name}</div>
                <div class="brawler-stats">
                    <div class="brawler-stat">
                        <span>HP:</span>
                        <div class="stat-bar"><div class="stat-fill" style="width: ${(brawler.stats.health / 100) * 100}%"></div></div>
                    </div>
                    <div class="brawler-stat">
                        <span>DMG:</span>
                        <div class="stat-bar"><div class="stat-fill" style="width: ${(brawler.stats.damage / 100) * 100}%"></div></div>
                    </div>
                    <div class="brawler-stat">
                        <span>SPD:</span>
                        <div class="stat-bar"><div class="stat-fill" style="width: ${brawler.stats.speed}%"></div></div>
                    </div>
                </div>
            `;
            
            card.addEventListener('click', () => {
                // Remove previous selection
                document.querySelectorAll('.brawler-card').forEach(c => c.classList.remove('selected'));
                card.classList.add('selected');
                window.gameInstance.selectBrawler(key);
            });
            
            grid.appendChild(card);
        }
    }
    
    showMainMenu() {
        this.mainMenu.classList.remove('hidden');
        this.characterSelect.classList.add('hidden');
        this.gameHUD.classList.add('hidden');
        this.gameOverScreen.classList.add('hidden');
    }
    
    showCharacterSelect() {
        this.mainMenu.classList.add('hidden');
        this.characterSelect.classList.remove('hidden');
        this.gameHUD.classList.add('hidden');
        this.gameOverScreen.classList.add('hidden');
    }
    
    showGame() {
        this.mainMenu.classList.add('hidden');
        this.characterSelect.classList.add('hidden');
        this.gameHUD.classList.remove('hidden');
        this.gameOverScreen.classList.add('hidden');
    }
    
    showGameOver(score, level, enemiesDefeated, timeSurvived) {
        this.mainMenu.classList.add('hidden');
        this.characterSelect.classList.add('hidden');
        this.gameHUD.classList.add('hidden');
        this.gameOverScreen.classList.remove('hidden');
        
        document.getElementById('finalScore').textContent = score;
        document.getElementById('finalLevel').textContent = level;
        document.getElementById('enemiesDefeated').textContent = enemiesDefeated;
        document.getElementById('timeSurvived').textContent = timeSurvived + 's';
    }
    
    updateHUD(player) {
        document.getElementById('playerName').textContent = player.name;
        document.getElementById('playerHealth').textContent = Math.ceil(player.health) + '/' + player.maxHealth;
        document.getElementById('playerLevel').textContent = window.gameInstance.gameState.level;
        document.getElementById('playerScore').textContent = window.gameInstance.gameState.score;
        
        const healthPercent = (player.health / player.maxHealth) * 100;
        document.getElementById('healthBar').style.width = healthPercent + '%';
        
        const cooldownPercent = (player.abilityTimer / player.abilityCooldown) * 100;
        document.getElementById('cooldownBar').style.width = Math.max(0, 100 - cooldownPercent) + '%';
        document.getElementById('abilityName').textContent = player.abilityName + ' (Ready)';
        
        if (player.abilityTimer > 0) {
            document.getElementById('abilityName').textContent = player.abilityName + ' (' + player.abilityTimer.toFixed(1) + 's)';
        }
    }
    
    updateEnemyList(players) {
        const list = document.getElementById('enemyList');
        list.innerHTML = '';
        
        for (const player of players) {
            if (player === window.gameInstance.player) continue;
            
            const item = document.createElement('div');
            item.className = 'enemy-item';
            item.innerHTML = `
                <div class="name">${player.icon} ${player.name}</div>
                <div class="health">HP: ${Math.ceil(player.health)}/${player.maxHealth}</div>
            `;
            list.appendChild(item);
        }
    }
}
