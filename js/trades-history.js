// js/trades-history.js
// إدارة وعرض تاريخ الصفقات مع إمكانيات البحث والفلترة

let filteredTrades = [];
let currentSearchTerm = '';
let currentDateFrom = '';
let currentDateTo = '';

function loadTradesHistory() {
    try {
        // إعادة تعيين الفلاتر
        currentSearchTerm = '';
        currentDateFrom = '';
        currentDateTo = '';
        
        // تعيين تاريخ البداية والنهاية الافتراضي
        const now = new Date();
        const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        
        const dateFromInput = document.getElementById('tradesDateFrom');
        const dateToInput = document.getElementById('tradesDateTo');
        
        if (dateFromInput) dateFromInput.value = firstDayOfMonth.toISOString().split('T')[0];
        if (dateToInput) dateToInput.value = lastDayOfMonth.toISOString().split('T')[0];
        
        currentDateFrom = firstDayOfMonth.toISOString().split('T')[0];
        currentDateTo = lastDayOfMonth.toISOString().split('T')[0];
        
        // تطبيق الفلترة
        filterTradesHistory();
    } catch (error) {
        console.error('Error in loadTradesHistory:', error);
    }
}

function filterTradesHistory() {
    try {
        const searchInput = document.getElementById('tradesSearch');
        const dateFromInput = document.getElementById('tradesDateFrom');
        const dateToInput = document.getElementById('tradesDateTo');
        
        currentSearchTerm = searchInput ? searchInput.value.toLowerCase().trim() : '';
        currentDateFrom = dateFromInput ? dateFromInput.value : '';
        currentDateTo = dateToInput ? dateToInput.value : '';
        
        // تصفية الصفقات
        filteredTrades = trades.filter(trade => {
            // فلترة حسب البحث
            const matchesSearch = currentSearchTerm === '' || 
                                trade.symbol.toLowerCase().includes(currentSearchTerm) ||
                                (trade.strategy && trade.strategy.toLowerCase().includes(currentSearchTerm)) ||
                                (trade.notes && trade.notes.toLowerCase().includes(currentSearchTerm));
            
            // فلترة حسب التاريخ
            let matchesDate = true;
            if (currentDateFrom && currentDateTo) {
                const tradeDate = new Date(trade.date + 'T00:00:00');
                const fromDate = new Date(currentDateFrom + 'T00:00:00');
                const toDate = new Date(currentDateTo + 'T23:59:59');
                matchesDate = tradeDate >= fromDate && tradeDate <= toDate;
            }
            
            return matchesSearch && matchesDate;
        });
        
        // تحديث الإحصائيات والجدول
        updateTradesHistoryStats();
        updateTradesHistoryTable();
    } catch (error) {
        console.error('Error in filterTradesHistory:', error);
    }
}

function clearTradesHistoryFilters() {
    const searchInput = document.getElementById('tradesSearch');
    const dateFromInput = document.getElementById('tradesDateFrom');
    const dateToInput = document.getElementById('tradesDateTo');
    
    if (searchInput) searchInput.value = '';
    
    // تعيين تواريخ افتراضية (آخر 30 يوم)
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - (30 * 24 * 60 * 60 * 1000));
    
    if (dateFromInput) dateFromInput.value = thirtyDaysAgo.toISOString().split('T')[0];
    if (dateToInput) dateToInput.value = now.toISOString().split('T')[0];
    
    // إعادة التصفية
    filterTradesHistory();
}

function updateTradesHistoryStats() {
    try {
        const totalTradesCount = trades.length;
        const filteredTradesCount = filteredTrades.length;
        
        // حساب إجمالي الربح والخسارة
        let totalPnl = 0;
        let winningTrades = 0;
        
        filteredTrades.forEach(trade => {
            const pnl = calculatePnL(trade.entryPrice, trade.exitPrice, trade.shares, trade.directPnL, trade.commission || 0);
            totalPnl += pnl;
            if (pnl > 0) winningTrades++;
        });
        
        const winRate = filteredTradesCount > 0 ? (winningTrades / filteredTradesCount) * 100 : 0;
        
        // تحديث العناصر
        document.getElementById('totalTradesCount').textContent = totalTradesCount;
        document.getElementById('filteredTradesCount').textContent = filteredTradesCount;
        
        const totalPnlElement = document.getElementById('totalTradesPnl');
        if (totalPnlElement) {
            totalPnlElement.textContent = '$' + totalPnl.toFixed(2);
            totalPnlElement.className = totalPnl >= 0 ? 'profit' : 'loss';
        }
        
        document.getElementById('tradesHistoryWinRate').textContent = winRate.toFixed(1) + '%';
        
    } catch (error) {
        console.error('Error in updateTradesHistoryStats:', error);
    }
}

