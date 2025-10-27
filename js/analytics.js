// js/analytics.js
let analyticsChart = null;

function initializeAnalytics() {
    updateAnalyticsChart();
}

function updateAnalyticsChart() {
    const period = document.getElementById('analyticsPeriod');
    const metric = document.getElementById('analyticsMetric');
    
    if (!period || !metric) return;
    
    // Destroy old chart if exists
    if (analyticsChart) {
        analyticsChart.destroy();
        analyticsChart = null;
    }
    
    const data = calculateAnalyticsData(period.value, metric.value);
    const ctx = document.getElementById('analyticsChart');
    if (!ctx) return;
    
    // ⚡ تحقق من وجود بيانات
    if (data.labels.length === 0 || data.values.length === 0) {
        console.log('No data available for chart');
        return;
    }
    
    analyticsChart = new Chart(ctx.getContext('2d'), {
        type: 'line',
        data: {
            labels: data.labels,
            datasets: [{
                label: getMetricLabel(metric.value),
                data: data.values,
                borderColor: function(context) {
                    const value = context.dataset.data[context.dataIndex];
                    if (metric.value === 'pnl') {
                        return value >= 0 ? '#4CAF50' : '#F44336';
                    } else {
                        return '#00BCD4';
                    }
                },
                backgroundColor: function(context) {
                    const value = context.dataset.data[context.dataIndex];
                    if (metric.value === 'pnl') {
                        return value >= 0 ? 'rgba(76, 175, 80, 0.1)' : 'rgba(244, 67, 54, 0.1)';
                    } else {
                        return 'rgba(0, 188, 212, 0.1)';
                    }
                },
                pointBackgroundColor: function(context) {
                    const value = context.dataset.data[context.dataIndex];
                    if (metric.value === 'pnl') {
                        return value >= 0 ? '#4CAF50' : '#F44336';
                    } else {
                        return '#00BCD4';
                    }
                },
                pointBorderColor: 'white',
                pointBorderWidth: 2,
                pointRadius: 4,
                pointHoverRadius: 6,
                borderWidth: 2,
                fill: true,
                tension: 0.1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            if (metric.value === 'pnl') {
                                return '$' + value.toFixed(2);
                            } else if (metric.value === 'winRate') {
                                return value + '%';
                            } else {
                                return value;
                            }
                        }
                    }
                }
            },
            plugins: {
                legend: {
                    display: true,
                    position: 'top'
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const value = context.parsed.y;
                            if (metric.value === 'pnl') {
                                const profitLoss = value >= 0 ? 'Profit' : 'Loss';
                                const symbol = value >= 0 ? '✅' : '❌';
                                return `${symbol} ${profitLoss}: $${Math.abs(value).toFixed(2)}`;
                            } else if (metric.value === 'winRate') {
                                return `Win Rate: ${value.toFixed(1)}%`;
                            } else if (metric.value === 'trades') {
                                return `Trades: ${value}`;
                            } else {
                                return `Days: ${value}`;
                            }
                        }
                    }
                }
            }
        }
    });
    
    updateAnalyticsSummary();
}

function getMetricLabel(metric) {
    switch(metric) {
        case 'pnl': return 'Profit & Loss';
        case 'trades': return 'Number of Trades';
        case 'winRate': return 'Win Rate (%)';
        case 'days': return 'Trading Days';
        default: return 'Data';
    }
}

function calculateAnalyticsData(period, metric) {
    const now = new Date();
    const labels = [];
    const values = [];
    
    let periodsCount = 0;
    
    switch(period) {
        case 'weekly':
            periodsCount = 8;
            break;
        case 'monthly':
            periodsCount = 12;
            break;
        case 'quarterly':
            periodsCount = 4;
            break;
        case 'yearly':
            periodsCount = 5;
            break;
        case 'daily':
            // عدد أيام الشهر الحالي
            const now = new Date();
            periodsCount = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
            break;
    }
    
    for (let i = 0; i < periodsCount; i++) {
        const periodData = getPeriodData(period, i, metric);
        labels.push(periodData.label);
        values.push(periodData.value);
    }
    
    return { labels, values };
}

