// js/calendar.js
// Initialize date variables
const today = new Date();
let currentDisplayDate = new Date(today.getFullYear(), today.getMonth(), 1);
const todayDateString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
const holidayDays = [6, 0]; // Saturday and Sunday
const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// دالة التبديل بين عرض الـ R و $
window.toggleCalendarRiskDisplay = function() {
    const toggle = document.getElementById('calendarRiskDisplayToggle');
    const label = document.getElementById('calendarRiskDisplayLabel');
    
    if (toggle && label) {
        riskSettings.displayInR = toggle.checked;
        label.textContent = riskSettings.displayInR ? 'Display in R' : 'Display in $';
        saveRiskSettings().then(() => {
            renderCalendar(); // إعادة رسم التقويم بعد الحفظ
        });
    }
};

// دالة تحديث تسمية زر التبديل
function updateCalendarRiskDisplayLabel() {
    const toggle = document.getElementById('calendarRiskDisplayToggle');
    const label = document.getElementById('calendarRiskDisplayLabel');
    
    if (toggle && label) {
        toggle.checked = riskSettings.displayInR;
        label.textContent = riskSettings.displayInR ? 'Display in R' : 'Display in $';
    }
}

// دالة حساب قيمة الـ R
function calculateRValue(dollarAmount) {
    const perTradeAmount = riskSettings.riskPerTradeAmount || 0;
    const perTradePercent = riskSettings.riskPerTradePercent || 0;
    const perTradeValue = perTradeAmount > 0 ? perTradeAmount : (tradingPlan.capital * (perTradePercent / 100));
    
    if (perTradeValue === 0) return 0;
    return (dollarAmount / perTradeValue).toFixed(2);
}

// دالة تنسيق العرض بناءً على الإعدادات
function formatDisplayValue(dollarAmount, isNoTradingDay = false) {
    if (isNoTradingDay) {
        return 'No Trade';
    }
    
    if (riskSettings.displayInR) {
        const rValue = calculateRValue(dollarAmount);
        return rValue + ' R';
    } else {
        return dollarAmount.toFixed(2) + ' $';
    }
}

function renderCalendar() {
    try {
        const monthYearElement = document.getElementById('currentMonthYear');
        const calendarGrid = document.querySelector('.calendar-grid');
        const mobileCalendarGrid = document.getElementById('mobileCalendarGrid');
        
        if (!monthYearElement) return;
        
        const year = currentDisplayDate.getFullYear();
        const month = currentDisplayDate.getMonth();
        
        monthYearElement.textContent = `${monthNames[month]} ${year}`;
        
        const { dailyData, totalMonthlyPnL } = aggregateDailyData(trades);
        
        // تحديث تسمية زر التبديل
        updateCalendarRiskDisplayLabel();
        
        // Update monthly total
        const monthlyPnlElement = document.getElementById('monthlyPnlSummary');
        if (monthlyPnlElement) {
            monthlyPnlElement.textContent = formatDisplayValue(totalMonthlyPnL);
            monthlyPnlElement.className = totalMonthlyPnL >= 0 ? 'profit' : 'loss';
        }

        // Check if mobile view
        const isMobile = window.innerWidth <= 768;
        
        // Update Today button visibility
        const isCurrentMonth = (year === today.getFullYear() && month === today.getMonth());
        const goToTodayBtn = document.getElementById('goToTodayBtn');
        if (goToTodayBtn) {
            if (!isCurrentMonth) {
                goToTodayBtn.style.display = 'block';
            } else {
                goToTodayBtn.style.display = 'none';
            }
        }

        if (isMobile) {
            // Show mobile calendar and hide desktop calendar
            if (mobileCalendarGrid) {
                mobileCalendarGrid.style.display = 'flex';
                renderMobileCalendar(dailyData);
            }
            if (calendarGrid) {
                calendarGrid.style.display = 'none';
            }
        } else {
            // Show desktop calendar and hide mobile calendar
            if (calendarGrid) {
                calendarGrid.style.display = 'grid';
                renderDesktopCalendar(calendarGrid, dailyData, totalMonthlyPnL);
            }
            if (mobileCalendarGrid) {
                mobileCalendarGrid.style.display = 'none';
            }
        }
        
        updateDaysStatistics();
    } catch (error) {
        console.error('Error in renderCalendar:', error);
    }
}

