// js/strategy-analysis.js
// تحليل الاستراتيجيات وأدائها

function updateStrategyAnalysis() {
    try {
        const periodFilter = document.getElementById('strategyPeriodFilter').value;
        const strategyStats = analyzeStrategyPerformanceByPeriod(periodFilter);
        
        updateStrategySummary(strategyStats);
        updateStrategyPerformanceTable(strategyStats);
    } catch (error) {
        console.error('Error in updateStrategyAnalysis:', error);
    }
}

function analyzeStrategyPerformanceByPeriod(period = 'all') {
    const strategyStats = {};
    const filteredTrades = filterTradesByPeriod(period);
    
    filteredTrades.forEach(trade => {
        if (trade.symbol !== 'DIRECT_PNL' && trade.strategy) {
            const strategy = trade.strategy.trim() || 'Unknown';
            const pnl = calculatePnL(trade.entryPrice, trade.exitPrice, trade.shares, trade.directPnL, trade.commission || 0);
            
            if (!strategyStats[strategy]) {
                strategyStats[strategy] = {
                    name: strategy,
                    totalTrades: 0,
                    winningTrades: 0,
                    losingTrades: 0,
                    totalPnl: 0,
                    avgPnl: 0,
                    winRate: 0,
                    maxWin: -Infinity,
                    maxLoss: Infinity,
                    totalCommission: 0,
                    avgTradeDuration: 0,
                    totalDuration: 0
                };
            }
            
            const stats = strategyStats[strategy];
            stats.totalTrades++;
            stats.totalPnl += pnl;
            stats.totalCommission += (trade.commission || 0);
            
            if (pnl > 0) {
                stats.winningTrades++;
            } else if (pnl < 0) {
                stats.losingTrades++;
            }
            
            if (pnl > stats.maxWin) {
                stats.maxWin = pnl;
            }
            
            if (pnl < stats.maxLoss) {
                stats.maxLoss = pnl;
            }
            
            // حساب مدة الصفقة
            if (trade.tradeDuration) {
                stats.totalDuration += trade.tradeDuration;
            }
        }
    });
    
    // حساب المتوسطات ومعدلات الربح
    Object.keys(strategyStats).forEach(strategy => {
        const stats = strategyStats[strategy];
        stats.avgPnl = stats.totalTrades > 0 ? stats.totalPnl / stats.totalTrades : 0;
        stats.winRate = stats.totalTrades > 0 ? (stats.winningTrades / stats.totalTrades) * 100 : 0;
        stats.avgTradeDuration = stats.totalTrades > 0 ? stats.totalDuration / stats.totalTrades : 0;
        
        if (stats.maxWin === -Infinity) stats.maxWin = 0;
        if (stats.maxLoss === Infinity) stats.maxLoss = 0;
    });
    
    return strategyStats;
}

function filterTradesByPeriod(period) {
    const now = new Date();
    let startDate, endDate;
    
    switch(period) {
        case 'monthly':
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
            break;
        case 'quarterly':
            const quarter = Math.floor(now.getMonth() / 3);
            startDate = new Date(now.getFullYear(), quarter * 3, 1);
            endDate = new Date(now.getFullYear(), (quarter * 3) + 3, 0);
            break;
        case 'yearly':
            startDate = new Date(now.getFullYear(), 0, 1);
            endDate = new Date(now.getFullYear(), 11, 31);
            break;
        case 'all':
        default:
            return trades;
    }
    
    return trades.filter(trade => {
        const tradeDate = new Date(trade.date + 'T00:00:00');
        return tradeDate >= startDate && tradeDate <= endDate;
    });
}

function updateStrategySummary(strategyStats) {
    const strategies = Object.values(strategyStats);
    
    // إحصائيات موجزة
    document.getElementById('totalStrategiesCount').textContent = strategies.length;
    
    if (strategies.length > 0) {
        // أفضل استراتيجية (أعلى ربح إجمالي)
        const bestStrategy = strategies.reduce((best, current) => 
            current.totalPnl > best.totalPnl ? current : best
        );
        document.getElementById('bestStrategyName').textContent = `${bestStrategy.name} ($${bestStrategy.totalPnl.toFixed(2)})`;
        document.getElementById('bestStrategyName').className = 'profit';
        
        // أسوأ استراتيجية (أقل ربح إجمالي)
        const worstStrategy = strategies.reduce((worst, current) => 
            current.totalPnl < worst.totalPnl ? current : worst
        );
        document.getElementById('worstStrategyName').textContent = `${worstStrategy.name} ($${worstStrategy.totalPnl.toFixed(2)})`;
        document.getElementById('worstStrategyName').className = 'loss';
        
        // أكثر استراتيجية استخداماً
        const mostUsedStrategy = strategies.reduce((most, current) => 
            current.totalTrades > most.totalTrades ? current : most
        );
        document.getElementById('mostUsedStrategy').textContent = `${mostUsedStrategy.name} (${mostUsedStrategy.totalTrades} trades)`;
    } else {
        document.getElementById('bestStrategyName').textContent = '-';
        document.getElementById('worstStrategyName').textContent = '-';
        document.getElementById('mostUsedStrategy').textContent = '-';
    }
}

