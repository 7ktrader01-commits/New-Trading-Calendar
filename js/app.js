// js/app.js
// Initialize the application
document.addEventListener('DOMContentLoaded', async function() {
    // Load all data from IndexedDB
    await loadAllData();
    
    // Load theme
    loadTheme();
    
    // Add event listeners for theme toggles
    const mobileThemeToggle = document.getElementById('mobileThemeToggle');
    const sidebarThemeToggle = document.getElementById('sidebarThemeToggle');
    
    if (mobileThemeToggle) {
        mobileThemeToggle.addEventListener('change', toggleTheme);
    }
    
    if (sidebarThemeToggle) {
        sidebarThemeToggle.addEventListener('change', toggleTheme);
    }
    
    // Add event listener for image preview
    const tradeImageInput = document.getElementById('tradeImage');
    if (tradeImageInput) {
        tradeImageInput.addEventListener('change', function(e) {
            const file = e.target.files[0];
            const preview = document.getElementById('previewImage');
            const previewContainer = document.getElementById('tradeImagePreview');
            
            if (file && preview && previewContainer) {
                const reader = new FileReader();
                reader.onloadend = function() {
                    preview.src = reader.result;
                    previewContainer.style.display = 'block';
                }
                reader.readAsDataURL(file);
            } else if (previewContainer) {
                previewContainer.style.display = 'none';
            }
        });
    }

    // Add event listeners for No Trading Day buttons
    const markNoTradingDayBtn = document.getElementById('markNoTradingDay');
    const unmarkNoTradingDayBtn = document.getElementById('unmarkNoTradingDay');
    
    if (markNoTradingDayBtn) {
        markNoTradingDayBtn.addEventListener('click', window.markAsNoTradingDay);
    }
    if (unmarkNoTradingDayBtn) {
        unmarkNoTradingDayBtn.addEventListener('click', window.unmarkNoTradingDay);
    }

    // Add event listener for hamburger menu
    const hamburgerMenu = document.getElementById('hamburgerMenu');
    if (hamburgerMenu) {
        hamburgerMenu.addEventListener('click', toggleMobileMenu);
    }

    // Add form event listeners
    const tradeForm = document.getElementById('tradeForm');
    if (tradeForm) {
        tradeForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const tradeId = document.getElementById('modalTradeId')?.value || '';
            const dateString = document.getElementById('modalDate')?.value || '';
            
            const tradeModeToggle = document.getElementById('tradeModeToggle');
            if (tradeModeToggle && tradeModeToggle.checked) return;

            // Calculate duration and session automatically
            const entryDateTime = document.getElementById('entryTime')?.value || '';
            const exitDateTime = document.getElementById('exitTime')?.value || '';
            const tradeDuration = calculateTradeDuration(entryDateTime, exitDateTime);
            const timeCategory = determineTimeCategory(entryDateTime);
            const tradingSession = calculateTradingSession(entryDateTime);

            const newTrade = {
                id: tradeId || String(Date.now() + Math.random()),
                date: dateString,
                symbol: document.getElementById('symbol') ? document.getElementById('symbol').value.toUpperCase() : '',
                entryPrice: document.getElementById('entryPrice') ? parseFloat(document.getElementById('entryPrice').value) : 0,
                exitPrice: document.getElementById('exitPrice') ? parseFloat(document.getElementById('exitPrice').value) : 0,
                shares: document.getElementById('shares') ? parseInt(document.getElementById('shares').value) : 0,
                commission: document.getElementById('commission') ? parseFloat(document.getElementById('commission').value) || 0 : 0,
                notes: document.getElementById('notes') ? document.getElementById('notes').value : '',
                directPnL: undefined,
                entryDateTime: entryDateTime,
                exitDateTime: exitDateTime,
                tradingSession: tradingSession,
                tradeDuration: tradeDuration,
                timeCategory: timeCategory,
                // الحقول الجديدة المطلوبة
                strategy: document.getElementById('strategy') ? document.getElementById('strategy').value : '',
                float: document.getElementById('float') ? document.getElementById('float').value : '',
                marketCap: document.getElementById('marketCap') ? document.getElementById('marketCap').value : '',
                broker: document.getElementById('broker') ? document.getElementById('broker').value : '',
                accountType: document.getElementById('accountType') ? document.getElementById('accountType').value : 'Demo'
            };

            // Handle image upload
            const tradeImageInput = document.getElementById('tradeImage');
            if (tradeImageInput && tradeImageInput.files[0]) {
                const reader = new FileReader();
                reader.onloadend = function() {
                    newTrade.tradeImage = reader.result;
                    saveTradeData(tradeId, newTrade, dateString);
                }
                reader.readAsDataURL(tradeImageInput.files[0]);
            } else {
                saveTradeData(tradeId, newTrade, dateString);
            }
        });
    }
    
    const simplePnLForm = document.getElementById('simplePnLForm');
    if (simplePnLForm) {
        simplePnLForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const dateString = document.getElementById('modalDate')?.value || '';
            const pnlAmount = document.getElementById('directPnLAmount') ? parseFloat(document.getElementById('directPnLAmount').value) : 0;
            const tradeId = document.getElementById('modalTradeId')?.value || '';
            const notes = document.getElementById('simpleNotes') ? document.getElementById('simpleNotes').value : '';

            if (isNaN(pnlAmount)) {
                alert('Please enter a valid PnL amount');
                return;
            }

            const newTrade = {
                id: tradeId || String(Date.now() + Math.random()),
                date: dateString,
                symbol: 'DIRECT_PNL',
                entryPrice: 0,
                exitPrice: 0,
                shares: 0,
                commission: 0,
                directPnL: pnlAmount,
                notes: notes,
                // الحقول الجديدة للوضع البسيط (يمكن تركها فارغة)
                strategy: '',
                float: '',
                marketCap: '',
                broker: '',
                accountType: 'Demo'
            };

            if (tradeId) {
                // Update existing trade
                const index = trades.findIndex(t => t.id === tradeId);
                if (index !== -1) {
                    trades[index] = newTrade;
                }
            } else {
                // Add new trade
                trades.push(newTrade);
            }
            
            saveTrades();
            renderCalendar();
            renderPlanSummary();
            updateTradesList(dateString);
            closeModal('tradeModal');
        });
    }

    const userInfoForm = document.getElementById('userInfoForm');
    if (userInfoForm) {
        userInfoForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const newUserNameInput = document.getElementById('newUserName');
            if (newUserNameInput) userInfo.name = newUserNameInput.value;
            
            const file = document.getElementById('profileImageUpload') ? document.getElementById('profileImageUpload').files[0] : null;
            if (file) {
                const reader = new FileReader();
                reader.onloadend = function() {
                    userInfo.image = reader.result;
                    saveUserInfo();
                    loadUserInfo();
                    closeModal('userInfoModal');
                }
                reader.readAsDataURL(file);
            } else {
                await saveUserInfo();
                loadUserInfo();
                closeModal('userInfoModal');
            }
        });
    }

    const planForm = document.getElementById('planForm');
    if (planForm) {
        planForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const startingCapitalInput = document.getElementById('startingCapital');
            const weeklyTargetGoalInput = document.getElementById('weeklyTargetGoal');
            const monthlyTargetGoalInput = document.getElementById('monthlyTargetGoal');
            const yearlyTargetGoalInput = document.getElementById('yearlyTargetGoal');
            
            if (startingCapitalInput) tradingPlan.capital = parseFloat(startingCapitalInput.value);
            if (weeklyTargetGoalInput) tradingPlan.weeklyTarget = parseFloat(weeklyTargetGoalInput.value) || 0;
            if (monthlyTargetGoalInput) tradingPlan.monthlyTarget = parseFloat(monthlyTargetGoalInput.value) || 0;
            if (yearlyTargetGoalInput) tradingPlan.yearlyTarget = parseFloat(yearlyTargetGoalInput.value) || 0;
            
            await saveTradingPlan();
            renderCalendar();
            // تحديث Plan Summary بعد حفظ التغييرات
            renderPlanSummary();
            closeModal('walletModal');
            setTimeout(checkAlerts, 500);
        });
    }

    // Add event listener for risk management form
    const riskManagementForm = document.getElementById('riskManagementForm');
    if (riskManagementForm) {
        riskManagementForm.addEventListener('submit', async function(e) {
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
            alert('Risk settings saved successfully!');
        });
    }

    // Load user data
    loadUserInfo();
    
    // Initialize the application
    renderCalendar();
    renderPlanSummary();
    initializeAnalytics();
    updateDaysStatistics();
    addJSONOptions();
    
    // Check alerts on startup
    setTimeout(checkAlerts, 2000);
    
    // Update notification badge on startup
    updateNotificationBadge();
});