function renderDesktopCalendar(calendarGrid, dailyData, totalMonthlyPnL) {
    const year = currentDisplayDate.getFullYear();
    const month = currentDisplayDate.getMonth();
    const weeklyTargetPercentage = tradingPlan.weeklyTarget;
    const capital = tradingPlan.capital;
    const fullWeeklyTargetAmount = capital * (weeklyTargetPercentage / 100);

    const today = new Date();
    const isCurrentMonth = (year === today.getFullYear() && month === today.getMonth());

    // Clear current calendar
    while (calendarGrid.children.length > 8) {
        calendarGrid.removeChild(calendarGrid.lastChild);
    }
    
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayOfMonth = new Date(year, month, 1).getDay();

    let dayCounter = 0;
    let weekTotal = 0;
    let tradeCountInWeek = 0;
    let availableTradingDays = 0;

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < firstDayOfMonth; i++) {
        const emptyCell = document.createElement('div');
        emptyCell.className = 'calendar-cell empty-cell';
        calendarGrid.appendChild(emptyCell);
        dayCounter++;
    }
    
    // Add cells for each day of the month
    for (let day = 1; day <= daysInMonth; day++) {
        const dateString = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const data = dailyData[dateString];
        const dayOfWeek = dayCounter % 7;
        const isNoTradingDay = noTradingDays.includes(dateString);
        
        const pnl = data ? data.totalPnL : 0;
        const count = data ? data.tradeCount : 0;
        
        weekTotal += pnl;
        tradeCountInWeek += count;
        
        if (dayOfWeek >= 1 && dayOfWeek <= 5) { 
            availableTradingDays++; 
        }
        
        const cell = document.createElement('div');
        cell.className = 'calendar-cell';

        let liveIndicatorHTML = '';
        
        if (dateString === todayDateString) {
             cell.classList.add('today-cell');
             liveIndicatorHTML = '<span class="live-indicator">LIVE</span>';
        }
        
        if (holidayDays.includes(dayOfWeek)) { 
             cell.classList.add('holiday');
        } else {
            cell.onclick = () => openTradeModal(dateString);
        }

        if (isNoTradingDay) {
            cell.classList.add('no-trading-day');
        }

        let pnlClass = '';
        if (pnl > 0) {
            pnlClass = 'profit';
        } else if (pnl < 0) {
            pnlClass = 'loss';
        } else if (count === 0 && !holidayDays.includes(dayOfWeek) && !isNoTradingDay) {
            cell.classList.add('inactive-day');
        }

        cell.innerHTML = `
            <div class="day-number">
                <span>${day}</span>
                ${isNoTradingDay ? '<span class="no-trading-indicator" title="No Trading Day"><i class="fas fa-ban"></i></span>' : ''}
                ${liveIndicatorHTML}
            </div>
            <div class="daily-pnl ${pnlClass}">
                ${formatDisplayValue(pnl, isNoTradingDay)}
            </div>
            <div class="trade-count">
                ${isNoTradingDay ? 'No Trading' : count + ' trades'}
            </div>
        `;

        calendarGrid.appendChild(cell);
        dayCounter++;

        // Add week total at the end of each week or month
        if (dayOfWeek === 6 || day === daysInMonth) {
            addWeekTotal(weekTotal, tradeCountInWeek, fullWeeklyTargetAmount, availableTradingDays);
            
            weekTotal = 0;
            tradeCountInWeek = 0;
            availableTradingDays = 0;
        }
    }
    
    // Fill remaining cells to complete the grid
    const totalCells = calendarGrid.children.length;
    const cellsToAdd = (8 - (totalCells % 8)) % 8;
    
    for (let i = 0; i < cellsToAdd; i++) {
        const emptyCell = document.createElement('div');
        emptyCell.className = 'calendar-cell empty-cell';
        calendarGrid.appendChild(emptyCell);
    }
}

