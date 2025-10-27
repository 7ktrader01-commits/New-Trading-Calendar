// js/wallet.js
window.openWalletModal = () => {
    try {
        // Load current plan data
        const startingCapitalInput = document.getElementById('startingCapital');
        const weeklyTargetGoalInput = document.getElementById('weeklyTargetGoal');
        const monthlyTargetGoalInput = document.getElementById('monthlyTargetGoal');
        const yearlyTargetGoalInput = document.getElementById('yearlyTargetGoal');
        
        if (startingCapitalInput) startingCapitalInput.value = tradingPlan.capital;
        if (weeklyTargetGoalInput) weeklyTargetGoalInput.value = tradingPlan.weeklyTarget;
        if (monthlyTargetGoalInput) monthlyTargetGoalInput.value = tradingPlan.monthlyTarget;
        if (yearlyTargetGoalInput) yearlyTargetGoalInput.value = tradingPlan.yearlyTarget;
        
        // Load alert settings
        loadAlertSettings();
        
        // Load risk settings
        loadRiskSettings();
        
        // Load expenses
        loadExpensesList();
        updateExpenseReports();
        
        const walletModal = document.getElementById('walletModal');
        if (walletModal) walletModal.style.display = 'flex';
        // تحديث Plan Summary تلقائياً عند فتح Wallet
        setTimeout(() => {
            renderPlanSummary();
        }, 100);
    } catch (error) {
        console.error('Error in openWalletModal:', error);
    }
};

function loadAlertSettings() {
    document.getElementById('expenseRatioAlert').value = alertSettings.expenseRatio.value;
    document.getElementById('expenseRatioToggle').checked = alertSettings.expenseRatio.enabled;
    document.getElementById('monthlyExpenseLimit').value = alertSettings.monthlyLimit.value;
    document.getElementById('monthlyLimitToggle').checked = alertSettings.monthlyLimit.enabled;
    document.getElementById('subscriptionReminderDays').value = alertSettings.subscriptionReminder.days;
    document.getElementById('subscriptionReminderToggle').checked = alertSettings.subscriptionReminder.enabled;
    document.getElementById('capitalMinAlert').value = alertSettings.capitalAlert.value;
    document.getElementById('capitalAlertToggle').checked = alertSettings.capitalAlert.enabled;
}

function loadRiskSettings() {
    document.getElementById('riskDisplayToggle').checked = riskSettings.displayInR;
    document.getElementById('riskPerTradeAmount').value = riskSettings.riskPerTradeAmount;
    document.getElementById('riskPerTradePercent').value = riskSettings.riskPerTradePercent;
    document.getElementById('riskPerDayAmount').value = riskSettings.riskPerDayAmount;
    document.getElementById('riskPerDayPercent').value = riskSettings.riskPerDayPercent;
    document.getElementById('riskPerWeekAmount').value = riskSettings.riskPerWeekAmount;
    document.getElementById('riskPerWeekPercent').value = riskSettings.riskPerWeekPercent;
    document.getElementById('riskPerMonthAmount').value = riskSettings.riskPerMonthAmount;
    document.getElementById('riskPerMonthPercent').value = riskSettings.riskPerMonthPercent;
    
    updateRiskDisplayLabel();
    updateRiskSummary();
}

// في ملف wallet.js - استبدل دالة saveAlertSettings بهذا الكود:

// UPDATED: Save Alert Settings Function - FIXED VERSION
window.saveAlertSettings = async function() {
    try {
        // تحديث إعدادات التنبيهات من النموذج
        alertSettings = {
            expenseRatio: {
                enabled: document.getElementById('expenseRatioToggle').checked,
                value: parseFloat(document.getElementById('expenseRatioAlert').value)
            },
            monthlyLimit: {
                enabled: document.getElementById('monthlyLimitToggle').checked,
                value: parseFloat(document.getElementById('monthlyExpenseLimit').value)
            },
            subscriptionReminder: {
                enabled: document.getElementById('subscriptionReminderToggle').checked,
                days: parseInt(document.getElementById('subscriptionReminderDays').value)
            },
            capitalAlert: {
                enabled: document.getElementById('capitalAlertToggle').checked,
                value: parseFloat(document.getElementById('capitalMinAlert').value)
            }
        };
        
        // حفظ الإعدادات في قاعدة البيانات
        await saveAlertSettingsToDB();
        alert('Alert settings saved successfully!');
        
        // Test alerts after saving
        setTimeout(checkAlerts, 1000);
    } catch (error) {
        console.error('Error saving alert settings:', error);
        alert('Error saving alert settings. Please try again.');
    }
};

