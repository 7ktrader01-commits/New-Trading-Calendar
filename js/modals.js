// js/modals.js
function toggleMobileMenu() {
    const mobileMenu = document.getElementById('mobileMenu');
    const hamburgerMenu = document.getElementById('hamburgerMenu');
    
    if (mobileMenu && hamburgerMenu) {
        mobileMenu.classList.toggle('active');
        hamburgerMenu.classList.toggle('active');
    }
}

function closeMobileMenu() {
    const mobileMenu = document.getElementById('mobileMenu');
    const hamburgerMenu = document.getElementById('hamburgerMenu');
    
    if (mobileMenu) mobileMenu.classList.remove('active');
    if (hamburgerMenu) hamburgerMenu.classList.remove('active');
}

function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.style.display = 'none';
    
    if (id === 'tradeModal') {
        const form = document.getElementById('tradeForm');
        const simplePnLForm = document.getElementById('simplePnLForm');
        const modalTradeIdInput = document.getElementById('modalTradeId');
        
        if (form) form.reset();
        if (simplePnLForm) simplePnLForm.reset();
        if (modalTradeIdInput) modalTradeIdInput.value = '';
        const tradeImagePreview = document.getElementById('tradeImagePreview');
        const tradeImage = document.getElementById('tradeImage');
        if (tradeImagePreview) tradeImagePreview.style.display = 'none';
        if (tradeImage) tradeImage.value = '';
    }
    if (id === 'userInfoModal') {
        const userInfoForm = document.getElementById('userInfoForm');
        const profileImageUpload = document.getElementById('profileImageUpload');
        if (userInfoForm) userInfoForm.reset();
        if (profileImageUpload) profileImageUpload.value = '';
    }
    if (id === 'walletModal') {
        const planForm = document.getElementById('planForm');
        const expenseForm = document.getElementById('expenseForm');
        const riskManagementForm = document.getElementById('riskManagementForm');
        if (planForm) planForm.reset();
        if (expenseForm) expenseForm.reset();
        if (riskManagementForm) riskManagementForm.reset();
    }
    if (id === 'exportModal') {
        const exportPeriod = document.getElementById('exportPeriod');
        const dateRangeSection = document.getElementById('dateRangeSection');
        const includeTrades = document.getElementById('includeTrades');
        const includeAnalytics = document.getElementById('includeAnalytics');
        const includePlan = document.getElementById('includePlan');
        const includeExpenses = document.getElementById('includeExpenses');
        
        if (exportPeriod) exportPeriod.value = 'all';
        if (dateRangeSection) dateRangeSection.style.display = 'none';
        if (includeTrades) includeTrades.checked = true;
        if (includeAnalytics) includeAnalytics.checked = true;
        if (includePlan) includePlan.checked = true;
        if (includeExpenses) includeExpenses.checked = true;
    }
    if (id === 'importModal') {
        const importFile = document.getElementById('importFile');
        const importPreview = document.getElementById('importPreview');
        if (importFile) importFile.value = '';
        if (importPreview) importPreview.style.display = 'none';
    }
}

window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        closeModal(event.target.id);
    }
}

// Mobile menu close when clicking outside
document.addEventListener('click', function(event) {
    const mobileMenu = document.getElementById('mobileMenu');
    const hamburgerMenu = document.getElementById('hamburgerMenu');
    
    if (mobileMenu && hamburgerMenu && 
        !mobileMenu.contains(event.target) && 
        !hamburgerMenu.contains(event.target) &&
        mobileMenu.classList.contains('active')) {
        closeMobileMenu();
    }
});

// Modal open functions
window.openUserInfoModal = () => {
    try {
        const newUserNameInput = document.getElementById('newUserName');
        if (newUserNameInput) newUserNameInput.value = userInfo.name;
        const userInfoModal = document.getElementById('userInfoModal');
        if (userInfoModal) userInfoModal.style.display = 'flex';
    } catch (error) {
        console.error('Error in openUserInfoModal:', error);
    }
};

window.openTimeAnalysisModal = function() {
    updateTimeAnalysis();
    document.getElementById('timeAnalysisModal').style.display = 'flex';
};

window.openExportModal = () => {
    try {
        const today = new Date();
        const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        
        const startDate = document.getElementById('startDate');
        const endDate = document.getElementById('endDate');
        if (startDate) startDate.value = firstDayOfMonth.toISOString().split('T')[0];
        if (endDate) endDate.value = today.toISOString().split('T')[0];
        
        const exportModal = document.getElementById('exportModal');
        if (exportModal) exportModal.style.display = 'flex';
    } catch (error) {
        console.error('Error in openExportModal:', error);
    }
};

window.openNotificationsModal = function() {
    loadNotifications();
    document.getElementById('notificationsModal').style.display = 'flex';
};