function updateStrategyPerformanceTable(strategyStats) {
    const tableContainer = document.getElementById('strategyPerformanceTable');
    if (!tableContainer) return;
    
    const strategies = Object.values(strategyStats);
    
    if (strategies.length === 0) {
        tableContainer.innerHTML = `
            <div style="text-align: center; padding: 40px; color: var(--text-secondary);">
                <i class="fas fa-chart-line" style="font-size: 3em; margin-bottom: 15px; opacity: 0.5;"></i>
                <p>No strategy data available</p>
                <p style="font-size: 0.9em; margin-top: 10px;">Start adding trades with strategies to see performance analysis</p>
            </div>
        `;
        return;
    }
    
    // ترتيب الاستراتيجيات حسب إجمالي الربح (تنازلياً)
    strategies.sort((a, b) => b.totalPnl - a.totalPnl);
    
    let tableHTML = `
        <div class="strategy-table-header" style="display: grid; grid-template-columns: 2fr 1fr 1fr 1fr 1fr 1fr 1fr 1fr; gap: 10px; padding: 10px; background-color: var(--bg-container); border-radius: 6px; margin-bottom: 10px; font-weight: bold; color: var(--color-highlight);">
            <span>Strategy</span>
            <span>Total Trades</span>
            <span>Win Rate</span>
            <span>Total P&L</span>
            <span>Avg P&L</span>
            <span>Max Win</span>
            <span>Max Loss</span>
            <span>Avg Duration</span>
        </div>
    `;
    
    strategies.forEach(strategy => {
        const winRateClass = strategy.winRate >= 50 ? 'profit' : strategy.winRate >= 30 ? '' : 'loss';
        const totalPnlClass = strategy.totalPnl >= 0 ? 'profit' : 'loss';
        const avgPnlClass = strategy.avgPnl >= 0 ? 'profit' : 'loss';
        const maxWinClass = 'profit';
        const maxLossClass = 'loss';
        
        tableHTML += `
            <div class="strategy-table-row" style="display: grid; grid-template-columns: 2fr 1fr 1fr 1fr 1fr 1fr 1fr 1fr; gap: 10px; padding: 12px 10px; border-bottom: 1px solid var(--border-cell); align-items: center; transition: background-color 0.2s;">
                <span style="font-weight: bold; color: var(--text-primary);">${strategy.name}</span>
                <span>${strategy.totalTrades}</span>
                <span class="${winRateClass}">${strategy.winRate.toFixed(1)}%</span>
                <span class="${totalPnlClass}">$${strategy.totalPnl.toFixed(2)}</span>
                <span class="${avgPnlClass}">$${strategy.avgPnl.toFixed(2)}</span>
                <span class="${maxWinClass}">$${strategy.maxWin.toFixed(2)}</span>
                <span class="${maxLossClass}">$${strategy.maxLoss.toFixed(2)}</span>
                <span>${strategy.avgTradeDuration ? strategy.avgTradeDuration.toFixed(0) + 'm' : 'N/A'}</span>
            </div>
        `;
    });
    
    // إضافة إجمالي جميع الاستراتيجيات
    const totals = {
        totalTrades: strategies.reduce((sum, s) => sum + s.totalTrades, 0),
        totalPnl: strategies.reduce((sum, s) => sum + s.totalPnl, 0),
        winningTrades: strategies.reduce((sum, s) => sum + s.winningTrades, 0),
        avgPnl: strategies.reduce((sum, s) => sum + s.avgPnl, 0) / strategies.length
    };
    const overallWinRate = totals.totalTrades > 0 ? (totals.winningTrades / totals.totalTrades) * 100 : 0;
    
    const totalPnlClass = totals.totalPnl >= 0 ? 'profit' : 'loss';
    const winRateClass = overallWinRate >= 50 ? 'profit' : overallWinRate >= 30 ? '' : 'loss';
    
    tableHTML += `
        <div class="strategy-table-totals" style="display: grid; grid-template-columns: 2fr 1fr 1fr 1fr 1fr 1fr 1fr 1fr; gap: 10px; padding: 15px 10px; background-color: var(--bg-container); border-radius: 6px; margin-top: 10px; font-weight: bold; border: 2px solid var(--color-highlight);">
            <span style="color: var(--color-highlight);">TOTAL</span>
            <span>${totals.totalTrades}</span>
            <span class="${winRateClass}">${overallWinRate.toFixed(1)}%</span>
            <span class="${totalPnlClass}">$${totals.totalPnl.toFixed(2)}</span>
            <span>$${totals.avgPnl.toFixed(2)}</span>
            <span>-</span>
            <span>-</span>
            <span>-</span>
        </div>
    `;
    
    tableContainer.innerHTML = tableHTML;
    
    // إضافة تأثير hover للصفوف
    const rows = tableContainer.querySelectorAll('.strategy-table-row');
    rows.forEach(row => {
        row.addEventListener('mouseenter', function() {
            this.style.backgroundColor = 'var(--bg-cell-hover)';
        });
        row.addEventListener('mouseleave', function() {
            this.style.backgroundColor = '';
        });
    });
}