function addWeekTotal(pnl, count, fullWeeklyTargetAmount, availableDays) {
    try {
        const calendarGrid = document.querySelector('.calendar-grid');
        if (!calendarGrid) return;
        
        const totalCell = document.createElement('div');
        totalCell.className = 'week-total-cell';
        
        let pnlClass = '';
        let achievementHTML = '';

        if (count > 0) {
            if (pnl > 0) {
                pnlClass = 'profit';
                totalCell.classList.add('weekly-profit');
            } else if (pnl < 0) {
                pnlClass = 'loss';
                totalCell.classList.add('weekly-loss');
            }
        } else {
            totalCell.classList.add('inactive-total');
        }
        
        if (tradingPlan.weeklyTarget > 0 && fullWeeklyTargetAmount > 0) {
            const targetPerDay = fullWeeklyTargetAmount / 5;
            const adjustedWeeklyTargetAmount = availableDays * targetPerDay;

            const achievementPct = (pnl / adjustedWeeklyTargetAmount) * 100;
            const remainingAmount = adjustedWeeklyTargetAmount - pnl;
            
            let remainingDisplay = '';
            let remainingClass = 'remaining-loss';

            if (remainingAmount <= 0) {
                remainingDisplay = 'Achieved';
                remainingClass = 'achieved-text';
            } else {
                remainingDisplay = formatDisplayValue(remainingAmount);
            }
            
            achievementHTML = `
                <span style="font-size: 0.85em; font-weight: 500;">
                    Target: ${achievementPct.toFixed(1)}% 
                    <small>(${formatDisplayValue(adjustedWeeklyTargetAmount)})</small>
                </span>
                
                <span style="font-size: 0.75em; margin-top: 2px; color: var(--color-remaining-accent);">
                    Remaining: <strong class="${remainingClass}">${remainingDisplay}</strong>
                </span>
                
                <span style="font-size: 0.7em; margin-top: 2px; color: var(--color-total-details); opacity: 0.9;">
                    (${availableDays} trading days) 
                </span>
            `;
        } else {
            achievementHTML = `<span style="font-size: 0.85em; color: var(--text-secondary); opacity: 0.8;">Target Not Set</span>`;
        }

        totalCell.innerHTML = `
            <span>Weekly Total</span>
            <span class="daily-pnl ${pnlClass}">${formatDisplayValue(pnl)}</span>
            ${achievementHTML}
            <span style="font-size: 0.7em; margin-top: 3px; color: var(--color-total-details);">${count} trades</span>
        `;
        calendarGrid.appendChild(totalCell);
    } catch (error) {
        console.error('Error in addWeekTotal:', error);
    }
}

// Enhanced Mobile Calendar Functions
function renderMobileCalendar(dailyData) {
    const mobileCalendarGrid = document.getElementById('mobileCalendarGrid');
    if (!mobileCalendarGrid) return;

    const year = currentDisplayDate.getFullYear();
    const month = currentDisplayDate.getMonth();
    
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayOfMonth = new Date(year, month, 1).getDay();
    
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    
    mobileCalendarGrid.innerHTML = '';
    
    let currentWeek = [];
    let weekNumber = 0;
    
    // Add empty days at the beginning of the month
    for (let i = 0; i < firstDayOfMonth; i++) {
        currentWeek.push(null);
    }
    
    for (let day = 1; day <= daysInMonth; day++) {
        const dateString = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const dayOfWeek = (firstDayOfMonth + day - 1) % 7;
        
        currentWeek.push({
            day: day,
            dateString: dateString,
            dayOfWeek: dayOfWeek,
            dayName: dayNames[dayOfWeek],
            data: dailyData[dateString],
            isNoTradingDay: noTradingDays.includes(dateString)
        });
        
        // When we reach the end of the week or end of the month
        if (currentWeek.length === 7 || day === daysInMonth) {
            renderMobileWeek(currentWeek, weekNumber);
            currentWeek = [];
            weekNumber++;
        }
    }
}

