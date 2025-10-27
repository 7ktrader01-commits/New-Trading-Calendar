// js/notifications.js
function loadNotifications() {
    const notificationsList = document.getElementById('notificationsList');
    if (!notificationsList) return;

    if (notifications.length === 0) {
        notificationsList.innerHTML = '<p style="text-align: center; color: var(--text-secondary); padding: 20px;">No notifications</p>';
        return;
    }

    let notificationsHTML = '';
    notifications.forEach((notification, index) => {
        const icon = getNotificationIcon(notification.type);
        const timeAgo = getTimeAgo(notification.timestamp);
        
        notificationsHTML += `
            <div class="notification-item ${notification.type} ${notification.read ? '' : 'unread'}" onclick="markNotificationAsRead(${index})">
                <div class="notification-icon">${icon}</div>
                <div class="notification-content">
                    <div class="notification-title">${notification.title}</div>
                    <div class="notification-message">${notification.message}</div>
                </div>
                <div class="notification-time">${timeAgo}</div>
            </div>
        `;
    });

    notificationsList.innerHTML = notificationsHTML;
    updateNotificationBadge();
}

function getNotificationIcon(type) {
    switch(type) {
        case 'warning': return '⚠️';
        case 'danger': return '🔴';
        case 'info': return 'ℹ️';
        default: return '🔔';
    }
}

function getTimeAgo(timestamp) {
    const now = new Date();
    const diff = now - new Date(timestamp);
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
}

function updateNotificationBadge() {
    const badge = document.getElementById('notificationBadge');
    const mobileBadge = document.getElementById('mobileNotificationBadge');
    
    const unreadCount = notifications.filter(n => !n.read).length;
    
    if (badge) {
        if (unreadCount > 0) {
            badge.textContent = unreadCount;
            badge.style.display = 'inline';
        } else {
            badge.style.display = 'none';
        }
    }
    
    if (mobileBadge) {
        if (unreadCount > 0) {
            mobileBadge.textContent = unreadCount;
            mobileBadge.style.display = 'inline';
        } else {
            mobileBadge.style.display = 'none';
        }
    }
}

async function markNotificationAsRead(index) {
    if (index >= 0 && index < notifications.length) {
        notifications[index].read = true;
        await saveNotifications();
        loadNotifications();
    }
}

async function markAllNotificationsAsRead() {
    notifications.forEach(notification => {
        notification.read = true;
    });
    await saveNotifications();
    loadNotifications();
}

async function clearAllNotifications() {
    if (confirm('Are you sure you want to clear all notifications?')) {
        notifications = [];
        await saveNotifications();
        loadNotifications();
    }
}

// NEW: Alert System Functions
function checkAlerts() {
    const capitalData = calculateAvailableCapital();
    const totalPnL = capitalData.totalPnL;
    const availableCapital = capitalData.availableCapital;
    const totalExpenses = capitalData.totalExpenses;
    
    let newNotifications = [];
    
    // Expense to Profit Ratio Alert
    if (alertSettings.expenseRatio.enabled && totalPnL > 0) {
        const expenseRatio = (totalExpenses / totalPnL) * 100;
        if (expenseRatio >= alertSettings.expenseRatio.value) {
            newNotifications.push({
                type: 'warning',
                title: 'High Expense Ratio',
                message: `Your expenses (${expenseRatio.toFixed(1)}%) have reached ${alertSettings.expenseRatio.value}% of your profits. Consider reducing costs.`,
                timestamp: new Date().toISOString(),
                read: false
            });
        }
    }
    
    // Monthly Expense Limit Alert
    if (alertSettings.monthlyLimit.enabled) {
        const currentMonth = new Date().getMonth();
        const currentYear = new Date().getFullYear();
        const monthlyExpenses = expenses
            .filter(expense => {
                if (!expense.date) return false;
                const expenseDate = new Date(expense.date);
                return expenseDate.getMonth() === currentMonth && expenseDate.getFullYear() === currentYear;
            })
            .reduce((sum, expense) => sum + expense.amount, 0);
        
        if (monthlyExpenses >= alertSettings.monthlyLimit.value) {
            newNotifications.push({
                type: 'warning',
                title: 'Monthly Expense Limit Reached',
                message: `Your monthly expenses ($${monthlyExpenses.toFixed(2)}) have exceeded your limit of $${alertSettings.monthlyLimit.value}.`,
                timestamp: new Date().toISOString(),
                read: false
            });
        }
    }
    
    // Capital Health Alert
    if (alertSettings.capitalAlert.enabled && availableCapital <= alertSettings.capitalAlert.value) {
        newNotifications.push({
            type: 'danger',
            title: 'Low Capital Warning',
            message: `Your available capital ($${availableCapital.toFixed(2)}) has fallen below the minimum threshold of $${alertSettings.capitalAlert.value}.`,
            timestamp: new Date().toISOString(),
            read: false
        });
    }
    
    // Subscription Reminders
    if (alertSettings.subscriptionReminder.enabled) {
        const today = new Date();
        expenses.forEach(expense => {
            if (expense.recurring !== 'no' && expense.date) {
                const nextPayment = new Date(expense.date);
                while (nextPayment <= today) {
                    if (expense.recurring === 'monthly') {
                        nextPayment.setMonth(nextPayment.getMonth() + 1);
                    } else if (expense.recurring === 'quarterly') {
                        nextPayment.setMonth(nextPayment.getMonth() + 3);
                    } else if (expense.recurring === 'yearly') {
                        nextPayment.setFullYear(nextPayment.getFullYear() + 1);
                    }
                }
                
                const daysUntilRenewal = Math.ceil((nextPayment - today) / (1000 * 60 * 60 * 24));
                if (daysUntilRenewal <= alertSettings.subscriptionReminder.days) {
                    newNotifications.push({
                        type: 'info',
                        title: 'Subscription Renewal',
                        message: `${expense.description} renews in ${daysUntilRenewal} day(s). Amount: $${expense.amount.toFixed(2)}`,
                        timestamp: new Date().toISOString(),
                        read: false
                    });
                }
            }
        });
    }
    
    // إضافة الاشعارات الجديدة مع التحقق من الوقت
    if (newNotifications.length > 0) {
        const now = new Date();
        const twentyFourHoursAgo = new Date(now.getTime() - (6 * 60 * 60 * 1000));
        
        // الحصول على آخر مرة ظهر فيها كل نوع من التنبيهات
        const lastAlertTimes = JSON.parse(localStorage.getItem('lastAlertTimes')) || {};
        
        // تصفية الإشعارات الجديدة - تظهر فقط إذا مرت 24 ساعة منذ آخر ظهور
        const filteredNewNotifications = newNotifications.filter(notification => {
            const alertKey = `${notification.title}-${notification.message}`;
            const lastTime = lastAlertTimes[alertKey];
            
            // إذا لم يظهر من قبل، أو مرت 24 ساعة منذ آخر ظهور
            if (!lastTime || new Date(lastTime) < twentyFourHoursAgo) {
                // تحديث وقت آخر ظهور
                lastAlertTimes[alertKey] = now.toISOString();
                return true;
            }
            return false;
        });
        
        // حفظ أوقات التنبيهات المحدثة
        localStorage.setItem('lastAlertTimes', JSON.stringify(lastAlertTimes));
        
        // إضافة الإشعارات المصفاة فقط
        if (filteredNewNotifications.length > 0) {
            notifications = [...filteredNewNotifications, ...notifications].slice(0, 50);
            saveNotifications();
            updateNotificationBadge();
        }
    }
}