function getPeriodData(period, offset, metric) {
    const now = new Date();
    let startDate, endDate, label;
    
    switch(period) {
        case 'weekly':
            startDate = new Date(now);
            startDate.setDate(now.getDate() - offset * 7);
            startDate.setDate(startDate.getDate() - startDate.getDay());
            endDate = new Date(startDate);
            endDate.setDate(startDate.getDate() + 6);
            label = startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            break;
        case 'monthly':
            startDate = new Date(now.getFullYear(), now.getMonth() - offset, 1);
            endDate = new Date(now.getFullYear(), now.getMonth() - offset + 1, 0);
            label = startDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
            break;
        case 'quarterly':
            const quarterStartMonth = Math.floor((now.getMonth() - offset * 3) / 3) * 3;
            startDate = new Date(now.getFullYear(), quarterStartMonth, 1);
            endDate = new Date(now.getFullYear(), quarterStartMonth + 3, 0);
            const quarter = Math.floor(quarterStartMonth / 3) + 1;
            label = `Q${quarter} ${startDate.getFullYear()}`;
            break;
        case 'yearly':
            startDate = new Date(now.getFullYear() - offset, 0, 1);
            endDate = new Date(now.getFullYear() - offset, 11, 31);
            label = startDate.getFullYear().toString();
            break;
        case 'daily':
            // عرض أيام الشهر الحالي فقط
            const currentMonth = now.getMonth();
            const currentYear = now.getFullYear();
            const daysInCurrentMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
            
            // تأكد أننا لا نتجاوز أيام الشهر
            if (offset >= daysInCurrentMonth) {
                return { label: '', value: 0 };
            }
            
            startDate = new Date(currentYear, currentMonth, offset + 1);
            endDate = new Date(currentYear, currentMonth, offset + 1);
            label = startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            break;
    }
    
    let value = 0;
    let totalTrades = 0;
    let winningTrades = 0;
    let tradingDays = 0;
    
    const filteredTrades = trades.filter(trade => {
        const tradeDate = new Date(trade.date + 'T00:00:00');
        return tradeDate >= startDate && tradeDate <= endDate;
    });
    
    switch(metric) {
        case 'pnl':
            filteredTrades.forEach(trade => {
                const pnl = calculatePnL(trade.entryPrice, trade.exitPrice, trade.shares, trade.directPnL, trade.commission || 0);
                value += pnl;
            });
            break;
        case 'trades':
            value = filteredTrades.length;
            break;
        case 'winRate':
            filteredTrades.forEach(trade => {
                const pnl = calculatePnL(trade.entryPrice, trade.exitPrice, trade.shares, trade.directPnL, trade.commission || 0);
                if (pnl > 0) winningTrades++;
            });
            value = filteredTrades.length > 0 ? (winningTrades / filteredTrades.length) * 100 : 0;
            break;
        case 'days':
            // Calculate trading days
            const tradingDaysSet = new Set();
            filteredTrades.forEach(trade => {
                tradingDaysSet.add(trade.date);
            });
            value = tradingDaysSet.size;
            break;
    }
    
    return { label, value };
}

function updateAnalyticsSummary() {
    let totalProfit = 0;
    let totalLoss = 0;
    let winningTrades = 0;
    let totalTrades = trades.length;
    
    trades.forEach(trade => {
        const pnl = calculatePnL(trade.entryPrice, trade.exitPrice, trade.shares, trade.directPnL, trade.commission || 0);
        if (pnl > 0) {
            totalProfit += pnl;
            winningTrades++;
        } else {
            totalLoss += Math.abs(pnl);
        }
    });
    
    const netPnl = totalProfit - totalLoss;
    const winRate = totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0;
    
    const totalProfitElement = document.getElementById('totalProfit');
    const totalLossElement = document.getElementById('totalLoss');
    const netPnlElement = document.getElementById('netPnl');
    const winRateElement = document.getElementById('winRate');
    
    if (totalProfitElement) totalProfitElement.textContent = '$' + totalProfit.toFixed(2);
    if (totalLossElement) totalLossElement.textContent = '$' + totalLoss.toFixed(2);
    if (netPnlElement) {
        netPnlElement.textContent = '$' + netPnl.toFixed(2);
        netPnlElement.className = netPnl >= 0 ? 'profit' : 'loss';
    }
    if (winRateElement) winRateElement.textContent = winRate.toFixed(1) + '%';
}

// Time Analysis Functions
function calculateTradeDuration(entryDateTime, exitDateTime) {
    if (!entryDateTime || !exitDateTime) return 30;
    try {
        const entry = new Date(entryDateTime);
        const exit = new Date(exitDateTime);
        return Math.round((exit - entry) / (1000 * 60)); // Duration in minutes
    } catch (error) {
        return 30;
    }
}

// UPDATED: Calculate trading session - FIXED VERSION
function calculateTradingSession(entryDateTime) {
    if (!entryDateTime) return 'INTRADAY';
    
    try {
        const entry = new Date(entryDateTime);
        const hour = entry.getHours();
        const minutes = entry.getMinutes();
        const totalMinutes = hour * 60 + minutes;
        
        // PRE-MARKET: 4:00 AM - 9:30 AM (04:00 - 09:30)
        if (totalMinutes >= (4 * 60) && totalMinutes < (9 * 60 + 30)) {
            return 'PRE_MARKET';
        }
        // INTRADAY: 9:30 AM - 4:00 PM (09:30 - 16:00)
        else if (totalMinutes >= (9 * 60 + 30) && totalMinutes < (16 * 60)) {
            return 'INTRADAY';
        }
        // AFTER-HOUR: 4:00 PM - 8:00 PM (16:00 - 20:00)
        else if (totalMinutes >= (16 * 60) && totalMinutes < (20 * 60)) {
            return 'AFTER_HOUR';
        }
        // PRE-MARKET (overnight): 8:00 PM - 4:00 AM (20:00 - 04:00)
        else {
            return 'PRE_MARKET';
        }
    } catch (error) {
        return 'INTRADAY';
    }
}

