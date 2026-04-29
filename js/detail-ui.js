// --- BLOK 3: DETAIL UI LOGIC & EXPERIMENTAL LAB ARCHITECTURE ---

/**
 * ORION EXPERIMENTAL RESEARCH ENGINE
 * Architecture: Pure Vanilla JS, HTML5 Canvas, CSS3 Glassmorphism
 * No external libraries used.
 */

async function loadJournalDetails() {
    const urlParams = new URLSearchParams(window.location.search);
    const journalId = urlParams.get('id');

    if (!journalId) {
        window.location.href = '../index.html';
        return;
    }

    try {
        const response = await fetch(`../content/journals/${journalId}.json`);
        if (!response.ok) throw new Error("Journal not found");
        
        const data = await response.json();
        renderDetails(data, journalId);
    } catch (error) {
        console.error("Error loading journal:", error);
        document.getElementById('detail-loader').innerHTML = `
            <p style="color: #ef4444;">Error: Content not found.</p>
            <a href="../index.html" class="primary-btn" style="margin-top: 1rem;">Return Home</a>
        `;
    }
}

function renderDetails(data, journalId) {
    // Fill text elements
    document.getElementById('res-title').textContent = data.title;
    document.getElementById('res-category').textContent = data.domain || 'Uncategorized';
    document.getElementById('res-author').textContent = data.authors || 'Unknown Author';
    
    // Fill content paragraphs
    if (data.content && Array.isArray(data.content)) {
        document.getElementById('res-insight').textContent = data.content[0];
        document.getElementById('res-fulltext').innerHTML = data.content.slice(1).map(p => `<p>${p}</p><br>`).join('');
    }
    
    document.getElementById('res-doi').href = data.doi_url || data.doi_link || '#';
    document.getElementById('res-doi').textContent = data.doi_url || data.doi_link || 'Link not available';

    // Show content, hide loader
    document.getElementById('detail-loader').style.display = 'none';
    const content = document.getElementById('detail-content');
    content.classList.remove('hidden');
    content.style.opacity = '1';
    document.title = `ORION | ${data.title}`;

    // --- INITIALIZE SIMULATOR ---
    const vizContainer = document.getElementById('viz-container');
    vizContainer.className = ''; // Remove placeholder classes
    
    initSimulator(journalId, vizContainer, data.playground_config);
}

