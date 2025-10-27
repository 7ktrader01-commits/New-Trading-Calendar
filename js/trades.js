// js/trades.js
window.openTradeModal = (dateString) => {
    try {
        const [y, m, d] = dateString.split('-');
        const selectedDateDisplay = document.getElementById('selectedDateDisplay');
        if (selectedDateDisplay) selectedDateDisplay.textContent = `${y}/${m}/${d}`;
        
        const modalDateInput = document.getElementById('modalDate');
        const modalTradeIdInput = document.getElementById('modalTradeId');
        
        if (modalDateInput) modalDateInput.value = dateString;
        if (modalTradeIdInput) modalTradeIdInput.value = '';
        
        const tradeModeToggle = document.getElementById('tradeModeToggle');
        if (tradeModeToggle) {
            tradeModeToggle.checked = false;
            toggleTradeMode();
        }

        // Update No Trading Day buttons
        updateNoTradingButtons(dateString);

        // Set default time
        const now = new Date();
        const currentDate = now.toISOString().slice(0, 10);
        
        const entryTimeInput = document.getElementById('entryTime');
        const exitTimeInput = document.getElementById('exitTime');
        
        if (dateString === currentDate) {
            const currentTime = now.toTimeString().slice(0, 5);
            const defaultEntryTime = `${dateString}T${currentTime}`;
            const exitTime = new Date(now.getTime() + 30 * 60000);
            const defaultExitTime = `${dateString}T${exitTime.toTimeString().slice(0, 5)}`;
            
            if (entryTimeInput) entryTimeInput.value = defaultEntryTime;
            if (exitTimeInput) exitTimeInput.value = defaultExitTime;
        } else {
            const defaultEntryTime = `${dateString}T10:00`;
            const defaultExitTime = `${dateString}T10:30`;
            
            if (entryTimeInput) entryTimeInput.value = defaultEntryTime;
            if (exitTimeInput) exitTimeInput.value = defaultExitTime;
        }

        updateTradesList(dateString);
        const tradeModal = document.getElementById('tradeModal');
        if (tradeModal) tradeModal.style.display = 'flex';
    } catch (error) {
        console.error('Error in openTradeModal:', error);
    }
};

function updateTradesList(dateString) {
    try {
        const dailyTrades = trades.filter(t => t.date === dateString);
        const dailyTradesListElement = document.getElementById('dailyTradesList');
        
        if (!dailyTradesListElement) return;
        
        let tradesListHTML = `
            <div class="trade-header">
                <span>Symbol</span>
                <span>Entry</span>
                <span>Exit</span>
                <span>Shares</span>
                <span>Commission</span>
                <span>PnL</span>
                <span>Actions</span>
            </div>
        `;

        if (dailyTrades.length > 0) {
            dailyTrades.forEach(trade => {
                const pnl = calculatePnL(trade.entryPrice, trade.exitPrice, trade.shares, trade.directPnL, trade.commission || 0);
                const pnlClass = pnl >= 0 ? 'profit' : 'loss';
                
                const isSimple = trade.symbol === 'DIRECT_PNL';

                tradesListHTML += `
                    <div class="daily-trade-item">
                        <span>${isSimple ? 'PnL' : trade.symbol}</span>
                        <span>${isSimple ? 'N/A' : trade.entryPrice.toFixed(2)}</span>
                        <span>${isSimple ? 'N/A' : trade.exitPrice.toFixed(2)}</span>
                        <span>${isSimple ? 'N/A' : trade.shares}</span>
                        <span>${isSimple ? 'N/A' : '$' + (trade.commission || 0).toFixed(2)}</span>
                        <span class="${pnlClass}">${pnl.toFixed(2) + ' $'}</span>
                        <div style="display: flex; gap: 5px;">
                            ${trade.tradeImage ? `<button class="view-image-btn" onclick="viewTradeImage('${trade.tradeImage}')" title="View Trade Image"><i class="fas fa-image"></i></button>` : ''}
                            <button class="edit-btn" onclick="editTrade('${trade.id}', '${dateString}')">Edit</button>
                            <button class="delete-btn" onclick="deleteTrade('${trade.id}', '${dateString}')">Delete</button>
                        </div>
                    </div>
                `;
            });
        } else {
            tradesListHTML += '<p style="text-align: center; color: var(--text-secondary); font-size: 0.9em; grid-column: 1 / -1; padding: 15px;">No trades logged for this day.</p>';
        }

        dailyTradesListElement.innerHTML = tradesListHTML;
    } catch (error) {
        console.error('Error in updateTradesList:', error);
    }
}

// Trade Mode Toggle Functions
window.setTradeMode = (isSimpleMode) => {
    const tradeModeToggle = document.getElementById('tradeModeToggle');
    if (tradeModeToggle) tradeModeToggle.checked = isSimpleMode;
    toggleTradeMode();
};

