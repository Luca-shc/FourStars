// Brawler definitions and system
const BRAWLERS = {
    pyro: {
        name: 'Pyro',
        icon: '🔥',
        color: '#ff6600',
        health: 600,
        speed: 250,
        attackDamage: 80,
        attackRange: 150,
        attackCooldown: 0.6,
        attackSize: 50,
        ability: 'Inferno',
        abilityCooldown: 8,
        description: 'High damage area attacks',
        stats: {
            damage: 90,
            health: 70,
            speed: 60,
            range: 50
        }
    },
    frostbyte: {
        name: 'Frostbyte',
        icon: '❄️',
        color: '#00ccff',
        health: 500,
        speed: 350,
        attackDamage: 60,
        attackRange: 120,
        attackCooldown: 0.4,
        attackSize: 30,
        ability: 'Freeze',
        abilityCooldown: 7,
        description: 'Fast with freezing abilities',
        stats: {
            damage: 60,
            health: 50,
            speed: 95,
            range: 40
        }
    },
    thunderstrike: {
        name: 'Thunderstrike',
        icon: '⚡',
        color: '#ffff00',
        health: 550,
        speed: 280,
        attackDamage: 70,
        attackRange: 200,
        attackCooldown: 0.7,
        attackSize: 40,
        ability: 'Chain Lightning',
        abilityCooldown: 6,
        description: 'Chain lightning attacks',
        stats: {
            damage: 70,
            health: 55,
            speed: 70,
            range: 80
        }
    },
    venom: {
        name: 'Venom',
        icon: '☠️',
        color: '#99ff00',
        health: 520,
        speed: 270,
        attackDamage: 50,
        attackRange: 140,
        attackCooldown: 0.5,
        attackSize: 35,
        ability: 'Toxic Cloud',
        abilityCooldown: 7,
        description: 'Poison damage over time',
        stats: {
            damage: 50,
            health: 52,
            speed: 68,
            range: 55
        }
    },
    tank: {
        name: 'Tank',
        icon: '🛡️',
        color: '#ff0000',
        health: 900,
        speed: 200,
        attackDamage: 100,
        attackRange: 100,
        attackCooldown: 1.0,
        attackSize: 60,
        ability: 'Shield Bash',
        abilityCooldown: 9,
        description: 'High HP with knockback',
        stats: {
            damage: 100,
            health: 95,
            speed: 40,
            range: 30
        }
    },
    scout: {
        name: 'Scout',
        icon: '💨',
        color: '#00ff88',
        health: 450,
        speed: 400,
        attackDamage: 40,
        attackRange: 100,
        attackCooldown: 0.25,
        attackSize: 25,
        ability: 'Dash',
        abilityCooldown: 5,
        description: 'Fastest with rapid fire',
        stats: {
            damage: 40,
            health: 45,
            speed: 100,
            range: 35
        }
    }
};

// Brawler class
class Brawler {
    constructor(type, x, y, isAI = false) {
        const config = BRAWLERS[type];
        
        this.type = type;
        this.name = config.name;
        this.icon = config.icon;
        this.color = config.color;
        
        // Position and physics
        this.x = x;
        this.y = y;
        this.radius = 20;
        this.velocity = new Vector2(0, 0);
        this.acceleration = new Vector2(0, 0);
        this.maxSpeed = config.speed;
        
        // Health
        this.maxHealth = config.health;
        this.health = config.health;
        
        // Combat
        this.attackDamage = config.attackDamage;
        this.attackRange = config.attackRange;
        this.attackCooldown = config.attackCooldown;
        this.attackTimer = 0;
        this.attackSize = config.attackSize;
        
        // Ability
        this.abilityName = config.ability;
        this.abilityCooldown = config.abilityCooldown;
        this.abilityTimer = 0;
        
        // AI
        this.isAI = isAI;
        this.aiTimer = 0;
        this.aiTarget = null;
        
        // Status effects
        this.frozen = false;
        this.frozenTimer = 0;
        this.poisoned = false;
        this.poisonTimer = 0;
        this.poisonDamageTimer = 0;
        
        // Animation
        this.attackAnimation = new Animation(0.3);
        this.lastAttackX = 0;
        this.lastAttackY = 0;
    }
    