// --- SCIENCE LAB PARENT CLASS ---
class ScienceLab {
    constructor(container, config) {
        this.container = container;
        this.config = config || { initial_variables: {}, hud_messages: [] };
        
        // Setup UI Structure
        this.container.innerHTML = `
            <style>
                .sim-wrapper { position: relative; width: 100%; height: 450px; border-radius: 12px; overflow: hidden; border: 1px solid rgba(56, 189, 248, 0.3); background: #050b14; }
                .sim-canvas { width: 100%; height: 100%; display: block; }
                .sim-ui { position: absolute; top: 1rem; left: 1rem; right: 1rem; display: flex; flex-direction: column; gap: 0.5rem; pointer-events: none; }
                .sim-glass { background: rgba(15, 23, 42, 0.6); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); border: 1px solid rgba(56, 189, 248, 0.2); border-radius: 8px; padding: 1rem; pointer-events: auto; box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.37); }
                .hud-panel { position: absolute; bottom: 1rem; left: 1rem; right: 1rem; font-family: 'JetBrains Mono', monospace; font-size: 0.85rem; color: #fff; text-shadow: 0 0 8px rgba(0,242,254,0.8); pointer-events: none; }
                .hud-text { margin: 0 0 0.3rem 0; }
                .sim-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem; }
                .sim-slider { width: 60%; accent-color: var(--accent-color); cursor: pointer; }
                .sim-btn { background: rgba(56, 189, 248, 0.1); border: 1px solid var(--accent-color); color: var(--accent-color); padding: 0.5rem 1rem; border-radius: 4px; cursor: pointer; text-transform: uppercase; font-size: 0.8rem; transition: 0.3s; font-weight: bold; }
                .sim-btn:hover { background: var(--accent-color); color: #000; box-shadow: 0 0 15px var(--accent-color); }
            </style>
            <div class="sim-wrapper">
                <canvas class="sim-canvas"></canvas>
                <div class="sim-ui">
                    <div class="sim-glass" id="control-panel">
                        <h4 style="color: var(--accent-color); margin-bottom: 0.8rem; text-transform: uppercase; font-size: 0.85rem; letter-spacing: 1px;">Experimental Control</h4>
                    </div>
                </div>
                <div class="hud-panel sim-glass" id="hud-panel"></div>
            </div>
        `;
        
        this.canvas = this.container.querySelector('.sim-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.controlPanel = this.container.querySelector('#control-panel');
        this.hudPanel = this.container.querySelector('#hud-panel');
        
        // Handle Resize
        this.resize();
        window.addEventListener('resize', () => this.resize());
        
        // Animation loop binding
        this.animate = this.animate.bind(this);
        this.isRunning = true;
    }
    
    resize() {
        this.w = this.canvas.width = this.canvas.offsetWidth;
        this.h = this.canvas.height = this.canvas.offsetHeight;
    }
    
    addSlider(id, label, min, max, step, val) {
        const div = document.createElement('div');
        div.className = 'sim-row';
        div.innerHTML = `
            <span style="font-size: 0.8rem; color: #cbd5e1;">${label}</span>
            <input type="range" id="${id}" class="sim-slider" min="${min}" max="${max}" step="${step}" value="${val}">
        `;
        this.controlPanel.appendChild(div);
        return document.getElementById(id);
    }
    
    addButton(id, label) {
        const div = document.createElement('div');
        div.className = 'sim-row';
        div.style.justifyContent = 'flex-end';
        div.innerHTML = `<button id="${id}" class="sim-btn">${label}</button>`;
        this.controlPanel.appendChild(div);
        return document.getElementById(id);
    }
    
    updateHUD(messages) {
        this.hudPanel.innerHTML = messages.map(m => `<p class="hud-text">> ${m}</p>`).join('');
    }
    
    start() {
        this.init();
        this.controls();
        this.animate();
    }
    
    animate() {
        if (!this.isRunning) return;
        this.update();
        this.draw();
        requestAnimationFrame(this.animate);
    }
    
    // Abstract methods to be overridden
    init() {}
    update() {}
    draw() {}
    controls() {}
}

// --- SPECIFIC LAB IMPLEMENTATIONS ---

// 1. Pandemic Lockdown Simulator
class PandemicLockdownSimulator extends ScienceLab {
    init() {
        this.particles = Array.from({length: 150}, () => ({
            x: Math.random() * this.w, y: Math.random() * this.h,
            vx: (Math.random() - 0.5) * 3, vy: (Math.random() - 0.5) * 3,
            infected: Math.random() > 0.95,
            homeX: Math.random() * this.w, homeY: Math.random() * this.h
        }));
        this.temp = 1.0;
        this.lockdown = false;
        
        this.tempSlider = this.addSlider('temp', 'Global Temp Anomaly (°C)', 0, 3, 0.1, 1.0);
        this.lockBtn = this.addButton('lock', 'TOGGLE LOCKDOWN');
    }
    
    controls() {
        this.tempSlider.addEventListener('input', (e) => this.temp = parseFloat(e.target.value));
        this.lockBtn.addEventListener('click', () => {
            this.lockdown = !this.lockdown;
            this.lockBtn.textContent = this.lockdown ? 'LIFT LOCKDOWN' : 'TOGGLE LOCKDOWN';
            this.lockBtn.style.background = this.lockdown ? 'rgba(239, 68, 68, 0.3)' : '';
            this.lockBtn.style.color = this.lockdown ? '#ef4444' : '';
            this.lockBtn.style.borderColor = this.lockdown ? '#ef4444' : '';
        });
    }
    
    update() {
        let infectedCount = 0;
        const speedBase = 1 + (this.temp * 0.5);
        
        this.particles.forEach(p => {
            if (this.lockdown) {
                p.x += (p.homeX - p.x) * 0.05;
                p.y += (p.homeY - p.y) * 0.05;
            } else {
                p.x += p.vx * speedBase;
                p.y += p.vy * speedBase;
                if(p.x < 0 || p.x > this.w) p.vx *= -1;
                if(p.y < 0 || p.y > this.h) p.vy *= -1;
            }
            if (p.infected) infectedCount++;
            
            // Infection logic
            if (!this.lockdown) {
                this.particles.forEach(other => {
                    if (p !== other && p.infected && !other.infected) {
                        const dist = Math.hypot(p.x - other.x, p.y - other.y);
                        if (dist < 10 + (this.temp * 5)) other.infected = true;
                    }
                });
            }
        });
        
        this.updateHUD([
            `Temperature Anomaly: +${this.temp.toFixed(2)}°C`,
            `Status: ${this.lockdown ? 'LOCKDOWN NADIR (Mobility Restricted)' : 'NORMAL SPREAD'}`,
            `Infected Population: ${infectedCount}/${this.particles.length}`
        ]);
    }
    