// دالة مساعدة لحفظ إعدادات التنبيهات في قاعدة البيانات
async function saveAlertSettingsToDB() {
    try {
        await tradingJournalDB.saveAlertSettings(alertSettings);
        console.log('Alert settings saved to database');
    } catch (error) {
        console.error('Error saving alert settings to database:', error);
        throw error;
    }
}

// Risk Management Functions
window.toggleRiskDisplay = function() {
    const toggle = document.getElementById('riskDisplayToggle');
    riskSettings.displayInR = toggle.checked;
    updateRiskDisplayLabel();
    updateRiskSummary();
};

function updateRiskDisplayLabel() {
    const label = document.getElementById('riskDisplayLabel');
    if (label) {
        label.textContent = riskSettings.displayInR ? 'Display in $ (Dollars)' : 'Display in R (Risk Units)';
    }
}

function updateRiskSummary() {
    const capital = tradingPlan.capital;
    const displayInR = riskSettings.displayInR;
    
    // Per Trade Risk
    const perTradeAmount = riskSettings.riskPerTradeAmount || 0;
    const perTradePercent = riskSettings.riskPerTradePercent || 0;
    const perTradeValue = perTradeAmount > 0 ? perTradeAmount : (capital * (perTradePercent / 100));
    const perTradeDisplay = displayInR ? 
        `${calculateRValue(perTradeValue)} R` : 
        `$${perTradeValue.toFixed(2)} (${perTradePercent.toFixed(2)}%)`;
    document.getElementById('riskPerTradeDisplay').textContent = perTradeDisplay;
    
    // Daily Risk
    const perDayAmount = riskSettings.riskPerDayAmount || 0;
    const perDayPercent = riskSettings.riskPerDayPercent || 0;
    const perDayValue = perDayAmount > 0 ? perDayAmount : (capital * (perDayPercent / 100));
    const perDayDisplay = displayInR ? 
        `${calculateRValue(perDayValue)} R` : 
        `$${perDayValue.toFixed(2)} (${perDayPercent.toFixed(2)}%)`;
    document.getElementById('riskPerDayDisplay').textContent = perDayDisplay;
    
    // Weekly Risk
    const perWeekAmount = riskSettings.riskPerWeekAmount || 0;
    const perWeekPercent = riskSettings.riskPerWeekPercent || 0;
    const perWeekValue = perWeekAmount > 0 ? perWeekAmount : (capital * (perWeekPercent / 100));
    const perWeekDisplay = displayInR ? 
        `${calculateRValue(perWeekValue)} R` : 
        `$${perWeekValue.toFixed(2)} (${perWeekPercent.toFixed(2)}%)`;
    document.getElementById('riskPerWeekDisplay').textContent = perWeekDisplay;
    
    // Monthly Risk
    const perMonthAmount = riskSettings.riskPerMonthAmount || 0;
    const perMonthPercent = riskSettings.riskPerMonthPercent || 0;
    const perMonthValue = perMonthAmount > 0 ? perMonthAmount : (capital * (perMonthPercent / 100));
    const perMonthDisplay = displayInR ? 
        `${calculateRValue(perMonthValue)} R` : 
        `$${perMonthValue.toFixed(2)} (${perMonthPercent.toFixed(2)}%)`;
    document.getElementById('riskPerMonthDisplay').textContent = perMonthDisplay;
}