    update(dt, game) {
        // Update timers
        this.attackTimer = Math.max(0, this.attackTimer - dt);
        this.abilityTimer = Math.max(0, this.abilityTimer - dt);
        
        // Status effects
        if (this.frozen) {
            this.frozenTimer -= dt;
            if (this.frozenTimer <= 0) {
                this.frozen = false;
            }
            this.velocity.multiply(0.5);
        }
        
        if (this.poisoned) {
            this.poisonTimer -= dt;
            this.poisonDamageTimer -= dt;
            
            if (this.poisonTimer <= 0) {
                this.poisoned = false;
            }
            
            if (this.poisonDamageTimer <= 0) {
                this.takeDamage(5);
                this.poisonDamageTimer = 0.5;
            }
        }
        
        // Apply friction
        this.velocity.multiply(0.92);
        
        // Apply acceleration
        this.velocity.add(this.acceleration);
        
        // Limit speed
        const speed = this.velocity.magnitude();
        if (speed > this.maxSpeed) {
            this.velocity.normalize().multiply(this.maxSpeed);
        }
        
        // Reset acceleration
        this.acceleration.x = 0;
        this.acceleration.y = 0;
        
        // Update position
        this.x += this.velocity.x * dt;
        this.y += this.velocity.y * dt;
        
        // Update animation
        this.attackAnimation.update(dt);
        
        // AI behavior
        if (this.isAI) {
            this.updateAI(dt, game);
        }
    }
    
    updateAI(dt, game) {
        this.aiTimer -= dt;
        
        if (this.aiTimer <= 0) {
            this.aiTimer = 1;
            
            // Find nearest enemy
            let nearest = null;
            let nearestDist = Infinity;
            
            for (const player of game.players) {
                if (player === this) continue;
                
                const dist = this.distanceTo(player);
                if (dist < nearestDist) {
                    nearest = player;
                    nearestDist = dist;
                }
            }
            
            this.aiTarget = nearest;
        }
        
        if (this.aiTarget && !this.aiTarget.isDead()) {
            const dx = this.aiTarget.x - this.x;
            const dy = this.aiTarget.y - this.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist < this.attackRange + 50) {
                this.attack(dx, dy);
            } else if (dist < 300) {
                this.move(dx, dy);
            } else {
                this.move(Random.range(-1, 1) * 100, Random.range(-1, 1) * 100);
            }
        } else {
            this.move(Random.range(-1, 1) * 100, Random.range(-1, 1) * 100);
        }
    }
    
    move(dx, dy) {
        const vec = new Vector2(dx, dy);
        if (vec.magnitude() > 0) {
            vec.normalize().multiply(this.maxSpeed * 0.8);
            this.acceleration.add(vec);
        }
    }
    
    attack(dx, dy) {
        if (this.attackTimer > 0) return;
        
        this.attackTimer = this.attackCooldown;
        this.attackAnimation.play();
        
        const vec = new Vector2(dx, dy);
        vec.normalize();
        
        this.lastAttackX = vec.x;
        this.lastAttackY = vec.y;
        
        return {
            x: this.x + vec.x * this.attackRange,
            y: this.y + vec.y * this.attackRange,
            damage: this.attackDamage,
            size: this.attackSize,
            type: this.type,
            source: this
        };
    }
    
    useAbility() {
        if (this.abilityTimer > 0) return false;
        
        this.abilityTimer = this.abilityCooldown;
        return true;
    }
    
    takeDamage(amount) {
        this.health = Math.max(0, this.health - amount);
    }
    
    heal(amount) {
        this.health = Math.min(this.maxHealth, this.health + amount);
    }
    
    applyFreeze(duration) {
        this.frozen = true;
        this.frozenTimer = duration;
    }
    
    applyPoison(duration) {
        this.poisoned = true;
        this.poisonTimer = duration;
        this.poisonDamageTimer = 0;
    }
    
    distanceTo(other) {
        const dx = this.x - other.x;
        const dy = this.y - other.y;
        return Math.sqrt(dx * dx + dy * dy);
    }
    
    isDead() {
        return this.health <= 0;
    }
    
    draw(ctx, camera) {
        const screenX = camera.toScreenX(this.x);
        const screenY = camera.toScreenY(this.y);
        
        // Draw body
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(screenX, screenY, this.radius, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw health bar
        const barWidth = 50;
        const barHeight = 6;
        const healthPercent = this.health / this.maxHealth;
        
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(screenX - barWidth / 2, screenY - this.radius - 15, barWidth, barHeight);
        
        ctx.fillStyle = `hsl(${healthPercent * 120}, 100%, 50%)`;
        ctx.fillRect(screenX - barWidth / 2, screenY - this.radius - 15, barWidth * healthPercent, barHeight);
        
        // Draw status effects
        let effectY = screenY - this.radius - 25;
        if (this.frozen) {
            ctx.fillStyle = '#00ccff';
            ctx.font = '10px Arial';
            ctx.fillText('FROZEN', screenX - 18, effectY);
            effectY -= 12;
        }
        if (this.poisoned) {
            ctx.fillStyle = '#99ff00';
            ctx.font = '10px Arial';
            ctx.fillText('POISON', screenX - 18, effectY);
        }
        
        // Draw icon
        ctx.font = 'bold 24px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.icon, screenX, screenY);
    }
}