    draw() {
        this.ctx.fillStyle = 'rgba(5, 11, 20, 0.3)';
        this.ctx.fillRect(0, 0, this.w, this.h);
        
        this.ctx.globalCompositeOperation = 'lighter';
        this.particles.forEach(p => {
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, 2.5, 0, Math.PI*2);
            this.ctx.fillStyle = p.infected ? '#ef4444' : '#00f2fe';
            this.ctx.shadowBlur = 10;
            this.ctx.shadowColor = this.ctx.fillStyle;
            this.ctx.fill();
        });
        this.ctx.globalCompositeOperation = 'source-over';
    }
}

// 2. Cell Burst Experiment (ADE)
class CellBurstExperiment extends ScienceLab {
    init() {
        this.viruses = [];
        this.macrophage = { radius: 60, scale: 1, state: 'healthy' }; // healthy, infected, bursting
        this.adeMultiplier = 1;
        
        this.adeSlider = this.addSlider('ade', 'ADE (Cross-Reactive Antibodies)', 0, 100, 1, 0);
        this.injectBtn = this.addButton('inject', 'INJECT DENV-2');
    }
    
    controls() {
        this.adeSlider.addEventListener('input', (e) => {
            this.adeMultiplier = 1 + (parseInt(e.target.value) / 100) * 3000;
        });
        this.injectBtn.addEventListener('click', () => {
            if(this.macrophage.state !== 'healthy') return;
            this.viruses.push({x: -20, y: this.h/2, vx: 3, vy: 0});
        });
    }
    
    update() {
        const cx = this.w/2;
        const cy = this.h/2;
        
        if (this.macrophage.state === 'healthy') {
            this.viruses.forEach((v, i) => {
                v.x += (cx - v.x) * 0.05;
                v.y += (cy - v.y) * 0.05;
                if (Math.hypot(v.x - cx, v.y - cy) < this.macrophage.radius) {
                    this.viruses.splice(i, 1);
                    this.macrophage.state = 'infected';
                    this.infectionTimer = 0;
                }
            });
        } else if (this.macrophage.state === 'infected') {
            this.infectionTimer++;
            this.macrophage.scale = 1 + Math.sin(this.infectionTimer * 0.2) * 0.1;
            
            if (this.infectionTimer > 100) {
                this.macrophage.state = 'bursting';
                const burstCount = Math.min(300, 10 * this.adeMultiplier); // Cap visual particles
                for(let i=0; i<burstCount; i++) {
                    this.viruses.push({
                        x: cx, y: cy,
                        vx: (Math.random()-0.5)*15, vy: (Math.random()-0.5)*15
                    });
                }
            }
        } else if (this.macrophage.state === 'bursting') {
            this.viruses.forEach(v => { v.x += v.vx; v.y += v.vy; });
        }
        
        let repRate = this.macrophage.state === 'infected' ? Math.floor(10 * this.adeMultiplier) : 0;
        if(this.macrophage.state === 'bursting') repRate = 'CELL DESTROYED';
        
        this.updateHUD([
            `Antibody Presence: ${this.adeSlider.value}%`,
            `Fc-gamma Receptor Hijack: ${this.adeSlider.value > 10 ? 'ACTIVE (ADE)' : 'INACTIVE'}`,
            `Viral Replication Rate: ${repRate}x`
        ]);
    }
    
    draw() {
        this.ctx.fillStyle = '#050b14';
        this.ctx.fillRect(0, 0, this.w, this.h);
        
        const cx = this.w/2;
        const cy = this.h/2;
        
        // Draw Macrophage
        if (this.macrophage.state !== 'bursting') {
            this.ctx.beginPath();
            this.ctx.arc(cx, cy, this.macrophage.radius * this.macrophage.scale, 0, Math.PI*2);
            this.ctx.fillStyle = this.macrophage.state === 'infected' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(0, 242, 254, 0.1)';
            this.ctx.strokeStyle = this.macrophage.state === 'infected' ? '#ef4444' : '#00f2fe';
            this.ctx.lineWidth = 3;
            this.ctx.shadowBlur = 20;
            this.ctx.shadowColor = this.ctx.strokeStyle;
            this.ctx.fill();
            this.ctx.stroke();
        }
        
        // Draw Viruses
        this.ctx.globalCompositeOperation = 'lighter';
        this.ctx.fillStyle = '#f59e0b';
        this.ctx.shadowBlur = 10;
        this.ctx.shadowColor = '#f59e0b';
        this.viruses.forEach(v => {
            this.ctx.beginPath();
            this.ctx.arc(v.x, v.y, 3, 0, Math.PI*2);
            this.ctx.fill();
        });
        this.ctx.globalCompositeOperation = 'source-over';
    }
}