function calculateRValue(dollarAmount) {
    const perTradeAmount = riskSettings.riskPerTradeAmount || 0;
    const perTradePercent = riskSettings.riskPerTradePercent || 0;
    const perTradeValue = perTradeAmount > 0 ? perTradeAmount : (tradingPlan.capital * (perTradePercent / 100));
    
    if (perTradeValue === 0) return 0;
    return (dollarAmount / perTradeValue).toFixed(2);
}

// Save Risk Settings
document.getElementById('riskManagementForm')?.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    riskSettings = {
        id: 'current',
        displayInR: document.getElementById('riskDisplayToggle').checked,
        riskPerTradeAmount: parseFloat(document.getElementById('riskPerTradeAmount').value) || 0,
        riskPerTradePercent: parseFloat(document.getElementById('riskPerTradePercent').value) || 0,
        riskPerDayAmount: parseFloat(document.getElementById('riskPerDayAmount').value) || 0,
        riskPerDayPercent: parseFloat(document.getElementById('riskPerDayPercent').value) || 0,
        riskPerWeekAmount: parseFloat(document.getElementById('riskPerWeekAmount').value) || 0,
        riskPerWeekPercent: parseFloat(document.getElementById('riskPerWeekPercent').value) || 0,
        riskPerMonthAmount: parseFloat(document.getElementById('riskPerMonthAmount').value) || 0,
        riskPerMonthPercent: parseFloat(document.getElementById('riskPerMonthPercent').value) || 0
    };
    
    await saveRiskSettings();
    updateRiskSummary();
    alert('Risk settings saved successfully!');
});

function loadExpensesList() {
    const expensesListContent = document.getElementById('expensesListContent');
    if (!expensesListContent) return;
    
    if (expenses.length === 0) {
        expensesListContent.innerHTML = '<p style="text-align: center; color: var(--text-secondary); padding: 20px;">No expenses recorded yet.</p>';
        return;
    }
    
    let expensesHTML = '';
    expenses.forEach((expense, index) => {
        const date = expense.date ? new Date(expense.date).toLocaleDateString() : 'No date';
        const categoryNames = {
            'subscriptions': 'Subscriptions',
            'education': 'Education',
            'equipment': 'Equipment',
            'software': 'Software',
            'operational': 'Operational',
            'long_term': 'Long-term',
            'other': 'Other'
        };
        
        expensesHTML += `
            <div class="expense-item">
                <span>${date}</span>
                <span>${categoryNames[expense.category]}</span>
                <span>${expense.description}</span>
                <span class="loss">-$${expense.amount.toFixed(2)}</span>
                <div style="display: flex; gap: 5px;">
                    <button class="edit-btn" onclick="editExpense(${index})">Edit</button>
                    <button class="delete-btn" onclick="deleteExpense(${index})">Delete</button>
                </div>
            </div>
        `;
    });
    
    expensesListContent.innerHTML = expensesHTML;
}

function updateExpenseReports() {
    // Total expenses
    const totalExpenses = expenses.reduce((sum, expense) => sum + expense.amount, 0);
    document.getElementById('totalExpenses').textContent = '$' + totalExpenses.toFixed(2);
    
    // Monthly expenses
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    const monthlyExpenses = expenses
        .filter(expense => {
            if (!expense.date) return false;
            const expenseDate = new Date(expense.date);
            return expenseDate.getMonth() === currentMonth && expenseDate.getFullYear() === currentYear;
        })
        .reduce((sum, expense) => sum + expense.amount, 0);
    document.getElementById('monthlyExpenses').textContent = '$' + monthlyExpenses.toFixed(2);
    
    // Average monthly expenses
    const monthlyAverages = calculateMonthlyAverages();
    document.getElementById('avgMonthlyExpenses').textContent = '$' + monthlyAverages.toFixed(2);
    
    // Expenses by category
    updateExpensesByCategory();
}

function calculateMonthlyAverages() {
    if (expenses.length === 0) return 0;
    
    const expensesByMonth = {};
    expenses.forEach(expense => {
        if (!expense.date) return;
        const date = new Date(expense.date);
        const monthKey = `${date.getFullYear()}-${date.getMonth()}`;
        
        if (!expensesByMonth[monthKey]) {
            expensesByMonth[monthKey] = 0;
        }
        expensesByMonth[monthKey] += expense.amount;
    });
    
    const monthlyTotals = Object.values(expensesByMonth);
    if (monthlyTotals.length === 0) return 0;
    
    const average = monthlyTotals.reduce((sum, total) => sum + total, 0) / monthlyTotals.length;
    return average;
}