function renderMobileWeek(weekDays, weekNumber) {
    const mobileCalendarGrid = document.getElementById('mobileCalendarGrid');
    if (!mobileCalendarGrid) return;
    
    const weekContainer = document.createElement('div');
    weekContainer.className = 'mobile-week';
    
    // First row (4 days)
    const firstRow = document.createElement('div');
    firstRow.className = 'mobile-week-row';
    
    // Second row (3 days + Total)
    const secondRow = document.createElement('div');
    secondRow.className = 'mobile-week-total-row';
    
    let weekTotal = 0;
    let tradeCountInWeek = 0;
    
    // Process first 4 days
    for (let i = 0; i < 4 && i < weekDays.length; i++) {
        const dayData = weekDays[i];
        if (dayData) {
            const cell = createMobileCell(dayData);
            firstRow.appendChild(cell);
            
            if (dayData.data) {
                weekTotal += dayData.data.totalPnL;
                tradeCountInWeek += dayData.data.tradeCount;
            }
        } else {
            const emptyCell = document.createElement('div');
            emptyCell.className = 'mobile-calendar-cell empty-cell';
            firstRow.appendChild(emptyCell);
        }
    }
    
    // Process remaining 3 days
    for (let i = 4; i < 7 && i < weekDays.length; i++) {
        const dayData = weekDays[i];
        if (dayData) {
            const cell = createMobileCell(dayData);
            secondRow.appendChild(cell);
            
            if (dayData.data) {
                weekTotal += dayData.data.totalPnL;
                tradeCountInWeek += dayData.data.tradeCount;
            }
        } else {
            const emptyCell = document.createElement('div');
            emptyCell.className = 'mobile-calendar-cell empty-cell';
            secondRow.appendChild(emptyCell);
        }
    }
    
    // Add total cell in second row
    const totalCell = createMobileTotalCell(weekTotal, tradeCountInWeek);
    secondRow.appendChild(totalCell);
    
    weekContainer.appendChild(firstRow);
    weekContainer.appendChild(secondRow);
    mobileCalendarGrid.appendChild(weekContainer);
}

function createMobileCell(dayData) {
    const cell = document.createElement('div');
    cell.className = 'mobile-calendar-cell';
    
    const dateString = dayData.dateString;
    const data = dayData.data;
    const isNoTradingDay = dayData.isNoTradingDay;
    
    const pnl = data ? data.totalPnL : 0;
    const count = data ? data.tradeCount : 0;
    
    if (dateString === todayDateString) {
        cell.classList.add('today-cell');
    }
    
    if (holidayDays.includes(dayData.dayOfWeek)) { 
        cell.classList.add('holiday');
    } else {
        cell.onclick = () => openTradeModal(dateString); 
    }

    if (isNoTradingDay) {
        cell.classList.add('no-trading-day');
    }

    let pnlClass = '';
    if (pnl > 0) {
        pnlClass = 'profit';
    } else if (pnl < 0) {
        pnlClass = 'loss';
    } else if (count === 0 && !holidayDays.includes(dayData.dayOfWeek) && !isNoTradingDay) {
        cell.classList.add('inactive-day'); 
    }

    cell.innerHTML = `
        <div class="mobile-day-name">${dayData.dayName}</div>
        <div class="mobile-day-number">
            <span>${dayData.day}</span>
            ${isNoTradingDay ? '<span class="no-trading-indicator" title="No Trading Day"><i class="fas fa-ban"></i></span>' : ''}
            ${dateString === todayDateString ? '<span class="live-indicator">LIVE</span>' : ''}
        </div>
        <div class="mobile-daily-pnl ${pnlClass}">
            ${formatDisplayValue(pnl, isNoTradingDay)}
        </div>
        <div class="mobile-trade-count">
            ${isNoTradingDay ? 'No Trading' : count + ' trades'}
        </div>
    `;

    return cell;
}