// 3. Entanglement Linker
class EntanglementLinker extends ScienceLab {
    init() {
        this.spin = 0;
        this.entangled = false;
        this.spinSlider = this.addSlider('spin', 'Particle A Spin Angle', 0, 360, 1, 0);
        this.entangleBtn = this.addButton('entangle', 'INITIATE ENTANGLEMENT');
    }
    
    controls() {
        this.spinSlider.addEventListener('input', (e) => this.spin = parseInt(e.target.value));
        this.entangleBtn.addEventListener('click', () => {
            this.entangled = true;
            this.entangleBtn.textContent = 'QUANTUM LINK ESTABLISHED';
            this.entangleBtn.style.borderColor = '#10b981';
            this.entangleBtn.style.color = '#10b981';
        });
    }
    
    update() {
        this.updateHUD([
            `Particle A State: ${this.spin}°`,
            `Particle B State: ${this.entangled ? (360 - this.spin) % 360 + '° (Instantly Correlated)' : 'Independent'}`,
            `Bell-State Measurement: ${this.entangled ? 'VERIFIED' : 'PENDING'}`
        ]);
    }
    
    drawParticle(x, y, color, rotation) {
        this.ctx.save();
        this.ctx.translate(x, y);
        this.ctx.rotate(rotation * Math.PI / 180);
        
        this.ctx.beginPath();
        this.ctx.arc(0, 0, 30, 0, Math.PI*2);
        this.ctx.fillStyle = `rgba(${color}, 0.2)`;
        this.ctx.strokeStyle = `rgb(${color})`;
        this.ctx.lineWidth = 3;
        this.ctx.shadowBlur = 20;
        this.ctx.shadowColor = `rgb(${color})`;
        this.ctx.fill();
        this.ctx.stroke();
        
        // Spin indicator
        this.ctx.beginPath();
        this.ctx.moveTo(0, 0);
        this.ctx.lineTo(0, -40);
        this.ctx.lineTo(10, -30);
        this.ctx.lineTo(-10, -30);
        this.ctx.lineTo(0, -40);
        this.ctx.fillStyle = `rgb(${color})`;
        this.ctx.fill();
        
        this.ctx.restore();
    }
    
    draw() {
        this.ctx.fillStyle = '#050b14';
        this.ctx.fillRect(0, 0, this.w, this.h);
        
        const pxA = this.w * 0.3;
        const pxB = this.w * 0.7;
        const py = this.h / 2;
        
        // Draw entanglement beam
        if (this.entangled) {
            this.ctx.beginPath();
            this.ctx.moveTo(pxA, py);
            this.ctx.lineTo(pxB, py);
            this.ctx.strokeStyle = 'rgba(0, 242, 254, 0.5)';
            this.ctx.lineWidth = 2 + Math.random() * 2;
            this.ctx.shadowBlur = 10;
            this.ctx.shadowColor = '#00f2fe';
            this.ctx.stroke();
        }
        
        // Draw particles
        this.drawParticle(pxA, py, '0, 242, 254', this.spin);
        this.drawParticle(pxB, py, '239, 68, 68', this.entangled ? (360 - this.spin) : 0);
    }
}

// 4. The Justification Meter
class JustificationMeter extends ScienceLab {
    init() {
        this.reward = 1;
        this.dissonance = 100;
        this.rewardSlider = this.addSlider('reward', 'Reward Given ($)', 1, 20, 1, 1);
        this.time = 0;
    }
    
    controls() {
        this.rewardSlider.addEventListener('input', (e) => {
            this.reward = parseInt(e.target.value);
            // High reward = low dissonance (external justification)
            // Low reward = high dissonance (needs internal justification)
            this.dissonance = 100 - ((this.reward - 1) / 19) * 90; 
        });
    }
    