function determineTimeCategory(entryDateTime) {
    if (!entryDateTime) return 'INTRADAY';
    try {
        const entry = new Date(entryDateTime);
        const hour = entry.getHours();
        
        if (hour >= 6 && hour < 12) return 'MORNING';
        if (hour >= 12 && hour < 18) return 'AFTERNOON';
        return 'EVENING';
    } catch (error) {
        return 'INTRADAY';
    }
}

function analyzeWinningTrades() {
    const winningTrades = trades.filter(trade => {
        const pnl = calculatePnL(trade.entryPrice, trade.exitPrice, trade.shares, trade.directPnL, trade.commission || 0);
        return pnl > 0;
    });
    
    const losingTrades = trades.filter(trade => {
        const pnl = calculatePnL(trade.entryPrice, trade.exitPrice, trade.shares, trade.directPnL, trade.commission || 0);
        return pnl < 0;
    });
    
    return { winningTrades, losingTrades };
}

function analyzeSessionPerformance() {
    const sessions = {
        'PRE_MARKET': { trades: [], totalPnl: 0, winCount: 0 },
        'INTRADAY': { trades: [], totalPnl: 0, winCount: 0 },
        'AFTER_HOUR': { trades: [], totalPnl: 0, winCount: 0 }
    };
    
    trades.forEach(trade => {
        // Use the automatically calculated session if available, otherwise calculate it
        const session = trade.tradingSession || calculateTradingSession(trade.entryDateTime);
        const pnl = calculatePnL(trade.entryPrice, trade.exitPrice, trade.shares, trade.directPnL, trade.commission || 0);
        
        if (sessions[session]) {
            sessions[session].trades.push(trade);
            sessions[session].totalPnl += pnl;
            if (pnl > 0) sessions[session].winCount++;
        }
    });
    
    return sessions;
}

function analyzeTimePerformance() {
    const timeCategories = {
        'MORNING': { trades: [], totalPnl: 0, winCount: 0 },
        'AFTERNOON': { trades: [], totalPnl: 0, winCount: 0 },
        'EVENING': { trades: [], totalPnl: 0, winCount: 0 }
    };
    
    trades.forEach(trade => {
        if (trade.entryDateTime) {
            const timeCategory = determineTimeCategory(trade.entryDateTime);
            const pnl = calculatePnL(trade.entryPrice, trade.exitPrice, trade.shares, trade.directPnL, trade.commission || 0);
            if (timeCategories[timeCategory]) {
                timeCategories[timeCategory].trades.push(trade);
                timeCategories[timeCategory].totalPnl += pnl;
                if (pnl > 0) timeCategories[timeCategory].winCount++;
            }
        }
    });
    
    return timeCategories;
}

// دالة تحليل الاستراتيجيات الجديدة
function analyzeStrategyPerformance() {
    const strategyStats = {};
    
    trades.forEach(trade => {
        if (trade.symbol !== 'DIRECT_PNL') { // استبعاد صفقات PnL المباشرة
            const strategy = trade.strategy || 'Unknown';
            const pnl = calculatePnL(trade.entryPrice, trade.exitPrice, trade.shares, trade.directPnL, trade.commission || 0);
            
            if (!strategyStats[strategy]) {
                strategyStats[strategy] = {
                    name: strategy,
                    totalTrades: 0,
                    winningTrades: 0,
                    totalPnl: 0,
                    avgPnl: 0,
                    winRate: 0,
                    maxWin: -Infinity,
                    maxLoss: Infinity
                };
            }
            
            strategyStats[strategy].totalTrades++;
            strategyStats[strategy].totalPnl += pnl;
            
            if (pnl > 0) {
                strategyStats[strategy].winningTrades++;
            }
            
            if (pnl > strategyStats[strategy].maxWin) {
                strategyStats[strategy].maxWin = pnl;
            }
            
            if (pnl < strategyStats[strategy].maxLoss) {
                strategyStats[strategy].maxLoss = pnl;
            }
        }
    });
    
    // حساب المتوسطات ومعدلات الربح
    Object.keys(strategyStats).forEach(strategy => {
        const stats = strategyStats[strategy];
        stats.avgPnl = stats.totalTrades > 0 ? stats.totalPnl / stats.totalTrades : 0;
        stats.winRate = stats.totalTrades > 0 ? (stats.winningTrades / stats.totalTrades) * 100 : 0;
        
        if (stats.maxWin === -Infinity) stats.maxWin = 0;
        if (stats.maxLoss === Infinity) stats.maxLoss = 0;
    });
    
    return strategyStats;
}

