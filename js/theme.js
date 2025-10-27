// js/theme.js
function loadTheme() {
    const body = document.body;
    const savedTheme = localStorage.getItem('theme') || 'dark';
    const mobileThemeToggle = document.getElementById('mobileThemeToggle');
    const sidebarThemeToggle = document.getElementById('sidebarThemeToggle');
    
    if (savedTheme === 'light') {
        body.classList.add('light-mode');
        if (mobileThemeToggle) mobileThemeToggle.checked = true;
        if (sidebarThemeToggle) sidebarThemeToggle.checked = true;
    } else {
        body.classList.remove('light-mode');
        if (mobileThemeToggle) mobileThemeToggle.checked = false;
        if (sidebarThemeToggle) sidebarThemeToggle.checked = false;
    }
}

function toggleTheme() {
    const body = document.body;
    body.classList.toggle('light-mode');
    const currentTheme = body.classList.contains('light-mode') ? 'light' : 'dark';
    localStorage.setItem('theme', currentTheme);
    
    // Sync toggle states
    const mobileThemeToggle = document.getElementById('mobileThemeToggle');
    const sidebarThemeToggle = document.getElementById('sidebarThemeToggle');
    
    if (mobileThemeToggle) {
        mobileThemeToggle.checked = currentTheme === 'light';
    }
    if (sidebarThemeToggle) {
        sidebarThemeToggle.checked = currentTheme === 'light';
    }
}