    update() {
        this.time += 0.1;
        this.updateHUD([
            `Task Boredom Level: EXTREME`,
            `External Reward: $${this.reward}`,
            `Cognitive Dissonance Tension: ${this.dissonance.toFixed(1)}%`
        ]);
    }
    
    draw() {
        this.ctx.fillStyle = '#050b14';
        this.ctx.fillRect(0, 0, this.w, this.h);
        
        const cx = this.w/2;
        const cy = this.h/2;
        
        // Draw brain/mind representation
        this.ctx.save();
        this.ctx.translate(cx, cy);
        
        // Shake intensity based on dissonance
        if (this.dissonance > 50) {
            this.ctx.translate((Math.random()-0.5)*5, (Math.random()-0.5)*5);
        }
        
        const radius = 80;
        this.ctx.beginPath();
        this.ctx.arc(0, 0, radius, 0, Math.PI*2);
        
        // Color transition: Red (High Dissonance) to Green (Low Dissonance/Justified)
        const green = (100 - this.dissonance) * 2.55;
        const red = this.dissonance * 2.55;
        
        this.ctx.fillStyle = `rgba(${red}, ${green}, 50, 0.2)`;
        this.ctx.strokeStyle = `rgb(${red}, ${green}, 50)`;
        this.ctx.lineWidth = 4;
        this.ctx.shadowBlur = 30;
        this.ctx.shadowColor = this.ctx.strokeStyle;
        this.ctx.fill();
        this.ctx.stroke();
        
        // Inner conflicting waves
        this.ctx.beginPath();
        for(let i=0; i<Math.PI*2; i+=0.1) {
            const r = radius * 0.8 + Math.sin(i * 5 + this.time) * (this.dissonance/10);
            const x = Math.cos(i) * r;
            const y = Math.sin(i) * r;
            if(i===0) this.ctx.moveTo(x,y); else this.ctx.lineTo(x,y);
        }
        this.ctx.closePath();
        this.ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        this.ctx.lineWidth = 2;
        this.ctx.stroke();
        
        this.ctx.restore();
    }
}

// 5. Gravitational Lensing Lab
class GravitationalLensingLab extends ScienceLab {
    init() {
        this.mass = 0; // x 10^9 Solar masses
        this.massSlider = this.addSlider('mass', 'Black Hole Mass (Billion Solar Masses)', 0, 10, 0.1, 0);
        this.photons = [];
        for(let i=0; i<100; i++) {
            this.photons.push({
                y: (i/100) * this.h, x: 0, 
                baseY: (i/100) * this.h, speed: 5 + Math.random()*2
            });
        }
    }
    
    controls() {
        this.massSlider.addEventListener('input', (e) => this.mass = parseFloat(e.target.value));
    }
    
    update() {
        const cx = this.w/2;
        const cy = this.h/2;
        const eventHorizon = this.mass * 8; 
        
        this.photons.forEach(p => {
            p.x += p.speed;
            
            // Lensing effect
            if (this.mass > 0) {
                const dx = cx - p.x;
                const dy = cy - p.y;
                const dist = Math.hypot(dx, dy);
                
                if (dist < eventHorizon) {
                    p.x = 0; p.y = p.baseY; // Swallowed
                } else {
                    const force = (this.mass * 500) / (dist * dist);
                    p.y += (dy / dist) * force;
                }
            } else {
                p.y += (p.baseY - p.y) * 0.1; // Return to linear
            }
            
            if (p.x > this.w) { p.x = 0; p.y = p.baseY; }
        });
        
        this.updateHUD([
            `Target: M87* Galactic Core`,
            `Mass: ${this.mass.toFixed(1)} x 10^9 Solar Masses`,
            `Event Horizon Radius: ${eventHorizon.toFixed(1)} Schwarzschild radii`,
            `Lensing Distortion: ${this.mass > 0 ? 'ACTIVE' : 'NONE'}`
        ]);
    }
    