window.toggleTradeMode = () => {
    const tradeModeToggle = document.getElementById('tradeModeToggle');
    const detailedFormWrapper = document.getElementById('detailedFormWrapper');
    const simpleFormWrapper = document.getElementById('simpleFormWrapper');
    const detailedLabel = document.getElementById('detailedLabel');
    const simpleLabel = document.getElementById('simpleLabel');
    const formTitle = document.getElementById('formTitle');
    const submitButton = document.getElementById('submitButton');
    
    if (!tradeModeToggle || !detailedFormWrapper || !simpleFormWrapper) return;
    
    const isSimpleMode = tradeModeToggle.checked;
    
    detailedFormWrapper.style.display = isSimpleMode ? 'none' : 'block';
    simpleFormWrapper.style.display = isSimpleMode ? 'grid' : 'none';
    
    if (isSimpleMode) {
        if (detailedLabel) {
            detailedLabel.classList.remove('active');
            detailedLabel.classList.add('inactive');
        }
        if (simpleLabel) {
            simpleLabel.classList.remove('inactive');
            simpleLabel.classList.add('active');
        }
    } else {
        if (detailedLabel) {
            detailedLabel.classList.remove('inactive');
            detailedLabel.classList.add('active');
        }
        if (simpleLabel) {
            simpleLabel.classList.remove('active');
            simpleLabel.classList.add('inactive');
        }
    }
    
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
    
    if (formTitle) formTitle.textContent = isSimpleMode ? 'Add Direct PnL' : 'Add New Trade';
    if (submitButton) submitButton.textContent = isSimpleMode ? 'Log PnL' : 'Log Trade';
};

// Trade Management Functions
window.deleteTrade = async (tradeId, dateString) => {
    if (!confirm('Are you sure you want to delete this trade?')) return;

    try {
        // Remove from local array
        const initialLength = trades.length;
        trades = trades.filter(t => t.id != tradeId);
        
        if (trades.length === initialLength) {
            console.warn(`Trade with ID ${tradeId} not found in local array`);
        }
        
        // Save to IndexedDB
        await saveTrades();
        
        // Update UI
        renderCalendar();
        renderPlanSummary();
        updateTradesList(dateString);
        
        console.log(`Successfully deleted trade with ID: ${tradeId}`);
    } catch (error) {
        console.error('Error deleting trade:', error);
        alert('Error deleting trade. Please try again.');
    }
};

window.editTrade = (tradeId, dateString) => {
    try {
        const tradeToEdit = trades.find(t => t.id == tradeId);
        if (!tradeToEdit) return;
        
        if (tradeToEdit.symbol === 'DIRECT_PNL') {
            const tradeModeToggle = document.getElementById('tradeModeToggle');
            if (tradeModeToggle) {
                tradeModeToggle.checked = true;
                toggleTradeMode();
            }

            const modalTradeIdInput = document.getElementById('modalTradeId');
            const directPnLAmountInput = document.getElementById('directPnLAmount');
            const simpleNotes = document.getElementById('simpleNotes');
            const formTitle = document.getElementById('formTitle');
            const submitSimplePnLButton = document.getElementById('submitSimplePnLButton');

            if (modalTradeIdInput) modalTradeIdInput.value = tradeId;
            if (directPnLAmountInput) directPnLAmountInput.value = tradeToEdit.directPnL;
            if (simpleNotes) simpleNotes.value = tradeToEdit.notes || '';

            if (formTitle) formTitle.textContent = 'Edit Direct PnL';
            if (submitSimplePnLButton) submitSimplePnLButton.textContent = 'Update PnL';
        } else {
            const tradeModeToggle = document.getElementById('tradeModeToggle');
            if (tradeModeToggle) {
                tradeModeToggle.checked = false;
                toggleTradeMode();
            }

            const modalTradeIdInput = document.getElementById('modalTradeId');
            const symbolInput = document.getElementById('symbol');
            const entryPriceInput = document.getElementById('entryPrice');
            const exitPriceInput = document.getElementById('exitPrice');
            const sharesInput = document.getElementById('shares');
            const commissionInput = document.getElementById('commission');
            const notesInput = document.getElementById('notes');
            const entryTimeInput = document.getElementById('entryTime');
            const exitTimeInput = document.getElementById('exitTime');
            // الحقول الجديدة المطلوبة
            const strategyInput = document.getElementById('strategy');
            const floatInput = document.getElementById('float');
            const marketCapInput = document.getElementById('marketCap');
            const brokerInput = document.getElementById('broker');
            const accountTypeInput = document.getElementById('accountType');
            const previewContainer = document.getElementById('tradeImagePreview');
            const previewImage = document.getElementById('previewImage');
            const formTitle = document.getElementById('formTitle');
            const submitButton = document.getElementById('submitButton');

            if (modalTradeIdInput) modalTradeIdInput.value = tradeId;
            if (symbolInput) symbolInput.value = tradeToEdit.symbol;
            if (entryPriceInput) entryPriceInput.value = tradeToEdit.entryPrice;
            if (exitPriceInput) exitPriceInput.value = tradeToEdit.exitPrice;
            if (sharesInput) sharesInput.value = tradeToEdit.shares;
            if (commissionInput) commissionInput.value = tradeToEdit.commission || 0;
            if (notesInput) notesInput.value = tradeToEdit.notes || '';
            
            // تعبئة الحقول الجديدة عند التعديل
            if (strategyInput) strategyInput.value = tradeToEdit.strategy || '';
            if (floatInput) floatInput.value = tradeToEdit.float || '';
            if (marketCapInput) marketCapInput.value = tradeToEdit.marketCap || '';
            if (brokerInput) brokerInput.value = tradeToEdit.broker || '';
            if (accountTypeInput) accountTypeInput.value = tradeToEdit.accountType || 'Demo';
            
            if (tradeToEdit.entryDateTime && entryTimeInput) {
                entryTimeInput.value = tradeToEdit.entryDateTime.replace(' ', 'T').substring(0, 16);
            }
            if (tradeToEdit.exitDateTime && exitTimeInput) {
                exitTimeInput.value = tradeToEdit.exitDateTime.replace(' ', 'T').substring(0, 16);
            }
            
            if (tradeToEdit.tradeImage) {
                if (previewImage) previewImage.src = tradeToEdit.tradeImage;
                if (previewContainer) previewContainer.style.display = 'block';
            } else {
                if (previewContainer) previewContainer.style.display = 'none';
            }

            if (formTitle) formTitle.textContent = 'Edit Current Trade';
            if (submitButton) submitButton.textContent = 'Update Trade';
        }
    } catch (error) {
        console.error('Error in editTrade:', error);
    }
};