// Data Loading Functions
function loadUserInfo() {
    try {
        const userNameDisplay = document.getElementById('userNameDisplay');
        const newUserNameInput = document.getElementById('newUserName');
        const profilePicture = document.getElementById('profilePicture');
        const defaultIcon = document.getElementById('defaultIcon');
        
        if (userNameDisplay) userNameDisplay.textContent = userInfo.name;
        if (newUserNameInput) newUserNameInput.value = userInfo.name;

        if (userInfo.image) {
            if (profilePicture) {
                profilePicture.src = userInfo.image;
                profilePicture.style.display = 'block';
            }
            if (defaultIcon) defaultIcon.style.display = 'none';
        } else {
            if (profilePicture) {
                profilePicture.src = '';
                profilePicture.style.display = 'none';
            }
            if (defaultIcon) defaultIcon.style.display = 'block';
        }
    } catch (error) {
        console.error('Error loading user info:', error);
    }
}

// Add resize event listener for responsive design
window.addEventListener('resize', function() {
    renderCalendar();
});

// Initialize analytics after page load
setTimeout(() => {
    initializeAnalytics();
    updateDaysStatistics();
}, 1000);

// تحديث تسمية زر التبديل عند تحميل البيانات
async function loadAllData() {
    try {
        console.log('Loading all data from IndexedDB...');
        
        // Wait for database initialization
        if (!tradingJournalDB.db) {
            await tradingJournalDB.init();
        }
        
        // Migrate data if needed
        await tradingJournalDB.migrateFromLocalStorage();
        
        // Load all data
        trades = await tradingJournalDB.getTrades();
        userInfo = await tradingJournalDB.getUserInfo();
        tradingPlan = await tradingJournalDB.getTradingPlan();
        noTradingDays = await tradingJournalDB.getNoTradingDays();
        expenses = await tradingJournalDB.getExpenses();
        alertSettings = await tradingJournalDB.getAlertSettings();
        notifications = await tradingJournalDB.getNotifications();
        riskSettings = await tradingJournalDB.getRiskSettings();

        console.log('All data loaded from IndexedDB:', {
            trades: trades.length,
            userInfo: !!userInfo,
            tradingPlan: !!tradingPlan,
            noTradingDays: noTradingDays.length,
            expenses: expenses.length,
            alertSettings: !!alertSettings,
            notifications: notifications.length,
            riskSettings: !!riskSettings
        });

        // تحديث تسمية زر التبديل بعد تحميل البيانات
        updateCalendarRiskDisplayLabel();
        
    } catch (error) {
        console.error('Error loading data from IndexedDB:', error);
        // Initialize with empty data if there's an error
        trades = [];
        userInfo = { name: 'User Name', image: null };
        tradingPlan = { capital: 10000, weeklyTarget: 2, monthlyTarget: 10, yearlyTarget: 100 };
        noTradingDays = [];
        expenses = [];
        alertSettings = {
            expenseRatio: { enabled: true, value: 20 },
            monthlyLimit: { enabled: true, value: 500 },
            subscriptionReminder: { enabled: true, days: 3 },
            capitalAlert: { enabled: false, value: 1000 }
        };
        notifications = [];
        riskSettings = {
            displayInR: false,
            riskPerTradeAmount: 0,
            riskPerTradePercent: 0,
            riskPerDayAmount: 0,
            riskPerDayPercent: 0,
            riskPerWeekAmount: 0,
            riskPerWeekPercent: 0,
            riskPerMonthAmount: 0,
            riskPerMonthPercent: 0
        };
    }
}