    draw() {
        this.ctx.fillStyle = 'rgba(5, 11, 20, 0.2)'; // Long trails
        this.ctx.fillRect(0, 0, this.w, this.h);
        
        const cx = this.w/2;
        const cy = this.h/2;
        const eventHorizon = this.mass * 8;
        
        this.ctx.globalCompositeOperation = 'lighter';
        
        // Draw Photons
        this.ctx.fillStyle = '#f59e0b';
        this.ctx.shadowBlur = 5;
        this.ctx.shadowColor = '#f59e0b';
        this.photons.forEach(p => {
            this.ctx.fillRect(p.x, p.y, 2, 2);
        });
        
        // Draw Black Hole Shadow
        if (this.mass > 0) {
            this.ctx.globalCompositeOperation = 'source-over';
            this.ctx.beginPath();
            this.ctx.arc(cx, cy, eventHorizon, 0, Math.PI*2);
            this.ctx.fillStyle = '#000';
            this.ctx.shadowBlur = 20;
            this.ctx.shadowColor = '#ef4444';
            this.ctx.fill();
            
            // Photon ring
            this.ctx.beginPath();
            this.ctx.arc(cx, cy, eventHorizon * 1.5, 0, Math.PI*2);
            this.ctx.strokeStyle = 'rgba(245, 158, 11, 0.5)';
            this.ctx.lineWidth = 5;
            this.ctx.stroke();
        }
    }
}

// 6. Wind & Rain Deposition
class WindRainDeposition extends ScienceLab {
    init() {
        this.wind = 5;
        this.rain = 0;
        this.windSlider = this.addSlider('wind', 'Global Wind Velocity', 0, 20, 1, 5);
        this.rainSlider = this.addSlider('rain', 'Precipitation Rate', 0, 100, 1, 0);
        
        this.plastics = Array.from({length: 200}, () => ({
            x: Math.random() * this.w, y: Math.random() * (this.h/2), // Start in air
            size: 1 + Math.random() * 2
        }));
    }
    
    controls() {
        this.windSlider.addEventListener('input', (e) => this.wind = parseInt(e.target.value));
        this.rainSlider.addEventListener('input', (e) => this.rain = parseInt(e.target.value));
    }
    
    update() {
        let deposited = 0;
        const oceanLevel = this.h * 0.7;
        
        this.plastics.forEach(p => {
            if (p.y < oceanLevel) {
                // In air
                p.x += this.wind + (Math.random()-0.5);
                p.y += (Math.random()-0.5) + (this.rain * 0.1); // Rain forces down
            } else {
                // In ocean
                p.y += 0.5; // Sinking slowly
                deposited++;
            }
            
            // Loop screen
            if (p.x > this.w) p.x = 0;
            if (p.y > this.h) { p.y = 0; p.x = Math.random() * this.w; }
        });
        
        this.updateHUD([
            `Atmospheric Plastic Cycle`,
            `Wind Velocity: ${this.wind} m/s`,
            `Precipitation (Rain): ${this.rain}%`,
            `Oceanic Deposition: ${deposited} particles`
        ]);
    }
    
    draw() {
        this.ctx.fillStyle = '#050b14';
        this.ctx.fillRect(0, 0, this.w, this.h);
        
        // Draw Ocean
        const oceanLevel = this.h * 0.7;
        this.ctx.fillStyle = 'rgba(0, 242, 254, 0.1)';
        this.ctx.fillRect(0, oceanLevel, this.w, this.h - oceanLevel);
        this.ctx.strokeStyle = '#00f2fe';
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.moveTo(0, oceanLevel);
        this.ctx.lineTo(this.w, oceanLevel);
        this.ctx.stroke();
        
        // Draw Rain
        if (this.rain > 0) {
            this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
            this.ctx.beginPath();
            for(let i=0; i<this.rain; i++) {
                const rx = Math.random() * this.w;
                const ry = Math.random() * this.h;
                this.ctx.moveTo(rx, ry);
                this.ctx.lineTo(rx - this.wind*0.5, ry + 10);
            }
            this.ctx.stroke();
        }
        
        // Draw Microplastics
        this.ctx.fillStyle = '#f59e0b';
        this.ctx.shadowBlur = 5;
        this.ctx.shadowColor = '#f59e0b';
        this.plastics.forEach(p => {
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size, 0, Math.PI*2);
            this.ctx.fill();
        });
    }
}

// 7. Neural Circuit Firer
class NeuralCircuitFirer extends ScienceLab {
    init() {
        this.nodes = [
            {x: this.w*0.2, y: this.h*0.5, type: 'input'},
            {x: this.w*0.5, y: this.h*0.5, type: 'CA1', weight: 1, glow: 0},
            {x: this.w*0.8, y: this.h*0.5, type: 'output'}
        ];
        this.impulses = [];
        this.fireBtn = this.addButton('fire', 'TRIGGER ELECTRICAL IMPULSE');
        this.memStabilized = false;
    }
    