function updateExpensesByCategory() {
    const categoryContainer = document.getElementById('expensesByCategory');
    if (!categoryContainer) return;
    
    const categoryTotals = {};
    const categoryNames = {
        'subscriptions': 'Subscriptions',
        'education': 'Education',
        'equipment': 'Equipment',
        'software': 'Software',
        'operational': 'Operational',
        'long_term': 'Long-term',
        'other': 'Other'
    };
    
    // Initialize categories
    Object.keys(categoryNames).forEach(category => {
        categoryTotals[category] = 0;
    });
    
    // Calculate totals
    expenses.forEach(expense => {
        categoryTotals[expense.category] += expense.amount;
    });
    
    // Generate HTML
    let categoryHTML = '';
    Object.keys(categoryTotals).forEach(category => {
        if (categoryTotals[category] > 0) {
            const percentage = (categoryTotals[category] / expenses.reduce((sum, e) => sum + e.amount, 0)) * 100;
            categoryHTML += `
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px solid var(--border-cell);">
                    <span>${categoryNames[category]}</span>
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <span class="loss">-$${categoryTotals[category].toFixed(2)}</span>
                        <span style="color: var(--text-secondary); font-size: 0.8em;">${percentage.toFixed(1)}%</span>
                    </div>
                </div>
            `;
        }
    });
    
    categoryContainer.innerHTML = categoryHTML || '<p style="color: var(--text-secondary); text-align: center;">No expenses by category</p>';
}

window.switchWalletTab = (tabName) => {
    document.querySelectorAll('.wallet-content').forEach(content => {
        content.classList.remove('active');
    });
    
    document.querySelectorAll('.wallet-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    
    document.getElementById(tabName).classList.add('active');
    event.target.classList.add('active');
    
    // Refresh data when switching to reports tab
    if (tabName === 'expenseReports') {
        updateExpenseReports();
    }
    // Refresh data when switching to risk management tab
    if (tabName === 'riskManagement') {
        updateRiskSummary();
    }
};

// Expense management functions
document.getElementById('expenseForm')?.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const amount = parseFloat(document.getElementById('expenseAmount').value);
    const category = document.getElementById('expenseCategory').value;
    const description = document.getElementById('expenseDescription').value;
    const date = document.getElementById('expenseDate').value;
    const recurring = document.getElementById('expenseRecurring').value;
    
    const newExpense = {
        id: Date.now() + Math.random(),
        amount: amount,
        category: category,
        description: description,
        date: date || null,
        recurring: recurring,
        createdAt: new Date().toISOString()
    };
    
    expenses.push(newExpense);
    await saveExpenses();
    
    // Reset form
    this.reset();
    
    // Update UI
    loadExpensesList();
    updateExpenseReports();
    
    alert('Expense added successfully!');
    setTimeout(checkAlerts, 500);
});

async function editExpense(index) {
    const expense = expenses[index];
    if (!expense) return;
    
    document.getElementById('expenseAmount').value = expense.amount;
    document.getElementById('expenseCategory').value = expense.category;
    document.getElementById('expenseDescription').value = expense.description;
    document.getElementById('expenseDate').value = expense.date || '';
    document.getElementById('expenseRecurring').value = expense.recurring;
    
    // Remove the old expense
    expenses.splice(index, 1);
    await saveExpenses();
    loadExpensesList();
    updateExpenseReports();
    
    // Switch to expense management tab
    switchWalletTab('expenseManagement');
}

async function deleteExpense(index) {
    if (!confirm('Are you sure you want to delete this expense?')) return;
    
    expenses.splice(index, 1);
    await saveExpenses();
    loadExpensesList();
    updateExpenseReports();
    
    alert('Expense deleted successfully!');
    setTimeout(checkAlerts, 500);
}