function updateTradesHistoryTable() {
    const tableContainer = document.getElementById('tradesHistoryTable');
    if (!tableContainer) return;
    
    if (filteredTrades.length === 0) {
        tableContainer.innerHTML = `
            <div style="text-align: center; padding: 40px; color: var(--text-secondary);">
                <i class="fas fa-search" style="font-size: 3em; margin-bottom: 15px; opacity: 0.5;"></i>
                <p>No trades found</p>
                <p style="font-size: 0.9em; margin-top: 10px;">
                    ${currentSearchTerm || currentDateFrom || currentDateTo ? 
                      'Try adjusting your search filters' : 
                      'Start adding trades to see your trading history'}
                </p>
            </div>
        `;
        return;
    }
    
    // ترتيب الصفقات حسب التاريخ (الأحدث أولاً)
    const sortedTrades = [...filteredTrades].sort((a, b) => {
        return new Date(b.date + 'T00:00:00') - new Date(a.date + 'T00:00:00');
    });
    
    let tableHTML = `
        <div class="trades-table-header" style="display: grid; grid-template-columns: 1fr 1fr 1fr 1fr 1fr 1fr 1fr 1fr 1fr 1fr; gap: 8px; padding: 12px 8px; background-color: var(--bg-container); border-radius: 6px; margin-bottom: 8px; font-weight: bold; color: var(--color-highlight); font-size: 0.9em;">
            <span>Date</span>
            <span>Symbol</span>
            <span>Strategy</span>
            <span>Entry</span>
            <span>Exit</span>
            <span>Shares</span>
            <span>Commission</span>
            <span>P&L</span>
            <span>Broker</span>
            <span>Account</span>
        </div>
        <div style="max-height: 400px; overflow-y: auto;">
    `;
    
    sortedTrades.forEach(trade => {
        const isSimple = trade.symbol === 'DIRECT_PNL';
        const pnl = calculatePnL(trade.entryPrice, trade.exitPrice, trade.shares, trade.directPnL, trade.commission || 0);
        const pnlClass = pnl >= 0 ? 'profit' : 'loss';
        
        // تنسيق التاريخ
        const tradeDate = new Date(trade.date + 'T00:00:00');
        const formattedDate = tradeDate.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric' 
        });
        
        tableHTML += `
            <div class="trades-table-row" style="display: grid; grid-template-columns: 1fr 1fr 1fr 1fr 1fr 1fr 1fr 1fr 1fr 1fr; gap: 8px; padding: 10px 8px; border-bottom: 1px solid var(--border-cell); align-items: center; font-size: 0.85em; transition: background-color 0.2s; cursor: pointer;" 
                 onclick="viewTradeDetails('${trade.id}')"
                 onmouseover="this.style.backgroundColor='var(--bg-cell-hover)'"
                 onmouseout="this.style.backgroundColor=''">
                <span>${formattedDate}</span>
                <span style="font-weight: bold;">${isSimple ? 'DIRECT PnL' : trade.symbol}</span>
                <span>${trade.strategy || '-'}</span>
                <span>${isSimple ? 'N/A' : '$' + trade.entryPrice.toFixed(2)}</span>
                <span>${isSimple ? 'N/A' : '$' + trade.exitPrice.toFixed(2)}</span>
                <span>${isSimple ? 'N/A' : trade.shares}</span>
                <span>${isSimple ? 'N/A' : '$' + (trade.commission || 0).toFixed(2)}</span>
                <span class="${pnlClass}" style="font-weight: bold;">$${pnl.toFixed(2)}</span>
                <span>${trade.broker || '-'}</span>
                <span>${trade.accountType || 'Demo'}</span>
            </div>
        `;
    });
    
    tableHTML += `</div>`;
    
    tableContainer.innerHTML = tableHTML;
}

