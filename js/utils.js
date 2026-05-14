// Vector class for 2D math
class Vector2 {
    constructor(x = 0, y = 0) {
        this.x = x;
        this.y = y;
    }
    
    add(v) {
        this.x += v.x;
        this.y += v.y;
        return this;
    }
    
    subtract(v) {
        this.x -= v.x;
        this.y -= v.y;
        return this;
    }
    
    multiply(scalar) {
        this.x *= scalar;
        this.y *= scalar;
        return this;
    }
    
    divide(scalar) {
        this.x /= scalar;
        this.y /= scalar;
        return this;
    }
    
    magnitude() {
        return Math.sqrt(this.x * this.x + this.y * this.y);
    }
    
    normalize() {
        const mag = this.magnitude();
        if (mag > 0) {
            this.divide(mag);
        }
        return this;
    }
    
    distance(v) {
        const dx = this.x - v.x;
        const dy = this.y - v.y;
        return Math.sqrt(dx * dx + dy * dy);
    }
    
    clone() {
        return new Vector2(this.x, this.y);
    }
}

// Collision detection
class Collision {
    static circleCircle(a, b) {
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        return distance < a.radius + b.radius;
    }
    
    static circleRect(circle, rect) {
        const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.width));
        const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.height));
        
        const dx = circle.x - closestX;
        const dy = circle.y - closestY;
        
        return (dx * dx + dy * dy) < (circle.radius * circle.radius);
    }
    
    static rectRect(a, b) {
        return a.x < b.x + b.width &&
               a.x + a.width > b.x &&
               a.y < b.y + b.height &&
               a.y + a.height > b.y;
    }
}

// Particle system
class Particle {
    constructor(x, y, vx, vy, life, color) {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.life = life;
        this.maxLife = life;
        this.color = color;
        this.size = 3;
    }
    
    update(dt) {
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.vy += 100 * dt; // gravity
        this.life -= dt;
    }
    
    draw(ctx) {
        const alpha = Math.max(0, this.life / this.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
    }
    
    isDead() {
        return this.life <= 0;
    }
}

class ParticleSystem {
    constructor() {
        this.particles = [];
    }
    
    emit(x, y, count, vx, vy, spread, life, color) {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = (Math.random() + 0.5) * spread;
            const pvx = Math.cos(angle) * speed + vx;
            const pvy = Math.sin(angle) * speed + vy;
            
            this.particles.push(new Particle(x, y, pvx, pvy, life, color));
        }
    }
    
    update(dt) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            this.particles[i].update(dt);
            if (this.particles[i].isDead()) {
                this.particles.splice(i, 1);
            }
        }
    }
    
    draw(ctx) {
        for (const particle of this.particles) {
            particle.draw(ctx);
        }
    }
}

// Animation helper
class Animation {
    constructor(duration) {
        this.duration = duration;
        this.elapsed = 0;
        this.isPlaying = false;
    }
    
    play() {
        this.isPlaying = true;
        this.elapsed = 0;
    }
    
    update(dt) {
        if (this.isPlaying) {
            this.elapsed += dt;
            if (this.elapsed >= this.duration) {
                this.isPlaying = false;
                this.elapsed = this.duration;
            }
        }
    }
    
    getProgress() {
        return Math.min(1, this.elapsed / this.duration);
    }
    
    isFinished() {
        return !this.isPlaying && this.elapsed >= this.duration;
    }
}

// Random utilities
const Random = {
    range(min, max) {
        return Math.random() * (max - min) + min;
    },
    
    integer(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    },
    
    choice(arr) {
        return arr[Math.floor(Math.random() * arr.length)];
    },
    
    chance(probability) {
        return Math.random() < probability;
    }
};

// Camera
class Camera {
    constructor(width, height) {
        this.x = 0;
        this.y = 0;
        this.width = width;
        this.height = height;
        this.targetX = 0;
        this.targetY = 0;
        this.smoothness = 0.1;
    }
    
    follow(target, mapWidth, mapHeight) {
        this.targetX = target.x - this.width / 2;
        this.targetY = target.y - this.height / 2;
        
        // Clamp to map bounds
        this.targetX = Math.max(0, Math.min(this.targetX, mapWidth - this.width));
        this.targetY = Math.max(0, Math.min(this.targetY, mapHeight - this.height));
        
        // Smooth camera movement
        this.x += (this.targetX - this.x) * this.smoothness;
        this.y += (this.targetY - this.y) * this.smoothness;
    }
    
    toScreenX(worldX) {
        return worldX - this.x;
    }
    
    toScreenY(worldY) {
        return worldY - this.y;
    }
    
    toWorldX(screenX) {
        return screenX + this.x;
    }
    
    toWorldY(screenY) {
        return screenY + this.y;
    }
}