// دالة تحديث تسمية زر التبديل
function updateCalendarRiskDisplayLabel() {
    const toggle = document.getElementById('calendarRiskDisplayToggle');
    const label = document.getElementById('calendarRiskDisplayLabel');
    
    if (toggle && label) {
        toggle.checked = riskSettings.displayInR;
        label.textContent = riskSettings.displayInR ? 'Display in R' : 'Display in $';
    }
}

// دوال التنبيهات
function checkAlerts() {
    // دالة فحص التنبيهات
    console.log('Checking alerts...');
}

function updateNotificationBadge() {
    // دالة تحديث شارة الإشعارات
    const unreadCount = notifications.filter(n => !n.read).length;
    const badge = document.getElementById('notificationBadge');
    const mobileBadge = document.getElementById('mobileNotificationBadge');
    
    if (badge) {
        if (unreadCount > 0) {
            badge.textContent = unreadCount;
            badge.style.display = 'inline-block';
        } else {
            badge.style.display = 'none';
        }
    }
    
    if (mobileBadge) {
        if (unreadCount > 0) {
            mobileBadge.textContent = unreadCount;
            mobileBadge.style.display = 'inline-block';
        } else {
            mobileBadge.style.display = 'none';
        }
    }
}

function addJSONOptions() {
    // دالة مساعدة لإضافة خيارات JSON
    console.log('JSON options loaded');
}