function exportStrategyAnalysis() {
    try {
        // التحقق من وجود مكتبة XLSX
        if (typeof XLSX === 'undefined') {
            alert('XLSX library not loaded. Please check your internet connection.');
            return;
        }
        
        const periodFilter = document.getElementById('strategyPeriodFilter').value;
        const strategyStats = analyzeStrategyPerformanceByPeriod(periodFilter);
        const strategies = Object.values(strategyStats);
        
        if (strategies.length === 0) {
            alert('No strategy data available to export');
            return;
        }
        
        // ترتيب الاستراتيجيات حسب إجمالي الربح
        strategies.sort((a, b) => b.totalPnl - a.totalPnl);
        
        // تحضير البيانات للتصدير
        const exportData = strategies.map(strategy => ({
            'Strategy Name': strategy.name,
            'Total Trades': strategy.totalTrades,
            'Winning Trades': strategy.winningTrades,
            'Losing Trades': strategy.losingTrades,
            'Win Rate (%)': strategy.winRate.toFixed(2),
            'Total P&L ($)': strategy.totalPnl.toFixed(2),
            'Average P&L ($)': strategy.avgPnl.toFixed(2),
            'Max Win ($)': strategy.maxWin.toFixed(2),
            'Max Loss ($)': strategy.maxLoss.toFixed(2),
            'Average Duration (min)': strategy.avgTradeDuration ? strategy.avgTradeDuration.toFixed(0) : 'N/A',
            'Total Commission ($)': strategy.totalCommission.toFixed(2)
        }));
        
        // إنشاء ورقة عمل Excel
        const ws = XLSX.utils.json_to_sheet(exportData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Strategy Analysis');
        
        // إضافة تاريخ الفلتر في اسم الملف
        const periodLabel = getPeriodLabel(periodFilter);
        const fileName = `Strategy_Analysis_${periodLabel}_${new Date().toISOString().split('T')[0]}.xlsx`;
        
        // حفظ الملف
        XLSX.writeFile(wb, fileName);
        
        // إشعار بنجاح التصدير
        alert(`Strategy analysis exported successfully!\nFile: ${fileName}`);
    } catch (error) {
        console.error('Error exporting strategy analysis:', error);
        alert('Error exporting strategy analysis. Please try again.');
    }
}

function getPeriodLabel(period) {
    switch(period) {
        case 'monthly': return 'ThisMonth';
        case 'quarterly': return 'ThisQuarter';
        case 'yearly': return 'ThisYear';
        case 'all': return 'AllTime';
        default: return 'AllTime';
    }
}

// دالة مساعدة للحصول على تحليل الاستراتيجيات للاستخدام في أجزاء أخرى من التطبيق
function getStrategyPerformanceSummary() {
    const strategyStats = analyzeStrategyPerformanceByPeriod('all');
    const strategies = Object.values(strategyStats);
    
    if (strategies.length === 0) {
        return null;
    }
    
    const summary = {
        totalStrategies: strategies.length,
        bestStrategy: strategies.reduce((best, current) => current.totalPnl > best.totalPnl ? current : best),
        worstStrategy: strategies.reduce((worst, current) => current.totalPnl < worst.totalPnl ? current : worst),
        mostUsedStrategy: strategies.reduce((most, current) => current.totalTrades > most.totalTrades ? current : most),
        overallStats: {
            totalTrades: strategies.reduce((sum, s) => sum + s.totalTrades, 0),
            totalPnl: strategies.reduce((sum, s) => sum + s.totalPnl, 0),
            winningTrades: strategies.reduce((sum, s) => sum + s.winningTrades, 0)
        }
    };
    
    summary.overallStats.winRate = summary.overallStats.totalTrades > 0 ? 
        (summary.overallStats.winningTrades / summary.overallStats.totalTrades) * 100 : 0;
    
    return summary;
}

// تهيئة تحليل الاستراتيجيات عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', function() {
    // تأكد من تهيئة تحليل الاستراتيجيات عند فتح النافذة
    const strategyTab = document.querySelector('.analysis-tab[onclick="switchAnalysisTab(\'strategyAnalysis\')"]');
    if (strategyTab) {
        strategyTab.addEventListener('click', function() {
            setTimeout(updateStrategyAnalysis, 100);
        });
    }
});