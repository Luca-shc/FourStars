// Map and arena system
class MapObject {
    constructor(x, y, width, height, type) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.type = type;
    }
    
    getBounds() {
        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height
        };
    }
    
    draw(ctx, camera) {
        const screenX = camera.toScreenX(this.x);
        const screenY = camera.toScreenY(this.y);
        
        switch (this.type) {
            case 'wall':
                ctx.fillStyle = '#444';
                ctx.fillRect(screenX, screenY, this.width, this.height);
                ctx.strokeStyle = '#666';
                ctx.lineWidth = 2;
                ctx.strokeRect(screenX, screenY, this.width, this.height);
                break;
            
            case 'hazard':
                ctx.fillStyle = 'rgba(255, 50, 50, 0.5)';
                ctx.fillRect(screenX, screenY, this.width, this.height);
                ctx.strokeStyle = '#ff3333';
                ctx.lineWidth = 2;
                ctx.strokeRect(screenX, screenY, this.width, this.height);
                
                // Draw hazard pattern
                ctx.strokeStyle = 'rgba(255, 50, 50, 0.3)';
                for (let i = 0; i < 3; i++) {
                    ctx.strokeRect(screenX + i * 5, screenY + i * 5, this.width - i * 10, this.height - i * 10);
                }
                break;
            
            case 'powerup':
                ctx.fillStyle = '#ffff00';
                ctx.beginPath();
                ctx.arc(screenX + this.width / 2, screenY + this.height / 2, this.width / 2, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#ff9900';
                ctx.lineWidth = 2;
                ctx.stroke();
                break;
        }
    }
}

class GameMap {
    constructor(width, height, mapType = 'arena') {
        this.width = width;
        this.height = height;
        this.mapType = mapType;
        this.objects = [];
        this.powerUps = [];
        this.hazards = [];
        
        this.generateMap();
    }
    
    generateMap() {
        switch (this.mapType) {
            case 'arena':
                this.generateArena();
                break;
            case 'jungle':
                this.generateJungle();
                break;
            case 'factory':
                this.generateFactory();
                break;
            default:
                this.generateArena();
        }
    }
    
    generateArena() {
        // Border walls
        this.objects.push(new MapObject(0, 0, this.width, 30, 'wall')); // top
        this.objects.push(new MapObject(0, this.height - 30, this.width, 30, 'wall')); // bottom
        this.objects.push(new MapObject(0, 0, 30, this.height, 'wall')); // left
        this.objects.push(new MapObject(this.width - 30, 0, 30, this.height, 'wall')); // right
        
        // Center obstacles
        this.objects.push(new MapObject(this.width / 2 - 50, this.height / 2 - 30, 100, 60, 'wall'));
        
        // Side obstacles
        this.objects.push(new MapObject(100, 100, 80, 80, 'wall'));
        this.objects.push(new MapObject(this.width - 180, 100, 80, 80, 'wall'));
        this.objects.push(new MapObject(100, this.height - 180, 80, 80, 'wall'));
        this.objects.push(new MapObject(this.width - 180, this.height - 180, 80, 80, 'wall'));
        
        // Hazards
        this.hazards.push(new MapObject(this.width / 2 - 40, 200, 80, 40, 'hazard'));
        this.hazards.push(new MapObject(this.width / 2 - 40, this.height - 240, 80, 40, 'hazard'));
        
        // Power-ups
        this.addPowerUps();
    }
    
    generateJungle() {
        // Border walls
        this.objects.push(new MapObject(0, 0, this.width, 30, 'wall'));
        this.objects.push(new MapObject(0, this.height - 30, this.width, 30, 'wall'));
        this.objects.push(new MapObject(0, 0, 30, this.height, 'wall'));
        this.objects.push(new MapObject(this.width - 30, 0, 30, this.height, 'wall'));
        
        // Trees
        for (let i = 0; i < 8; i++) {
            const x = Random.range(100, this.width - 100);
            const y = Random.range(100, this.height - 100);
            this.objects.push(new MapObject(x, y, 60, 60, 'wall'));
        }
        
        // Hazards
        for (let i = 0; i < 3; i++) {
            const x = Random.range(100, this.width - 100);
            const y = Random.range(100, this.height - 100);
            this.hazards.push(new MapObject(x, y, 100, 80, 'hazard'));
        }
        
        this.addPowerUps();
    }
    