// NEW: Calculate Available Capital مع إضافة الأرباح وخصم الخسائر
function calculateAvailableCapital() {
    // نجمع كل المصاريف
    const totalExpenses = expenses.reduce((sum, expense) => sum + expense.amount, 0);
    
    // نحسب إجمالي الأرباح والخسائر من التداولات
    const totalPnL = trades.reduce((sum, trade) => {
        const pnl = calculatePnL(trade.entryPrice, trade.exitPrice, trade.shares, trade.directPnL, trade.commission || 0);
        return sum + pnl;
    }, 0);
    
    // رأس المال الفعلي = رأس المال الأساسي - المصاريف + الأرباح (أو - الخسائر)
    const availableCapital = tradingPlan.capital - totalExpenses + totalPnL;
    
    // نحسب نسبة تأثير المصاريف
    const expenseImpact = (totalExpenses / tradingPlan.capital) * 100;
    
    // نرجع كل البيانات
    return {
        totalExpenses: totalExpenses,
        totalPnL: totalPnL,
        availableCapital: availableCapital,
        expenseImpact: expenseImpact
    };
}

// Plan Summary Functions
const renderPeriodGoal = (period, currentPnL, targetPercentage, capital) => {
    
    let achievementMessage = '';
    let achievementClass = 'in-progress';
    let disabledClass = '';

    const iconAchieved = '<i class="fas fa-check-circle"></i>';
    const iconNotAchieved = '<i class="fas fa-times-circle"></i>';
    const iconProgress = '<i class="fas fa-spinner fa-spin"></i>';
    const iconDisabled = '<i class="fas fa-minus-circle"></i>';
    
    let targetAmount = 0;
    let progressPercentage = 0;
    let progressWidth = 0;
    
    if (targetPercentage === 0) {
        achievementMessage = iconDisabled + ' Target Not Set.';
        achievementClass = 'not-set';
        disabledClass = 'disabled-goal';
        targetAmount = 0;
        progressWidth = 0;
    } else {
        targetAmount = capital * (targetPercentage / 100);
        progressPercentage = (currentPnL / targetAmount) * 100;
        progressWidth = Math.min(100, Math.max(0, progressPercentage));
        
        if (currentPnL >= targetAmount) {
            achievementMessage = iconAchieved + ' Target Achieved!';
            achievementClass = 'achieved';
        } else if (currentPnL >= 0) {
            achievementMessage = iconProgress + ' In Progress...';
            achievementClass = 'in-progress';
        } else {
            achievementMessage = iconNotAchieved + ' PnL is Negative.';
            achievementClass = 'not-achieved';
        }
    }
    
    const formattedPnL = currentPnL.toFixed(2);
    const pnlClass = currentPnL >= 0 ? 'profit' : 'loss';
    const periodTitle = period.charAt(0).toUpperCase() + period.slice(1);
    
    const progressText = progressPercentage.toFixed(1) + '%';

    return `
        <div class="period-summary-item ${period} ${disabledClass}">
            <h4>${periodTitle} Goal</h4>
            
            <div class="pnl-and-goal-row">
                <p class="goal-pct">${targetPercentage.toFixed(1)}% <small>($${targetAmount.toFixed(2)})</small></p>
                <p class="${pnlClass}">Current PnL: $${formattedPnL}</p>
            </div>

            <div class="progress-bar-container">
                <span class="progress-text">${progressText}</span>
                <div class="progress-bar" style="width: ${progressWidth}%;">
                     <div class="progress-bar-inner"></div>
                </div>
            </div>
            
            <div class="achievement-status ${achievementClass}">
                ${achievementMessage}
            </div>
        </div>
    `;
};

