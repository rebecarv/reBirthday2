// Birthday Page Script

document.addEventListener('DOMContentLoaded', () => {
    // Wait for everything to be ready before creating confetti
    const container = document.getElementById('birthday-container');
    const image = document.getElementById('chipmunk-celebrate');
    
    // Wait for image to load to avoid rendering issues
    if (image.complete) {
        createConfetti();
    } else {
        image.addEventListener('load', createConfetti);
        // Fallback timeout in case load event doesn't fire
        setTimeout(createConfetti, 500);
    }
});

function createConfetti() {
    const colors = ['#ff6b9d', '#ff8fb3', '#ffb3d9', '#ffcce6', '#fff0f8', '#ffd9e6'];
    const container = document.getElementById('birthday-container');
    
    if (!container) return;
    
    // Clear any existing confetti (in case function is called multiple times)
    const existingConfetti = container.querySelectorAll('.confetti');
    existingConfetti.forEach(c => c.remove());
    
    for (let i = 0; i < 50; i++) {
        const confetti = document.createElement('div');
        confetti.className = 'confetti';
        // Start from random horizontal position, always above viewport
        confetti.style.left = Math.random() * 100 + '%';
        confetti.style.top = '-10px'; // Start above viewport
        confetti.style.background = colors[Math.floor(Math.random() * colors.length)];
        confetti.style.animationDuration = (Math.random() * 3 + 2) + 's';
        confetti.style.animationDelay = Math.random() * 2 + 's';
        confetti.style.width = (Math.random() * 10 + 5) + 'px';
        confetti.style.height = (Math.random() * 10 + 5) + 'px';
        container.appendChild(confetti);
    }
}