    generateFactory() {
        // Border walls
        this.objects.push(new MapObject(0, 0, this.width, 30, 'wall'));
        this.objects.push(new MapObject(0, this.height - 30, this.width, 30, 'wall'));
        this.objects.push(new MapObject(0, 0, 30, this.height, 'wall'));
        this.objects.push(new MapObject(this.width - 30, 0, 30, this.height, 'wall'));
        
        // Grid of obstacles
        for (let i = 1; i < 4; i++) {
            for (let j = 1; j < 3; j++) {
                const x = (this.width / 4) * i - 40;
                const y = (this.height / 3) * j - 40;
                this.objects.push(new MapObject(x, y, 80, 80, 'wall'));
            }
        }
        
        // Hazardous zones
        this.hazards.push(new MapObject(50, this.height / 2 - 40, 100, 80, 'hazard'));
        this.hazards.push(new MapObject(this.width - 150, this.height / 2 - 40, 100, 80, 'hazard'));
        
        this.addPowerUps();
    }
    
    addPowerUps() {
        const types = ['health', 'damage', 'speed', 'shield'];
        for (let i = 0; i < 4; i++) {
            const type = types[i];
            const x = Random.range(100, this.width - 100);
            const y = Random.range(100, this.height - 100);
            
            this.powerUps.push({
                x: x,
                y: y,
                type: type,
                radius: 15,
                active: true
            });
        }
    }
    
    checkCollisions(brawler) {
        const circle = {
            x: brawler.x,
            y: brawler.y,
            radius: brawler.radius
        };
        
        // Check wall collisions
        for (const obj of this.objects) {
            if (Collision.circleRect(circle, obj.getBounds())) {
                // Push brawler out of wall
                const dx = brawler.x - (obj.x + obj.width / 2);
                const dy = brawler.y - (obj.y + obj.height / 2);
                const dist = Math.sqrt(dx * dx + dy * dy) || 1;
                
                const pushDist = brawler.radius + Math.max(obj.width, obj.height) / 2;
                brawler.x = obj.x + obj.width / 2 + (dx / dist) * pushDist;
                brawler.y = obj.y + obj.height / 2 + (dy / dist) * pushDist;
                
                // Stop velocity in collision direction
                brawler.velocity.multiply(0.5);
            }
        }
        
        // Check hazard collisions
        for (const hazard of this.hazards) {
            if (Collision.circleRect(circle, hazard.getBounds())) {
                brawler.takeDamage(5);
            }
        }
        
        // Check power-up collisions
        for (let i = this.powerUps.length - 1; i >= 0; i--) {
            const powerUp = this.powerUps[i];
            if (!powerUp.active) continue;
            
            const dist = Math.sqrt(
                (brawler.x - powerUp.x) ** 2 +
                (brawler.y - powerUp.y) ** 2
            );
            
            if (dist < brawler.radius + powerUp.radius) {
                this.applyPowerUp(brawler, powerUp);
                powerUp.active = false;
            }
        }
        
        // Keep brawler in map bounds
        brawler.x = Math.max(brawler.radius, Math.min(brawler.x, this.width - brawler.radius));
        brawler.y = Math.max(brawler.radius, Math.min(brawler.y, this.height - brawler.radius));
    }
    
    applyPowerUp(brawler, powerUp) {
        switch (powerUp.type) {
            case 'health':
                brawler.heal(200);
                break;
            case 'damage':
                brawler.attackDamage *= 1.3;
                setTimeout(() => {
                    brawler.attackDamage /= 1.3;
                }, 10000);
                break;
            case 'speed':
                brawler.maxSpeed *= 1.5;
                setTimeout(() => {
                    brawler.maxSpeed /= 1.5;
                }, 10000);
                break;
            case 'shield':
                brawler.shielded = true;
                setTimeout(() => {
                    brawler.shielded = false;
                }, 5000);
                break;
        }
    }
    
    draw(ctx, camera) {
        // Draw all objects
        for (const obj of this.objects) {
            obj.draw(ctx, camera);
        }
        
        // Draw hazards
        for (const hazard of this.hazards) {
            hazard.draw(ctx, camera);
        }
        
        // Draw power-ups
        for (const powerUp of this.powerUps) {
            if (powerUp.active) {
                powerUp.draw(ctx, camera);
            }
        }
    }
}

// Add draw method to power-up
Object.getPrototypeOf(GameMap.prototype).powerUpDraw = function(ctx, camera) {
    const screenX = camera.toScreenX(this.x);
    const screenY = camera.toScreenY(this.y);
    
    ctx.fillStyle = '#ffff00';
    ctx.beginPath();
    ctx.arc(screenX, screenY, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ff9900';
    ctx.lineWidth = 2;
    ctx.stroke();
    
    // Draw icon based on type
    const icons = { health: '❤️', damage: '⚡', speed: '💨', shield: '🛡️' };
    ctx.font = '16px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(icons[this.type], screenX, screenY);
};