function updateTimeAnalysis() {
    try {
        const { winningTrades, losingTrades } = analyzeWinningTrades();
        const sessions = analyzeSessionPerformance();
        const timeCategories = analyzeTimePerformance();
        
        // Update winning trades statistics
        document.getElementById('winningTradesCount').textContent = winningTrades.length;
        document.getElementById('winningTradesPnl').textContent = '$' + winningTrades.reduce((sum, trade) => 
            sum + calculatePnL(trade.entryPrice, trade.exitPrice, trade.shares, trade.directPnL, trade.commission || 0), 0).toFixed(2);
        document.getElementById('avgWinPnl').textContent = '$' + (winningTrades.length ? 
            (winningTrades.reduce((sum, trade) => sum + calculatePnL(trade.entryPrice, trade.exitPrice, trade.shares, trade.directPnL, trade.commission || 0), 0) / winningTrades.length).toFixed(2) : '0.00');
        document.getElementById('maxWinPnl').textContent = '$' + (winningTrades.length ? 
            Math.max(...winningTrades.map(trade => calculatePnL(trade.entryPrice, trade.exitPrice, trade.shares, trade.directPnL, trade.commission || 0))).toFixed(2) : '0.00');
        
        // Update losing trades statistics
        document.getElementById('losingTradesCount').textContent = losingTrades.length;
        document.getElementById('losingTradesPnl').textContent = '$' + losingTrades.reduce((sum, trade) => 
            sum + calculatePnL(trade.entryPrice, trade.exitPrice, trade.shares, trade.directPnL, trade.commission || 0), 0).toFixed(2);
        document.getElementById('avgLossPnl').textContent = '$' + (losingTrades.length ? 
            (losingTrades.reduce((sum, trade) => sum + calculatePnL(trade.entryPrice, trade.exitPrice, trade.shares, trade.directPnL, trade.commission || 0), 0) / losingTrades.length).toFixed(2) : '0.00');
        document.getElementById('maxLossPnl').textContent = '$' + (losingTrades.length ? 
            Math.min(...losingTrades.map(trade => calculatePnL(trade.entryPrice, trade.exitPrice, trade.shares, trade.directPnL, trade.commission || 0))).toFixed(2) : '0.00');
        
        // Update session statistics
        Object.keys(sessions).forEach(session => {
            const sessionData = sessions[session];
            const elementId = session.toLowerCase().replace('_', '');
            const element = document.getElementById(elementId + 'Trades');
            if (element) {
                element.textContent = sessionData.trades.length;
                document.getElementById(elementId + 'Pnl').textContent = '$' + sessionData.totalPnl.toFixed(2);
                document.getElementById(elementId + 'WinRate').textContent = sessionData.trades.length ? 
                    ((sessionData.winCount / sessionData.trades.length) * 100).toFixed(1) + '%' : '0%';
                document.getElementById(elementId + 'AvgTime').textContent = sessionData.trades.length ? 
                    (sessionData.trades.reduce((sum, trade) => sum + (trade.tradeDuration || 0), 0) / sessionData.trades.length).toFixed(0) + 'm' : '0m';
            }
        });
        
        // Update time statistics
        Object.keys(timeCategories).forEach(timeCat => {
            const timeData = timeCategories[timeCat];
            const element = document.getElementById(timeCat.toLowerCase() + 'Trades');
            if (element) {
                element.textContent = timeData.trades.length;
                document.getElementById(timeCat.toLowerCase() + 'Pnl').textContent = '$' + timeData.totalPnl.toFixed(2);
                document.getElementById(timeCat.toLowerCase() + 'WinRate').textContent = timeData.trades.length ? 
                    ((timeData.winCount / timeData.trades.length) * 100).toFixed(1) + '%' : '0%';
            }
        });
    } catch (error) {
        console.error('Error in updateTimeAnalysis:', error);
    }
}

window.switchAnalysisTab = function(tabName) {
    document.querySelectorAll('.analysis-content').forEach(content => {
        content.classList.remove('active');
    });
    
    document.querySelectorAll('.analysis-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    
    document.getElementById(tabName).classList.add('active');
    
    // Activate the selected tab
    event.target.classList.add('active');
    
    // إذا كان التبويب المختار هو Strategy Analysis، قم بتحديث البيانات
    if (tabName === 'strategyAnalysis') {
        updateStrategyAnalysis();
    }
    // إذا كان التبويب المختار هو Trades History، قم بتحديث البيانات
    if (tabName === 'tradesHistory') {
        loadTradesHistory();
    }
};