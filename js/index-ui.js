// --- BLOK 2: INDEX UI LOGIC ---

const grid = document.getElementById('research-grid');
const domainBtns = document.querySelectorAll('.domain-btn');
const scrollContainer = document.querySelector('.domains-scroll-container');

let allData = [];

/**
 * Fetch data from index-data.json
 */
async function loadIndexData() {
    try {
        const response = await fetch('content/index-data.json');
        allData = await response.json();
        renderCards(allData);
    } catch (error) {
        console.error("Failed to load index data:", error);
        grid.innerHTML = `<div class="error-state">Error connecting to database. Please ensure you are running this on a local server.</div>`;
    }
}

/**
 * Render cards to grid
 */
function renderCards(data) {
    grid.innerHTML = '';
    
    data.forEach(item => {
        const card = document.createElement('article');
        card.className = 'research-card glass-card';
        card.innerHTML = `
            <div class="card-header">
                <span class="badge">${item.category}</span>
            </div>
            <h3>${item.title}</h3>
            <p class="card-tldr">${item.tldr}</p>
            <div class="card-footer">Deep Dive</div>
        `;
        
        card.addEventListener('click', () => {
            window.location.href = `research/detail.html?id=${item.id}`;
        });
        grid.appendChild(card);
    });
}

/**
 * Setup Filters and Drag-to-Scroll
 */
function setupUI() {
    // 1. Filter Logic
    domainBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            domainBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            const filter = btn.dataset.filter.toLowerCase();
            const filteredData = filter === 'all' 
                ? allData 
                : allData.filter(item => {
                    const cat = item.category ? item.category.toLowerCase() : '';
                    const dom = item.domain ? item.domain.toLowerCase() : '';
                    // Match if category is a substring of filter (e.g., 'quantum' in 'quantum physics')
                    // or vice versa, or if it matches the domain field
                    return (cat !== '' && (filter.includes(cat) || cat.includes(filter))) || 
                           (dom !== '' && (filter.includes(dom) || dom.includes(filter)));
                });
            
            renderCards(filteredData);
        });
    });

    // 2. Drag-to-Scroll Logic
    if (scrollContainer) {
        let isDown = false;
        let startX;
        let scrollLeft;
        
        const prevBtn = document.getElementById('prevBtn');
        const nextBtn = document.getElementById('nextBtn');

        // Arrow Click Logic
        prevBtn.addEventListener('click', () => {
            scrollContainer.scrollBy({ left: -300, behavior: 'smooth' });
        });

        nextBtn.addEventListener('click', () => {
            scrollContainer.scrollBy({ left: 300, behavior: 'smooth' });
        });

        // Auto-Hide Logic
        const updateArrows = () => {
            const sl = scrollContainer.scrollLeft;
            const sw = scrollContainer.scrollWidth;
            const cw = scrollContainer.clientWidth;

            // Left arrow
            if (sl <= 0) {
                prevBtn.style.opacity = '0';
                prevBtn.style.pointerEvents = 'none';
            } else {
                prevBtn.style.opacity = '1';
                prevBtn.style.pointerEvents = 'auto';
            }

            // Right arrow
            if (sl + cw >= sw - 10) { // small buffer
                nextBtn.style.opacity = '0';
                nextBtn.style.pointerEvents = 'none';
            } else {
                nextBtn.style.opacity = '1';
                nextBtn.style.pointerEvents = 'auto';
            }
        };

        scrollContainer.addEventListener('scroll', updateArrows);
        window.addEventListener('resize', updateArrows); // Update on resize too

        // Mouse Drag Logic
        scrollContainer.addEventListener('mousedown', (e) => {
            isDown = true;
            scrollContainer.style.cursor = 'grabbing';
            startX = e.pageX - scrollContainer.offsetLeft;
            scrollLeft = scrollContainer.scrollLeft;
        });

        scrollContainer.addEventListener('mouseleave', () => {
            isDown = false;
            scrollContainer.style.cursor = 'grab';
        });

        scrollContainer.addEventListener('mouseup', () => {
            isDown = false;
            scrollContainer.style.cursor = 'grab';
        });

        scrollContainer.addEventListener('mousemove', (e) => {
            if (!isDown) return;
            e.preventDefault();
            const x = e.pageX - scrollContainer.offsetLeft;
            const walk = (x - startX) * 2; 
            scrollContainer.scrollLeft = scrollLeft - walk;
        });

        // Init arrows
        updateArrows();
    }
}

// Init
document.addEventListener('DOMContentLoaded', () => {
    loadIndexData();
    setupUI();
});
