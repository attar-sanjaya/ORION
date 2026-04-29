// --- BLOK 3: ANIMASI CANVAS (ORION PATHS) ---

window.initBackgroundPaths = () => {
    const canvas = document.getElementById('bg-canvas');
    const ctx = canvas.getContext('2d');
    
    let width, height;
    let paths = [];
    let position = 0.5; // Initial position multiplier
    let targetPosition = 0.5;
    let flowOffset = 0;

    /**
     * a. Setup canvas, ctx, dan fungsi resize window.
     */
    function resize() {
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = width * window.devicePixelRatio;
        canvas.height = height * window.devicePixelRatio;
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    }

    // Capture mouse move for dynamic 'position'
    window.addEventListener('mousemove', (e) => {
        targetPosition = (e.clientX / width);
    });

    /**
     * b. Generate path objects
     */
    function createPaths() {
        paths = [];
        for (let i = 0; i < 36; i++) {
            paths.push({
                id: i,
                color: `rgba(56, 189, 248, ${0.03 + i * 0.005})`, // Themed accent color
                width: 0.5 + i * 0.05,
                dash: [100, 200], // Line dash pattern for flow
                speed: 0.5 + (i * 0.02) // Individual flow speeds
            });
        }
    }

    /**
     * c. Loop requestAnimationFrame untuk menggambar ulang canvas setiap frame.
     * Menggunakan setLineDash() dan lineDashOffset untuk meniru animasi garis mengalir.
     */
    function animate() {
        ctx.clearRect(0, 0, width, height);
        
        // Smoothly interpolate position for parallax effect
        position += (targetPosition - position) * 0.05;
        flowOffset -= 1; // Global flow accumulation

        // Center calculation
        const centerX = width / 2;
        const centerY = height / 2;

        paths.forEach((path, i) => {
            ctx.beginPath();
            
            // Translate SVG coordinates from Reference
            // M-${380 - i * 5 * position} -${189 + i * 6}
            const startX = centerX - (380 - i * 5 * position);
            const startY = centerY - (189 + i * 6);
            
            // C: First Curve
            // cp1: -(380 - i * 5 * position) -(189 + i * 6)
            // cp2: -(312 - i * 5 * position) (216 - i * 6)
            // dest: (152 - i * 5 * position) (343 - i * 6)
            const c1cp1x = centerX - (380 - i * 5 * position);
            const c1cp1y = centerY - (189 + i * 6);
            const c1cp2x = centerX - (312 - i * 5 * position);
            const c1cp2y = centerY + (216 - i * 6);
            const c1destx = centerX + (152 - i * 5 * position);
            const c1desty = centerY + (343 - i * 6);

            // C: Second Curve
            // cp1: (616 - i * 5 * position) (470 - i * 6)
            // cp2: (684 - i * 5 * position) (875 - i * 6)
            // dest: (684 - i * 5 * position) (875 - i * 6)
            const c2cp1x = centerX + (616 - i * 5 * position);
            const c2cp1y = centerY + (470 - i * 6);
            const c2cp2x = centerX + (684 - i * 5 * position);
            const c2cp2y = centerY + (875 - i * 6);
            const c2destx = centerX + (684 - i * 5 * position);
            const c2desty = centerY + (875 - i * 6);

            ctx.moveTo(startX, startY);
            ctx.bezierCurveTo(c1cp1x, c1cp1y, c1cp2x, c1cp2y, c1destx, c1desty);
            ctx.bezierCurveTo(c2cp1x, c2cp1y, c2cp2x, c2cp2y, c2destx, c2desty);

            // Flow Animation Trik
            ctx.setLineDash([200, 400]); // Length of dash, length of gap
            ctx.lineDashOffset = flowOffset * path.speed;
            
            ctx.shadowBlur = 15;
            ctx.shadowColor = path.color;
            ctx.strokeStyle = path.color;
            ctx.lineWidth = path.width;
            ctx.lineCap = 'round';
            ctx.stroke();
            
            // Reset shadow for performance
            ctx.shadowBlur = 0;
        });

        requestAnimationFrame(animate);
    }

    // Initialize
    window.addEventListener('resize', resize);
    resize();
    createPaths();
    animate();
};