function createMobileTotalCell(weekTotal, tradeCount) {
    const totalCell = document.createElement('div');
    totalCell.className = 'mobile-week-total-cell';
    
    let pnlClass = '';

    if (tradeCount > 0) {
        if (weekTotal > 0) {
            pnlClass = 'profit';
            totalCell.classList.add('weekly-profit');
        } else if (weekTotal < 0) {
            pnlClass = 'loss';
            totalCell.classList.add('weekly-loss');
        }
    } else {
        totalCell.classList.add('inactive-total');
    }

    totalCell.innerHTML = `
        <span style="font-size: 0.8em;">Weekly Total</span>
        <span class="mobile-daily-pnl ${pnlClass}" style="font-size: 0.9em;">${formatDisplayValue(weekTotal)}</span>
        <span style="font-size: 0.6em; margin-top: 3px; color: var(--color-total-details);">${tradeCount} trades</span>
    `;
    
    return totalCell;
}

// Other Calendar Functions
window.changeMonth = (delta) => {
    currentDisplayDate.setMonth(currentDisplayDate.getMonth() + delta);
    renderCalendar();
};

window.goToCurrentMonth = () => {
    const today = new Date();
    currentDisplayDate = new Date(today.getFullYear(), today.getMonth(), 1);
    renderCalendar();
};

// PnL Calculation Functions
const getCurrentPeriodPnL = (period) => {
    const now = new Date();
    let totalPnL = 0;
    
    let startOfPeriod = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let endOfPeriod = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (period === 'monthly') {
        startOfPeriod.setDate(1);
        endOfPeriod.setMonth(now.getMonth() + 1, 0);
    } else if (period === 'yearly') {
        startOfPeriod.setMonth(0, 1);
        endOfPeriod.setFullYear(now.getFullYear() + 1, 0, 0);
    } else if (period === 'weekly') {
        const day = startOfPeriod.getDay();
        startOfPeriod.setDate(startOfPeriod.getDate() - day);
        endOfPeriod = new Date(startOfPeriod);
        endOfPeriod.setDate(startOfPeriod.getDate() + 6);
    }
    
    startOfPeriod.setHours(0, 0, 0, 0);
    endOfPeriod.setHours(23, 59, 59, 999);

    trades.forEach(trade => {
        const tradeDate = new Date(trade.date + 'T00:00:00');
        
        if (tradeDate >= startOfPeriod && tradeDate <= endOfPeriod) {
            totalPnL += calculatePnL(trade.entryPrice, trade.exitPrice, trade.shares, trade.directPnL, trade.commission || 0);
        }
    });
    return totalPnL;
};

const aggregateDailyData = (tradesList) => {
    const dailyData = {};
    let totalMonthlyPnL = 0;
    
    tradesList.forEach(trade => {
        const tradeDate = new Date(trade.date + 'T00:00:00');
        
        if (tradeDate.getFullYear() === currentDisplayDate.getFullYear() && 
            tradeDate.getMonth() === currentDisplayDate.getMonth()) {
                
            const dateKey = trade.date;
            const pnl = calculatePnL(trade.entryPrice, trade.exitPrice, trade.shares, trade.directPnL, trade.commission || 0);
            totalMonthlyPnL += pnl;

            if (!dailyData[dateKey]) {
                dailyData[dateKey] = { totalPnL: 0, tradeCount: 0 };
            }
            
            dailyData[dateKey].totalPnL += pnl;
            dailyData[dateKey].tradeCount += 1;
        }
    });
    return { dailyData, totalMonthlyPnL };
};

function calculatePnL(entry, exit, shares, directPnL, commission = 0) {
    if (directPnL !== undefined && directPnL !== null) {
        return parseFloat(directPnL) - parseFloat(commission || 0);
    }
    return ((parseFloat(exit) - parseFloat(entry)) * parseInt(shares)) - parseFloat(commission || 0);
}