function viewTradeDetails(tradeId) {
    try {
        const trade = trades.find(t => t.id === tradeId);
        if (!trade) return;
        
        const isSimple = trade.symbol === 'DIRECT_PNL';
        const pnl = calculatePnL(trade.entryPrice, trade.exitPrice, trade.shares, trade.directPnL, trade.commission || 0);
        
        // إنشاء نافذة تفاصيل الصفقة
        const detailsModal = document.createElement('div');
        detailsModal.className = 'modal';
        detailsModal.id = 'tradeDetailsModal';
        detailsModal.style.display = 'flex';
        
        let detailsHTML = `
            <div class="modal-content" style="max-width: 600px; max-height: 80vh; overflow-y: auto;">
                <span class="close-btn" onclick="closeTradeDetailsModal()">&times;</span>
                <h2 style="color: var(--color-highlight); margin-bottom: 20px; text-align: center;">
                    <i class="fas fa-info-circle"></i> Trade Details
                </h2>
                
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 20px;">
                    <div class="detail-item">
                        <strong>Date:</strong> ${new Date(trade.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </div>
                    <div class="detail-item">
                        <strong>Symbol:</strong> ${isSimple ? 'DIRECT PnL' : trade.symbol}
                    </div>
                </div>
        `;
        
        if (!isSimple) {
            detailsHTML += `
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 20px;">
                    <div class="detail-item">
                        <strong>Entry Price:</strong> $${trade.entryPrice.toFixed(2)}
                    </div>
                    <div class="detail-item">
                        <strong>Exit Price:</strong> $${trade.exitPrice.toFixed(2)}
                    </div>
                    <div class="detail-item">
                        <strong>Shares:</strong> ${trade.shares}
                    </div>
                    <div class="detail-item">
                        <strong>Commission:</strong> $${(trade.commission || 0).toFixed(2)}
                    </div>
                </div>
            `;
        }
        
        // إضافة الحقول الجديدة
        detailsHTML += `
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 20px;">
                <div class="detail-item">
                    <strong>Strategy:</strong> ${trade.strategy || 'Not specified'}
                </div>
                <div class="detail-item">
                    <strong>Float:</strong> ${trade.float || 'Not specified'}
                </div>
                <div class="detail-item">
                    <strong>Market Cap:</strong> ${trade.marketCap || 'Not specified'}
                </div>
                <div class="detail-item">
                    <strong>Broker:</strong> ${trade.broker || 'Not specified'}
                </div>
                <div class="detail-item">
                    <strong>Account Type:</strong> ${trade.accountType || 'Demo'}
                </div>
            </div>
        `;
        
        // معلومات التوقيت
        if (trade.entryDateTime || trade.exitDateTime) {
            detailsHTML += `
                <div style="margin-bottom: 20px;">
                    <h4 style="color: var(--color-highlight); margin-bottom: 10px;">Timing Information</h4>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
                        ${trade.entryDateTime ? `<div class="detail-item"><strong>Entry Time:</strong> ${formatDateTime(trade.entryDateTime)}</div>` : ''}
                        ${trade.exitDateTime ? `<div class="detail-item"><strong>Exit Time:</strong> ${formatDateTime(trade.exitDateTime)}</div>` : ''}
                        ${trade.tradingSession ? `<div class="detail-item"><strong>Session:</strong> ${formatTradingSession(trade.tradingSession)}</div>` : ''}
                        ${trade.tradeDuration ? `<div class="detail-item"><strong>Duration:</strong> ${trade.tradeDuration} minutes</div>` : ''}
                    </div>
                </div>
            `;
        }
        
        // الملاحظات والصورة
        detailsHTML += `
            <div style="margin-bottom: 20px;">
                <h4 style="color: var(--color-highlight); margin-bottom: 10px;">Performance</h4>
                <div class="detail-item" style="text-align: center; padding: 15px; background-color: ${pnl >= 0 ? 'var(--bg-profit-total)' : 'var(--bg-loss-total)'}; border-radius: 8px;">
                    <strong style="font-size: 1.2em; color: ${pnl >= 0 ? 'var(--color-profit)' : 'var(--color-loss)'};">P&L: $${pnl.toFixed(2)}</strong>
                </div>
            </div>
        `;
        
        if (trade.notes) {
            detailsHTML += `
                <div style="margin-bottom: 20px;">
                    <h4 style="color: var(--color-highlight); margin-bottom: 10px;">Notes</h4>
                    <div style="padding: 15px; background-color: var(--bg-day-label); border-radius: 6px; border-left: 4px solid var(--color-highlight);">
                        ${trade.notes}
                    </div>
                </div>
            `;
        }
        
        if (trade.tradeImage) {
            detailsHTML += `
                <div style="margin-bottom: 20px;">
                    <h4 style="color: var(--color-highlight); margin-bottom: 10px;">Trade Image</h4>
                    <img src="${trade.tradeImage}" alt="Trade Image" style="max-width: 100%; max-height: 200px; border-radius: 6px; border: 2px solid var(--border-cell); cursor: pointer;" onclick="viewTradeImage('${trade.tradeImage}')">
                    <p style="font-size: 0.8em; color: var(--text-secondary); margin-top: 5px;">Click image to view full size</p>
                </div>
            `;
        }
        
        detailsHTML += `
            <div style="text-align: center; margin-top: 20px;">
                <button onclick="editTradeFromHistory('${trade.id}')" class="btn-primary" style="margin-right: 10px;">
                    <i class="fas fa-edit"></i> Edit Trade
                </button>
                <button onclick="closeTradeDetailsModal()" class="btn-secondary">
                    <i class="fas fa-times"></i> Close
                </button>
            </div>
        </div>
        `;
        
        detailsModal.innerHTML = detailsHTML;
        document.body.appendChild(detailsModal);
        
        // إضافة event listener للإغلاق بالنقر خارج النافذة
        detailsModal.addEventListener('click', function(e) {
            if (e.target === detailsModal) {
                closeTradeDetailsModal();
            }
        });
        
    } catch (error) {
        console.error('Error in viewTradeDetails:', error);
    }
}