const renderPlanSummary = () => {
    try {
        // نبحث عن مكان عرض البيانات
        let planSummaryElement = document.getElementById('walletPlanSummary');
        if (!planSummaryElement) {
            planSummaryElement = document.getElementById('planSummary');
        }
        if (!planSummaryElement) return;

        const capitalData = calculateAvailableCapital();
        
        // الأرباح الحالية
        const currentWeeklyPnL = getCurrentPeriodPnL('weekly');
        const currentMonthlyPnL = getCurrentPeriodPnL('monthly');
        const currentYearlyPnL = getCurrentPeriodPnL('yearly');

        // نجهز تقارير الأهداف (باستخدام رأس المال الفعلي)
        const weeklySummary = renderPeriodGoal('weekly', currentWeeklyPnL, tradingPlan.weeklyTarget, capitalData.availableCapital);
        const monthlySummary = renderPeriodGoal('monthly', currentMonthlyPnL, tradingPlan.monthlyTarget, capitalData.availableCapital);
        const yearlySummary = renderPeriodGoal('yearly', currentYearlyPnL, tradingPlan.yearlyTarget, capitalData.availableCapital);
        
        // HTML الجديد لقسم المصاريف ورأس المال
        const capitalSectionHTML = `
            <!-- قسم رأس المال والمصاريف المحسّن -->
            <div style="margin-bottom: 20px;">
                <div class="expenses-summary">
                    <!-- رأس المال الأساسي -->
                    <div class="expense-item">
                        <h4>🏦 Starting Capital</h4>
                        <div class="amount">$${tradingPlan.capital.toFixed(2)}</div>
                        <small style="color: var(--text-secondary); font-size: 0.75em;">Initial investment</small>
                    </div>
                    
                    <!-- إجمالي المصاريف -->
                    <div class="expense-item negative">
                        <h4>💸 Total Expenses</h4>
                        <div class="amount loss">-$${capitalData.totalExpenses.toFixed(2)}</div>
                        <small style="color: var(--text-loss-total); font-size: 0.75em;">Deducted from capital</small>
                    </div>
                    
                    <!-- إجمالي الأرباح/الخسائر -->
                    <div class="expense-item ${capitalData.totalPnL >= 0 ? 'positive' : 'negative'}">
                        <h4>📊 Total P&L</h4>
                        <div class="amount ${capitalData.totalPnL >= 0 ? 'profit' : 'loss'}">${capitalData.totalPnL >= 0 ? '+' : ''}$${capitalData.totalPnL.toFixed(2)}</div>
                        <small style="color: ${capitalData.totalPnL >= 0 ? 'var(--text-profit-total)' : 'var(--text-loss-total)'}; font-size: 0.75em;">From trading</small>
                    </div>
                    
                    <!-- رأس المال الفعلي -->
                    <div class="expense-item ${capitalData.availableCapital >= tradingPlan.capital ? 'positive' : 'negative'}">
                        <h4>💰 Available Capital</h4>
                        <div class="amount ${capitalData.availableCapital >= tradingPlan.capital ? 'profit' : 'loss'}">$${capitalData.availableCapital.toFixed(2)}</div>
                        <small style="color: ${capitalData.availableCapital >= tradingPlan.capital ? 'var(--text-profit-total)' : 'var(--text-loss-total)'}; font-size: 0.75em;">For trading</small>
                    </div>
                    
                    <!-- تأثير المصاريف -->
                    <div class="expense-impact">
                        <h4 style="margin: 0 0 5px 0; color: var(--text-secondary);">📊 Net Impact</h4>
                        <div class="impact-value ${capitalData.availableCapital >= tradingPlan.capital ? 'profit' : 'loss'}">${capitalData.availableCapital >= tradingPlan.capital ? '+' : ''}${((capitalData.availableCapital - tradingPlan.capital) / tradingPlan.capital * 100).toFixed(1)}%</div>
                        <small style="font-size: 0.8em; color: var(--text-secondary);">from starting capital</small>
                    </div>
                </div>
            </div>
        `;
        
        // نعرض كل شيء
        planSummaryElement.style.display = 'flex';
        planSummaryElement.innerHTML = `
            ${capitalSectionHTML}
            
            <!-- قسم الأهداف -->
            <div class="goals-container">
                ${weeklySummary}
                ${monthlySummary}
                ${yearlySummary}
            </div>
        `;
    } catch (error) {
        console.error('Error in renderPlanSummary:', error);
    }
};