// Days Statistics Function
function updateDaysStatistics() {
    try {
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();
        
        const totalMonthDays = new Date(currentYear, currentMonth + 1, 0).getDate();
        
        let holidayDaysCount = 0;
        for (let day = 1; day <= totalMonthDays; day++) {
            const date = new Date(currentYear, currentMonth, day);
            const dayOfWeek = date.getDay();
            if (dayOfWeek === 0 || dayOfWeek === 6) {
                holidayDaysCount++;
            }
        }
        
        const tradingDaysSet = new Set();
        
        trades.forEach(trade => {
            const tradeDate = new Date(trade.date + 'T00:00:00');
            if (tradeDate.getMonth() === currentMonth && tradeDate.getFullYear() === currentYear) {
                tradingDaysSet.add(trade.date);
            }
        });
        
        const tradingDays = tradingDaysSet.size;
        
        // Calculate no trading days
        const noTradingDaysCount = noTradingDays.filter(date => {
            const dateObj = new Date(date + 'T00:00:00');
            return dateObj.getMonth() === currentMonth && dateObj.getFullYear() === currentYear;
        }).length;
        
        const today = new Date();
        let remainingTradingDays = 0;
        
        for (let day = today.getDate() + 1; day <= totalMonthDays; day++) {
            const date = new Date(currentYear, currentMonth, day);
            const dayOfWeek = date.getDay();
            if (dayOfWeek !== 0 && dayOfWeek !== 6) {
                remainingTradingDays++;
            }
        }
        
        const tradingDaysElement = document.getElementById('tradingDays');
        const noTradingDaysElement = document.getElementById('noTradingDays');
        const holidayDaysElement = document.getElementById('holidayDays');
        const remainingDaysElement = document.getElementById('remainingDays');
        const totalMonthDaysElement = document.getElementById('totalMonthDays');
        
        if (tradingDaysElement) tradingDaysElement.textContent = tradingDays;
        if (noTradingDaysElement) noTradingDaysElement.textContent = noTradingDaysCount;
        if (holidayDaysElement) holidayDaysElement.textContent = holidayDaysCount;
        if (remainingDaysElement) remainingDaysElement.textContent = remainingTradingDays;
        if (totalMonthDaysElement) totalMonthDaysElement.textContent = totalMonthDays;
        
    } catch (error) {
        console.log('Error in updateDaysStatistics:', error);
    }
}