// No Trading Days Management
function updateNoTradingButtons(dateString) {
    const markBtn = document.getElementById('markNoTradingDay');
    const unmarkBtn = document.getElementById('unmarkNoTradingDay');
    
    if (!markBtn || !unmarkBtn) return;
    
    const isNoTradingDay = noTradingDays.includes(dateString);
    
    if (isNoTradingDay) {
        markBtn.style.display = 'none';
        unmarkBtn.style.display = 'inline-block';
    } else {
        markBtn.style.display = 'inline-block';
        unmarkBtn.style.display = 'none';
    }
}

window.markAsNoTradingDay = async function() {
    const dateString = document.getElementById('modalDate')?.value;
    if (!dateString) return;
    
    if (!noTradingDays.includes(dateString)) {
        noTradingDays.push(dateString);
        await saveNoTradingDays();
        updateNoTradingButtons(dateString);
        renderCalendar();
        updateDaysStatistics();
        alert('Day marked as no trading day');
    }
};

window.unmarkNoTradingDay = async function() {
    const dateString = document.getElementById('modalDate')?.value;
    if (!dateString) return;
    
    noTradingDays = noTradingDays.filter(day => day !== dateString);
    await saveNoTradingDays();
    updateNoTradingButtons(dateString);
    renderCalendar();
    updateDaysStatistics();
    alert('No trading mark removed');
};

// Trade Image Functions
function viewTradeImage(imageSrc) {
    const imageModal = document.createElement('div');
    imageModal.className = 'modal';
    imageModal.id = 'imageModal';
    imageModal.innerHTML = `
        <div class="modal-content" style="max-width: 90%; max-height: 90%; text-align: center; position: relative;">
            <span class="close-btn" onclick="closeImageModal()" style="position: absolute; top: 10px; right: 10px; z-index: 1001; cursor: pointer;">&times;</span>
            <h3 style="margin-bottom: 15px;">Trade Image</h3>
            <img src="${imageSrc}" alt="Trade Image" style="max-width: 100%; max-height: 70vh; border-radius: 8px;">
            <div style="margin-top: 15px;">
                <button onclick="closeImageModal()" style="padding: 8px 15px; background-color: var(--color-highlight); color: white; border: none; border-radius: 4px; cursor: pointer;">Close</button>
            </div>
        </div>
    `;
    document.body.appendChild(imageModal);
    imageModal.style.display = 'flex';
    
    // إضافة event listener للإغلاق بالنقر خارج النافذة
    imageModal.addEventListener('click', function(e) {
        if (e.target === imageModal) {
            closeImageModal();
        }
    });
}

function closeImageModal() {
    const imageModal = document.getElementById('imageModal');
    if (imageModal) {
        imageModal.remove();
    }
}

// Save Trade Data Function
async function saveTradeData(tradeId, newTrade, dateString) {
    try {
        if (tradeId) {
            // Update existing trade
            const index = trades.findIndex(t => t.id == tradeId);
            if (index !== -1) {
                trades[index] = newTrade;
            } else {
                console.warn(`Trade with ID ${tradeId} not found for update, adding as new trade`);
                trades.push(newTrade);
            }
        } else {
            // Add new trade
            trades.push(newTrade);
        }
        
        await saveTrades();
        renderCalendar();
        renderPlanSummary();
        updateTradesList(dateString);
        closeModal('tradeModal');
        
        // Check alerts after saving trade
        setTimeout(checkAlerts, 500);
    } catch (error) {
        console.error('Error saving trade data:', error);
        alert('Error saving trade. Please try again.');
    }
}