    controls() {
        this.fireBtn.addEventListener('click', () => {
            this.impulses.push({x: this.nodes[0].x, y: this.nodes[0].y, target: 1});
        });
    }
    
    update() {
        const ca1 = this.nodes[1];
        if (ca1.glow > 0) ca1.glow -= 0.05;
        
        this.impulses.forEach((imp, i) => {
            const target = this.nodes[imp.target];
            const dx = target.x - imp.x;
            const dy = target.y - imp.y;
            const dist = Math.hypot(dx, dy);
            
            if (dist < 10) {
                if (imp.target === 1) {
                    // Hit CA1 Dendrite
                    ca1.glow = 20;
                    ca1.weight += 0.5; // One-shot plasticity jump
                    if(ca1.weight > 5) this.memStabilized = true;
                    // Move to next node
                    imp.target = 2; 
                } else {
                    // Hit output
                    this.impulses.splice(i, 1);
                }
            } else {
                imp.x += (dx / dist) * 10;
                imp.y += (dy / dist) * 10;
            }
        });
        
        this.updateHUD([
            `Target: Hippocampal CA1 Neuron`,
            `Synaptic Weight: ${ca1.weight.toFixed(1)}x`,
            `Plateau Potential: ${ca1.glow > 0 ? 'ACTIVE (Calcium Influx)' : 'RESTING'}`,
            `Memory Trace: ${this.memStabilized ? 'STABILIZED (One-Shot Learning)' : 'FORMING'}`
        ]);
    }
    
    draw() {
        this.ctx.fillStyle = 'rgba(5, 11, 20, 0.4)';
        this.ctx.fillRect(0, 0, this.w, this.h);
        
        this.ctx.globalCompositeOperation = 'lighter';
        
        // Draw Synapse Connection
        this.ctx.beginPath();
        this.ctx.moveTo(this.nodes[0].x, this.nodes[0].y);
        this.ctx.lineTo(this.nodes[1].x, this.nodes[1].y);
        this.ctx.lineTo(this.nodes[2].x, this.nodes[2].y);
        
        // Line thickness based on CA1 weight (Plasticity)
        this.ctx.lineWidth = Math.min(this.nodes[1].weight, 10);
        this.ctx.strokeStyle = this.memStabilized ? '#10b981' : 'rgba(0, 242, 254, 0.3)';
        this.ctx.shadowBlur = 10;
        this.ctx.shadowColor = this.ctx.strokeStyle;
        this.ctx.stroke();
        
        // Draw Nodes
        this.nodes.forEach(n => {
            this.ctx.beginPath();
            this.ctx.arc(n.x, n.y, n.type === 'CA1' ? 15 + n.glow : 10, 0, Math.PI*2);
            this.ctx.fillStyle = n.type === 'CA1' && n.glow > 0 ? '#f59e0b' : '#00f2fe';
            this.ctx.fill();
        });
        
        // Draw Impulses
        this.ctx.fillStyle = '#fff';
        this.ctx.shadowBlur = 15;
        this.ctx.shadowColor = '#fff';
        this.impulses.forEach(imp => {
            this.ctx.beginPath();
            this.ctx.arc(imp.x, imp.y, 5, 0, Math.PI*2);
            this.ctx.fill();
        });
        
        this.ctx.globalCompositeOperation = 'source-over';
    }
}

// --- SIMULATOR INJECTOR ROUTER ---
function initSimulator(id, container, config) {
    let lab;
    switch(id) {
        case 'weng-macro': lab = new PandemicLockdownSimulator(container, config); break;
        case 'harapan-micro': lab = new CellBurstExperiment(container, config); break;
        case 'quantum-teleportation': lab = new EntanglementLinker(container, config); break;
        case 'cognitive-dissonance': lab = new JustificationMeter(container, config); break;
        case 'event-horizon': lab = new GravitationalLensingLab(container, config); break;
        case 'microplastic-emissions': lab = new WindRainDeposition(container, config); break;
        case 'synaptic-plasticity': lab = new NeuralCircuitFirer(container, config); break;
        default:
            container.innerHTML = `<div class="placeholder-content"><p>Interactive Lab [MOCKUP]</p></div>`;
            return;
    }
    lab.start();
}

document.addEventListener('DOMContentLoaded', loadJournalDetails);