function closeTradeDetailsModal() {
    const modal = document.getElementById('tradeDetailsModal');
    if (modal) {
        modal.remove();
    }
}

function editTradeFromHistory(tradeId) {
    const trade = trades.find(t => t.id === tradeId);
    if (!trade) return;
    
    closeTradeDetailsModal();
    closeModal('timeAnalysisModal');
    
    // فتح نافذة تعديل الصفقة
    openTradeModal(trade.date);
    setTimeout(() => {
        editTrade(tradeId, trade.date);
    }, 100);
}

// دوال مساعدة
function formatDateTime(dateTimeString) {
    if (!dateTimeString) return 'N/A';
    try {
        const date = new Date(dateTimeString);
        return date.toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    } catch (error) {
        return 'Invalid Date';
    }
}

function formatTradingSession(session) {
    const sessionMap = {
        'PRE_MARKET': 'Pre-Market',
        'INTRADAY': 'Intraday',
        'AFTER_HOUR': 'After-Hour'
    };
    return sessionMap[session] || session;
}

// تصدير تاريخ الصفقات
function exportTradesHistory() {
    try {
        if (filteredTrades.length === 0) {
            alert('No trades to export');
            return;
        }
        
        const exportData = filteredTrades.map(trade => {
            const pnl = calculatePnL(trade.entryPrice, trade.exitPrice, trade.shares, trade.directPnL, trade.commission || 0);
            const isSimple = trade.symbol === 'DIRECT_PNL';
            
            return {
                'Date': trade.date,
                'Symbol': isSimple ? 'DIRECT PnL' : trade.symbol,
                'Strategy': trade.strategy || '',
                'Float': trade.float || '',
                'Market Cap': trade.marketCap || '',
                'Broker': trade.broker || '',
                'Account Type': trade.accountType || 'Demo',
                'Entry Price': isSimple ? 'N/A' : trade.entryPrice,
                'Exit Price': isSimple ? 'N/A' : trade.exitPrice,
                'Shares': isSimple ? 'N/A' : trade.shares,
                'Commission': isSimple ? 'N/A' : (trade.commission || 0),
                'P&L': pnl,
                'Entry Time': trade.entryDateTime || '',
                'Exit Time': trade.exitDateTime || '',
                'Trading Session': trade.tradingSession || '',
                'Trade Duration (min)': trade.tradeDuration || '',
                'Notes': trade.notes || ''
            };
        });
        
        // إنشاء ورقة عمل Excel
        const ws = XLSX.utils.json_to_sheet(exportData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Trades History');
        
        // اسم الملف
        const fileName = `Trades_History_${new Date().toISOString().split('T')[0]}.xlsx`;
        
        // حفظ الملف
        XLSX.writeFile(wb, fileName);
        
        alert(`Trades history exported successfully!\nFile: ${fileName}`);
    } catch (error) {
        console.error('Error exporting trades history:', error);
        alert('Error exporting trades history. Please try again.');
    }
}

// تهيئة تاريخ الصفقات عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', function() {
    // تأكد من تهيئة تاريخ الصفقات عند فتح النافذة
    const historyTab = document.querySelector('.analysis-tab[onclick="switchAnalysisTab(\'tradesHistory\')"]');
    if (historyTab) {
        historyTab.addEventListener('click', function() {
            setTimeout(loadTradesHistory, 100);
        });
    }
});