// دالة Plan Summary التي كانت ناقصة
window.renderPlanSummary = function() {
    const planSummaryElement = document.getElementById('planSummary');
    const walletPlanSummaryElement = document.getElementById('walletPlanSummary');
    
    if (!planSummaryElement && !walletPlanSummaryElement) return;
    
    // استخدام الدوال الموجودة مسبقاً في calendar.js
    const currentMonthPnL = getCurrentPeriodPnL('monthly');
    const currentWeekPnL = getCurrentPeriodPnL('weekly');
    const currentYearPnL = getCurrentPeriodPnL('yearly');
    
    const planSummaryHTML = `
        <div class="plan-item general-capital">
            <h4>Current Capital</h4>
            <p>$${tradingPlan.capital.toFixed(2)}</p>
        </div>
        <div class="goals-container">
            <div class="period-summary-item ${tradingPlan.weeklyTarget > 0 ? '' : 'disabled-goal'}">
                <h4>Weekly Goal</h4>
                <div class="pnl-and-goal-row">
                    <p class="goal-pct">${tradingPlan.weeklyTarget}%</p>
                    <p>($${(tradingPlan.capital * (tradingPlan.weeklyTarget / 100)).toFixed(2)})</p>
                </div>
                <div class="progress-bar-container">
                    <div class="progress-bar" style="width: ${Math.min((currentWeekPnL / (tradingPlan.capital * (tradingPlan.weeklyTarget / 100))) * 100, 100)}%">
                        <div class="progress-text">${Math.min((currentWeekPnL / (tradingPlan.capital * (tradingPlan.weeklyTarget / 100))) * 100, 100).toFixed(1)}%</div>
                    </div>
                </div>
                <div class="achievement-status ${currentWeekPnL >= (tradingPlan.capital * (tradingPlan.weeklyTarget / 100)) ? 'achieved' : 'not-achieved'}">
                    ${tradingPlan.weeklyTarget > 0 ? 
                        (currentWeekPnL >= (tradingPlan.capital * (tradingPlan.weeklyTarget / 100)) ? 
                            '<i class="fas fa-check-circle"></i> Goal Achieved' : 
                            '<i class="fas fa-clock"></i> In Progress') : 
                        '<i class="fas fa-ban"></i> Not Set'}
                </div>
            </div>
            
            <div class="period-summary-item ${tradingPlan.monthlyTarget > 0 ? '' : 'disabled-goal'}">
                <h4>Monthly Goal</h4>
                <div class="pnl-and-goal-row">
                    <p class="goal-pct">${tradingPlan.monthlyTarget}%</p>
                    <p>($${(tradingPlan.capital * (tradingPlan.monthlyTarget / 100)).toFixed(2)})</p>
                </div>
                <div class="progress-bar-container">
                    <div class="progress-bar" style="width: ${Math.min((currentMonthPnL / (tradingPlan.capital * (tradingPlan.monthlyTarget / 100))) * 100, 100)}%">
                        <div class="progress-text">${Math.min((currentMonthPnL / (tradingPlan.capital * (tradingPlan.monthlyTarget / 100))) * 100, 100).toFixed(1)}%</div>
                    </div>
                </div>
                <div class="achievement-status ${currentMonthPnL >= (tradingPlan.capital * (tradingPlan.monthlyTarget / 100)) ? 'achieved' : 'not-achieved'}">
                    ${tradingPlan.monthlyTarget > 0 ? 
                        (currentMonthPnL >= (tradingPlan.capital * (tradingPlan.monthlyTarget / 100)) ? 
                            '<i class="fas fa-check-circle"></i> Goal Achieved' : 
                            '<i class="fas fa-clock"></i> In Progress') : 
                        '<i class="fas fa-ban"></i> Not Set'}
                </div>
            </div>
            
            <div class="period-summary-item ${tradingPlan.yearlyTarget > 0 ? '' : 'disabled-goal'}">
                <h4>Yearly Goal</h4>
                <div class="pnl-and-goal-row">
                    <p class="goal-pct">${tradingPlan.yearlyTarget}%</p>
                    <p>($${(tradingPlan.capital * (tradingPlan.yearlyTarget / 100)).toFixed(2)})</p>
                </div>
                <div class="progress-bar-container">
                    <div class="progress-bar" style="width: ${Math.min((currentYearPnL / (tradingPlan.capital * (tradingPlan.yearlyTarget / 100))) * 100, 100)}%">
                        <div class="progress-text">${Math.min((currentYearPnL / (tradingPlan.capital * (tradingPlan.yearlyTarget / 100))) * 100, 100).toFixed(1)}%</div>
                    </div>
                </div>
                <div class="achievement-status ${currentYearPnL >= (tradingPlan.capital * (tradingPlan.yearlyTarget / 100)) ? 'achieved' : 'not-achieved'}">
                    ${tradingPlan.yearlyTarget > 0 ? 
                        (currentYearPnL >= (tradingPlan.capital * (tradingPlan.yearlyTarget / 100)) ? 
                            '<i class="fas fa-check-circle"></i> Goal Achieved' : 
                            '<i class="fas fa-clock"></i> In Progress') : 
                        '<i class="fas fa-ban"></i> Not Set'}
                </div>
            </div>
        </div>
    `;
    
    if (planSummaryElement) {
        planSummaryElement.innerHTML = planSummaryHTML;
        planSummaryElement.style.display = 'block';
    }
    
    if (walletPlanSummaryElement) {
        walletPlanSummaryElement.innerHTML = planSummaryHTML;
    }
}