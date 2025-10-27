// js/export-import.js
window.toggleDateRange = () => {
    try {
        const period = document.getElementById('exportPeriod');
        const dateRangeSection = document.getElementById('dateRangeSection');
        
        if (period && dateRangeSection) {
            if (period.value === 'custom') {
                dateRangeSection.style.display = 'grid';
            } else {
                dateRangeSection.style.display = 'none';
            }
        }
    } catch (error) {
        console.error('Error in toggleDateRange:', error);
    }
};

window.exportToExcel = async function() {
    try {
        console.log('Starting export process...');
        
        // حفظ جميع البيانات أولاً قبل التصدير
        console.log('Saving data before export...');
        await saveTrades();
        await saveNoTradingDays();
        await saveExpenses();
        await saveTradingPlan();
        await saveUserInfo();
        await saveAlertSettingsToDB(); // استخدام الدالة المعدلة
        await saveNotifications();
        await saveRiskSettings();
        
        const period = document.getElementById('exportPeriod');
        const includeTrades = document.getElementById('includeTrades');
        const includeAnalytics = document.getElementById('includeAnalytics');
        const includePlan = document.getElementById('includePlan');
        const includeExpenses = document.getElementById('includeExpenses');
        const includeUserInfo = document.getElementById('includeUserInfo');
        const includeAlerts = document.getElementById('includeAlerts');
        const includeNotifications = document.getElementById('includeNotifications');
        const includeRiskSettings = document.getElementById('includeRiskSettings');
        
        if (!period) {
            console.error('Export period element not found');
            return;
        }
        
        let startDate, endDate;
        
        if (period.value === 'custom') {
            const startDateInput = document.getElementById('startDate');
            const endDateInput = document.getElementById('endDate');
            if (!startDateInput || !endDateInput) {
                console.error('Date range inputs not found');
                return;
            }
            startDate = new Date(startDateInput.value);
            endDate = new Date(endDateInput.value);
        } else if (period.value === 'monthly') {
            const now = new Date();
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        } else if (period.value === 'yearly') {
            const now = new Date();
            startDate = new Date(now.getFullYear(), 0, 1);
            endDate = new Date(now.getFullYear(), 11, 31);
        } else {
            startDate = new Date(0);
            endDate = new Date();
        }
        
        startDate.setHours(0, 0, 0, 0);
        endDate.setHours(23, 59, 59, 999);
        
        console.log('Creating workbook...');
        const workbook = XLSX.utils.book_new();
        
        // تصدير جميع أنواع البيانات
        if ((includeTrades && includeTrades.checked) || !includeTrades) {
            console.log('Exporting trades data...');
            const filteredTrades = trades.filter(trade => {
                const tradeDate = new Date(trade.date + 'T00:00:00');
                return tradeDate >= startDate && tradeDate <= endDate;
            });
            
            const tradesData = filteredTrades.map(trade => {
                const pnl = calculatePnL(trade.entryPrice, trade.exitPrice, trade.shares, trade.directPnL, trade.commission || 0);
                const isSimple = trade.symbol === 'DIRECT_PNL';
                
                return {
                    'Date': trade.date,
                    'Symbol': trade.symbol,
                    'Strategy': trade.strategy || '',
                    'Float': trade.float || '',
                    'Market Cap': trade.marketCap || '',
                    'Broker': trade.broker || '',
                    'Account Type': trade.accountType || 'Demo',
                    'Entry Price': isSimple ? 'N/A' : trade.entryPrice,
                    'Exit Price': isSimple ? 'N/A' : trade.exitPrice,
                    'Shares': isSimple ? 'N/A' : trade.shares,
                    'Commission': isSimple ? 'N/A' : (trade.commission || 0),
                    'Direct PnL': trade.directPnL || 'N/A',
                    'Calculated PnL': pnl,
                    'Entry Time': trade.entryDateTime || 'N/A',
                    'Exit Time': trade.exitDateTime || 'N/A',
                    'Trading Session': trade.tradingSession || 'N/A',
                    'Trade Duration (min)': trade.tradeDuration || 'N/A',
                    'Time Category': trade.timeCategory || 'N/A',
                    'Notes': trade.notes || '',
                    'Trade Image': trade.tradeImage ? 'Yes' : 'No'
                };
            });
            
            if (tradesData.length > 0) {
                const tradesSheet = XLSX.utils.json_to_sheet(tradesData);
                XLSX.utils.book_append_sheet(workbook, tradesSheet, 'Trades');
            }

            // Add No Trading Days for export
            const filteredNoTradingDays = noTradingDays.filter(date => {
                const dayDate = new Date(date + 'T00:00:00');
                return dayDate >= startDate && dayDate <= endDate;
            });
            
            const noTradingDaysData = filteredNoTradingDays.map(date => ({
                'Date': date,
                'Type': 'No Trading Day',
                'Notes': 'Marked as no trading activity'
            }));
            
            if (noTradingDaysData.length > 0) {
                const noTradingSheet = XLSX.utils.json_to_sheet(noTradingDaysData);
                XLSX.utils.book_append_sheet(workbook, noTradingSheet, 'NoTradingDays');
            }
        }
        
        if ((includeExpenses && includeExpenses.checked) || !includeExpenses) {
            console.log('Exporting expenses data...');
            const filteredExpenses = expenses.filter(expense => {
                if (!expense.date) return false;
                const expenseDate = new Date(expense.date);
                return expenseDate >= startDate && expenseDate <= endDate;
            });
            
            const expensesData = filteredExpenses.map(expense => {
                const categoryNames = {
                    'subscriptions': 'Subscriptions',
                    'education': 'Education',
                    'equipment': 'Equipment',
                    'software': 'Software',
                    'operational': 'Operational',
                    'long_term': 'Long-term Investments',
                    'other': 'Other'
                };
                
                return {
                    'Date': expense.date || 'No date',
                    'Category': categoryNames[expense.category],
                    'Description': expense.description,
                    'Amount': expense.amount,
                    'Recurring': expense.recurring,
                    'Created At': expense.createdAt
                };
            });
            
            if (expensesData.length > 0) {
                const expensesSheet = XLSX.utils.json_to_sheet(expensesData);
                XLSX.utils.book_append_sheet(workbook, expensesSheet, 'Expenses');
            }
        }
        
        if ((includePlan && includePlan.checked) || !includePlan) {
            console.log('Exporting trading plan...');
            const planData = [{
                'Starting Capital': '$' + tradingPlan.capital.toFixed(2),
                'Weekly Target': tradingPlan.weeklyTarget + '%',
                'Monthly Target': tradingPlan.monthlyTarget + '%',
                'Yearly Target': tradingPlan.yearlyTarget + '%',
                'Weekly Target Amount': '$' + (tradingPlan.capital * (tradingPlan.weeklyTarget / 100)).toFixed(2),
                'Monthly Target Amount': '$' + (tradingPlan.capital * (tradingPlan.monthlyTarget / 100)).toFixed(2),
                'Yearly Target Amount': '$' + (tradingPlan.capital * (tradingPlan.yearlyTarget / 100)).toFixed(2)
            }];
            
            const planSheet = XLSX.utils.json_to_sheet(planData);
            XLSX.utils.book_append_sheet(workbook, planSheet, 'Trading Plan');
        }
        
        if ((includeUserInfo && includeUserInfo.checked) || !includeUserInfo) {
            console.log('Exporting user info...');
            const userData = [{
                'User Name': userInfo.name,
                'Profile Image': userInfo.image ? 'Yes' : 'No',
                'Last Updated': new Date().toISOString()
            }];
            
            const userSheet = XLSX.utils.json_to_sheet(userData);
            XLSX.utils.book_append_sheet(workbook, userSheet, 'User Info');
        }
        
        if ((includeAlerts && includeAlerts.checked) || !includeAlerts) {
            console.log('Exporting alert settings...');
            const alertsData = [{
                'Expense Ratio Alert Enabled': alertSettings.expenseRatio.enabled,
                'Expense Ratio Value': alertSettings.expenseRatio.value + '%',
                'Monthly Limit Enabled': alertSettings.monthlyLimit.enabled,
                'Monthly Limit Value': '$' + alertSettings.monthlyLimit.value,
                'Subscription Reminder Enabled': alertSettings.subscriptionReminder.enabled,
                'Subscription Reminder Days': alertSettings.subscriptionReminder.days,
                'Capital Alert Enabled': alertSettings.capitalAlert.enabled,
                'Capital Alert Value': '$' + alertSettings.capitalAlert.value
            }];
            
            const alertsSheet = XLSX.utils.json_to_sheet(alertsData);
            XLSX.utils.book_append_sheet(workbook, alertsSheet, 'Alert Settings');
        }
        
        if ((includeRiskSettings && includeRiskSettings.checked) || !includeRiskSettings) {
            console.log('Exporting risk settings...');
            const riskData = [{
                'Display in R': riskSettings.displayInR,
                'Risk Per Trade Amount': '$' + riskSettings.riskPerTradeAmount,
                'Risk Per Trade Percent': riskSettings.riskPerTradePercent + '%',
                'Risk Per Day Amount': '$' + riskSettings.riskPerDayAmount,
                'Risk Per Day Percent': riskSettings.riskPerDayPercent + '%',
                'Risk Per Week Amount': '$' + riskSettings.riskPerWeekAmount,
                'Risk Per Week Percent': riskSettings.riskPerWeekPercent + '%',
                'Risk Per Month Amount': '$' + riskSettings.riskPerMonthAmount,
                'Risk Per Month Percent': riskSettings.riskPerMonthPercent + '%'
            }];
            
            const riskSheet = XLSX.utils.json_to_sheet(riskData);
            XLSX.utils.book_append_sheet(workbook, riskSheet, 'Risk Settings');
        }
        
        if ((includeNotifications && includeNotifications.checked) || !includeNotifications) {
            console.log('Exporting notifications...');
            const notificationsData = notifications.map(notification => ({
                'Type': notification.type,
                'Title': notification.title,
                'Message': notification.message,
                'Timestamp': notification.timestamp,
                'Read': notification.read
            }));
            
            if (notificationsData.length > 0) {
                const notificationsSheet = XLSX.utils.json_to_sheet(notificationsData);
                XLSX.utils.book_append_sheet(workbook, notificationsSheet, 'Notifications');
            }
        }
        
        // إذا لم يتم اختيار أي شيء، نصدر كل شيء
        if (workbook.SheetNames.length === 0) {
            console.log('No data selected, creating summary...');
            // تصدير البيانات الأساسية على الأقل
            const summaryData = [{
                'Total Trades': trades.length,
                'Total Expenses': expenses.length,
                'No Trading Days': noTradingDays.length,
                'Export Date': new Date().toISOString()
            }];
            
            const summarySheet = XLSX.utils.json_to_sheet(summaryData);
            XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary');
        }
        
        const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
        const filename = `Trading_Journal_Complete_${timestamp}.xlsx`;
        
        console.log('Writing file...');
        XLSX.writeFile(workbook, filename);
        
        alert('All data exported successfully!');
        closeModal('exportModal');
    } catch (error) {
        console.error('Error exporting data:', error);
        alert('Error exporting data. Please try again.');
    }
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

window.openImportModal = function() {
    document.getElementById('importModal').style.display = 'flex';
};

// Import Excel Function
window.importFromExcel = function() {
    const fileInput = document.getElementById('importFile');
    const importTrades = document.getElementById('importTrades');
    const importPlan = document.getElementById('importPlan');
    const importExpenses = document.getElementById('importExpenses');
    const importNoTradingDays = document.getElementById('importNoTradingDays');
    const importUserInfo = document.getElementById('importUserInfo');
    const importAlerts = document.getElementById('importAlerts');
    const importNotifications = document.getElementById('importNotifications');
    const importRiskSettings = document.getElementById('importRiskSettings');
    const importStrategy = document.getElementById('importStrategy');
    
    if (!fileInput || !fileInput.files[0]) {
        alert('Please select a file to import');
        return;
    }
    
    const file = fileInput.files[0];
    const reader = new FileReader();
    
    reader.onload = async function(e) {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            
            let importedCount = 0;
            let importErrors = [];
            
            // استيراد جميع أنواع البيانات المتاحة
            const sheetNames = workbook.SheetNames;
            
            // استيراد الصفقات
            if (sheetNames.includes('Trades')) {
                try {
                    const tradesSheet = workbook.Sheets['Trades'];
                    const tradesData = XLSX.utils.sheet_to_json(tradesSheet);
                    
                    if (importStrategy.value === 'replace') {
                        trades.length = 0;
                    }
                    
                    tradesData.forEach((item, index) => {
                        try {
                            const tradeId = String(Date.now() + Math.random() + importedCount + index);
                            
                            const newTrade = {
                                id: tradeId,
                                date: item.Date || new Date().toISOString().split('T')[0],
                                symbol: item.Symbol || 'DIRECT_PNL',
                                entryPrice: parseFloat(item['Entry Price']) || 0,
                                exitPrice: parseFloat(item['Exit Price']) || 0,
                                shares: parseInt(item.Shares) || 0,
                                commission: parseFloat(item.Commission) || 0,
                                directPnL: item['Direct PnL'] !== 'N/A' && item['Direct PnL'] !== undefined ? parseFloat(item['Direct PnL']) : undefined,
                                notes: item.Notes || '',
                                entryDateTime: item['Entry Time'] !== 'N/A' ? item['Entry Time'] : null,
                                exitDateTime: item['Exit Time'] !== 'N/A' ? item['Exit Time'] : null,
                                tradingSession: item['Trading Session'] !== 'N/A' ? item['Trading Session'] : 'INTRADAY',
                                tradeDuration: item['Trade Duration (min)'] !== 'N/A' ? parseInt(item['Trade Duration (min)']) : 30,
                                timeCategory: item['Time Category'] !== 'N/A' ? item['Time Category'] : null,
                                strategy: item.Strategy || '',
                                float: item.Float || '',
                                marketCap: item['Market Cap'] || '',
                                broker: item.Broker || '',
                                accountType: item['Account Type'] || 'Demo'
                            };
                            
                            if (importStrategy.value === 'merge') {
                                const existingIndex = trades.findIndex(t => 
                                    t.id === newTrade.id || 
                                    (t.date === newTrade.date && 
                                     t.symbol === newTrade.symbol && 
                                     t.entryPrice === newTrade.entryPrice)
                                );
                                
                                if (existingIndex === -1) {
                                    trades.push(newTrade);
                                    importedCount++;
                                }
                            } else {
                                trades.push(newTrade);
                                importedCount++;
                            }
                        } catch (error) {
                            importErrors.push(`Trade ${index + 1}: ${error.message}`);
                        }
                    });
                } catch (error) {
                    importErrors.push(`Trades: ${error.message}`);
                }
            }
            
            // استيراد أيام عدم التداول
            if (sheetNames.includes('NoTradingDays')) {
                try {
                    const noTradingSheet = workbook.Sheets['NoTradingDays'];
                    const noTradingData = XLSX.utils.sheet_to_json(noTradingSheet);
                    
                    if (importStrategy.value === 'replace') {
                        noTradingDays.length = 0;
                    }
                    
                    noTradingData.forEach((item, index) => {
                        try {
                            if (item.Date && !noTradingDays.includes(item.Date)) {
                                noTradingDays.push(item.Date);
                                importedCount++;
                            }
                        } catch (error) {
                            importErrors.push(`No Trading Day ${index + 1}: ${error.message}`);
                        }
                    });
                } catch (error) {
                    importErrors.push(`No Trading Days: ${error.message}`);
                }
            }
            
            // استيراد المصاريف
            if (sheetNames.includes('Expenses')) {
                try {
                    const expensesSheet = workbook.Sheets['Expenses'];
                    const expensesData = XLSX.utils.sheet_to_json(expensesSheet);
                    
                    if (importStrategy.value === 'replace') {
                        expenses.length = 0;
                    }
                    
                    expensesData.forEach((item, index) => {
                        try {
                            const categoryMapping = {
                                'Subscriptions': 'subscriptions',
                                'Education': 'education',
                                'Equipment': 'equipment',
                                'Software': 'software',
                                'Operational': 'operational',
                                'Long-term Investments': 'long_term',
                                'Other': 'other'
                            };
                            
                            const newExpense = {
                                id: String(Date.now() + Math.random() + importedCount + index),
                                amount: parseFloat(item.Amount) || 0,
                                category: categoryMapping[item.Category] || 'other',
                                description: item.Description || '',
                                date: item.Date !== 'No date' ? item.Date : null,
                                recurring: item.Recurring || 'no',
                                createdAt: item['Created At'] || new Date().toISOString()
                            };
                            
                            if (importStrategy.value === 'merge') {
                                const existingIndex = expenses.findIndex(e => 
                                    e.date === newExpense.date && 
                                    e.amount === newExpense.amount && 
                                    e.description === newExpense.description
                                );
                                
                                if (existingIndex === -1) {
                                    expenses.push(newExpense);
                                    importedCount++;
                                }
                            } else {
                                expenses.push(newExpense);
                                importedCount++;
                            }
                        } catch (error) {
                            importErrors.push(`Expense ${index + 1}: ${error.message}`);
                        }
                    });
                } catch (error) {
                    importErrors.push(`Expenses: ${error.message}`);
                }
            }
            
            // استيراد خطة التداول
            if (sheetNames.includes('Trading Plan')) {
                try {
                    const planSheet = workbook.Sheets['Trading Plan'];
                    const planData = XLSX.utils.sheet_to_json(planSheet);
                    
                    if (planData.length > 0) {
                        const plan = planData[0];
                        if (plan['Starting Capital']) {
                            tradingPlan.capital = parseFloat(plan['Starting Capital'].replace(/[$,]/g, '')) || tradingPlan.capital;
                        }
                        if (plan['Weekly Target']) {
                            tradingPlan.weeklyTarget = parseFloat(plan['Weekly Target'].replace('%', '')) || tradingPlan.weeklyTarget;
                        }
                        if (plan['Monthly Target']) {
                            tradingPlan.monthlyTarget = parseFloat(plan['Monthly Target'].replace('%', '')) || tradingPlan.monthlyTarget;
                        }
                        if (plan['Yearly Target']) {
                            tradingPlan.yearlyTarget = parseFloat(plan['Yearly Target'].replace('%', '')) || tradingPlan.yearlyTarget;
                        }
                        importedCount++;
                    }
                } catch (error) {
                    importErrors.push(`Trading Plan: ${error.message}`);
                }
            }
            
            // استيراد إعدادات التنبيهات
            if (sheetNames.includes('Alert Settings')) {
                try {
                    const alertsSheet = workbook.Sheets['Alert Settings'];
                    const alertsData = XLSX.utils.sheet_to_json(alertsSheet);
                    
                    if (alertsData.length > 0) {
                        const alert = alertsData[0];
                        alertSettings = {
                            expenseRatio: {
                                enabled: alert['Expense Ratio Alert Enabled'] || true,
                                value: parseFloat(alert['Expense Ratio Value']) || 20
                            },
                            monthlyLimit: {
                                enabled: alert['Monthly Limit Enabled'] || true,
                                value: parseFloat(alert['Monthly Limit Value']) || 500
                            },
                            subscriptionReminder: {
                                enabled: alert['Subscription Reminder Enabled'] || true,
                                days: parseInt(alert['Subscription Reminder Days']) || 3
                            },
                            capitalAlert: {
                                enabled: alert['Capital Alert Enabled'] || false,
                                value: parseFloat(alert['Capital Alert Value']) || 1000
                            }
                        };
                        importedCount++;
                    }
                } catch (error) {
                    importErrors.push(`Alert Settings: ${error.message}`);
                }
            }
            
            // استيراد إعدادات المخاطر
            if (sheetNames.includes('Risk Settings')) {
                try {
                    const riskSheet = workbook.Sheets['Risk Settings'];
                    const riskData = XLSX.utils.sheet_to_json(riskSheet);
                    
                    if (riskData.length > 0) {
                        const risk = riskData[0];
                        riskSettings = {
                            displayInR: risk['Display in R'] || false,
                            riskPerTradeAmount: parseFloat(risk['Risk Per Trade Amount']) || 0,
                            riskPerTradePercent: parseFloat(risk['Risk Per Trade Percent']) || 0,
                            riskPerDayAmount: parseFloat(risk['Risk Per Day Amount']) || 0,
                            riskPerDayPercent: parseFloat(risk['Risk Per Day Percent']) || 0,
                            riskPerWeekAmount: parseFloat(risk['Risk Per Week Amount']) || 0,
                            riskPerWeekPercent: parseFloat(risk['Risk Per Week Percent']) || 0,
                            riskPerMonthAmount: parseFloat(risk['Risk Per Month Amount']) || 0,
                            riskPerMonthPercent: parseFloat(risk['Risk Per Month Percent']) || 0
                        };
                        importedCount++;
                    }
                } catch (error) {
                    importErrors.push(`Risk Settings: ${error.message}`);
                }
            }
            
            // حفظ جميع البيانات المستوردة
            await saveTrades();
            await saveExpenses();
            await saveTradingPlan();
            await saveNoTradingDays();
            await saveAlertSettingsToDB(); // استخدام الدالة المعدلة
            await saveRiskSettings();
            
            // تحديث الواجهة
            renderCalendar();
            renderPlanSummary();
            updateAnalyticsChart();
            updateDaysStatistics();
            loadUserInfo();
            
            let message = `Successfully imported ${importedCount} items`;
            if (importErrors.length > 0) {
                message += ` with ${importErrors.length} errors:\n` + importErrors.join('\n');
            }
            
            alert(message);
            closeModal('importModal');
            
        } catch (error) {
            console.error('Error importing data:', error);
            alert('Error importing data: ' + error.message);
        }
    };
    
    reader.onerror = function() {
        alert('Error reading file');
    };
    
    reader.readAsArrayBuffer(file);
};

// JSON Export/Import for Mobile - محسّن
function addJSONOptions() {
    const exportModal = document.getElementById('exportModal');
    const importModal = document.getElementById('importModal');
    
    // إضافة إلى نافذة التصدير
    if (exportModal && !document.getElementById('jsonExportSection')) {
        const jsonSection = document.createElement('div');
        jsonSection.id = 'jsonExportSection';
        jsonSection.style.marginTop = '20px';
        jsonSection.style.paddingTop = '20px';
        jsonSection.style.borderTop = '1px solid var(--border-cell)';
        jsonSection.innerHTML = `
            <h4 style="color: var(--color-highlight); margin-bottom: 15px;">
                <i class="fas fa-mobile-alt"></i> Mobile-Friendly Options
            </h4>
            <div style="display: flex; gap: 10px; flex-direction: column;">
                <button type="button" onclick="exportToJSON()" style="padding: 12px; background-color: var(--color-profit); color: white; border: none; border-radius: 4px; cursor: pointer;">
                    <i class="fas fa-download"></i> Export to JSON (Complete Backup)
                </button>
            </div>
            <p style="font-size: 0.8em; color: var(--text-secondary); margin-top: 10px;">
                * JSON format includes ALL data and works better on mobile devices
            </p>
        `;
        
        const exportButton = document.querySelector('#exportModal .modal-content button[onclick="exportToExcel()"]');
        if (exportButton) {
            exportButton.parentNode.parentNode.insertBefore(jsonSection, exportButton.parentNode.nextSibling);
        }
    }
    
    // إضافة إلى نافذة الاستيراد
    if (importModal && !document.getElementById('jsonImportSection')) {
        const jsonSection = document.createElement('div');
        jsonSection.id = 'jsonImportSection';
        jsonSection.style.marginTop = '20px';
        jsonSection.style.paddingTop = '20px';
        jsonSection.style.borderTop = '1px solid var(--border-cell)';
        jsonSection.innerHTML = `
            <h4 style="color: var(--color-highlight); margin-bottom: 15px;">
                <i class="fas fa-mobile-alt"></i> Mobile-Friendly Options
            </h4>
            <div style="display: flex; gap: 10px; flex-direction: column;">
                <button type="button" onclick="openJSONImport()" style="padding: 12px; background-color: var(--color-highlight); color: white; border: none; border-radius: 4px; cursor: pointer;">
                    <i class="fas fa-upload"></i> Import from JSON (Complete Restore)
                </button>
            </div>
            <p style="font-size: 0.8em; color: var(--text-secondary); margin-top: 10px;">
                * JSON format restores ALL data including settings and preferences
            </p>
        `;
        
        const importButton = document.querySelector('#importModal .modal-content button[onclick="importFromExcel()"]');
        if (importButton) {
            importButton.parentNode.parentNode.insertBefore(jsonSection, importButton.parentNode.nextSibling);
        }
    }
}

function exportToJSON() {
    // حفظ جميع البيانات أولاً
    saveTrades();
    saveNoTradingDays();
    saveExpenses();
    saveTradingPlan();
    saveUserInfo();
    saveAlertSettingsToDB(); // استخدام الدالة المعدلة
    saveNotifications();
    saveRiskSettings();
    
    const dataToExport = {
        trades: trades,
        tradingPlan: tradingPlan,
        expenses: expenses,
        noTradingDays: noTradingDays,
        userInfo: userInfo,
        alertSettings: alertSettings,
        notifications: notifications,
        riskSettings: riskSettings,
        exportDate: new Date().toISOString(),
        version: '2.0'
    };

    const jsonString = JSON.stringify(dataToExport, null, 2);
    
    // إنشاء ملف للتحميل
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `trading_journal_complete_backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    alert('Complete backup exported successfully as JSON!');
}

function openJSONImport() {
    const jsonModal = document.createElement('div');
    jsonModal.className = 'modal';
    jsonModal.id = 'jsonImportModal';
    jsonModal.innerHTML = `
        <div class="modal-content" style="max-width: 600px;">
            <span class="close-btn" onclick="closeModal('jsonImportModal')">&times;</span>
            <h3><i class="fas fa-file-import"></i> Complete Restore from JSON</h3>
            <p style="color: var(--text-secondary); margin-bottom: 15px;">
                This will replace ALL current data with the imported backup:
            </p>
            <textarea id="jsonDataInput" rows="15" style="width: 100%; padding: 10px; border: 1px solid var(--border-cell); background-color: var(--bg-inactive); color: var(--text-primary); border-radius: 4px; font-family: monospace; font-size: 0.9em;" placeholder="Paste your complete JSON backup here..."></textarea>
            <div style="display: flex; gap: 10px; margin-top: 15px;">
                <button onclick="importFromJSON()" style="flex: 1; padding: 10px; background-color: var(--color-highlight); color: white; border: none; border-radius: 4px; cursor: pointer;">
                    <i class="fas fa-upload"></i> Restore Complete Backup
                </button>
                <button onclick="closeModal('jsonImportModal')" style="flex: 1; padding: 10px; background-color: var(--bg-inactive); color: var(--text-primary); border: 1px solid var(--border-cell); border-radius: 4px; cursor: pointer;">
                    Cancel
                </button>
            </div>
        </div>
    `;
    document.body.appendChild(jsonModal);
    jsonModal.style.display = 'flex';
}

async function importFromJSON() {
    const jsonInput = document.getElementById('jsonDataInput');
    if (!jsonInput || !jsonInput.value.trim()) {
        alert('Please paste JSON backup data first');
        return;
    }

    if (!confirm('⚠️ WARNING: This will replace ALL current data with the imported backup. Continue?')) {
        return;
    }

    try {
        const importedData = JSON.parse(jsonInput.value);
        
        // استبدال جميع البيانات
        trades = importedData.trades || [];
        tradingPlan = importedData.tradingPlan || tradingPlan;
        expenses = importedData.expenses || [];
        noTradingDays = importedData.noTradingDays || [];
        userInfo = importedData.userInfo || userInfo;
        alertSettings = importedData.alertSettings || alertSettings;
        notifications = importedData.notifications || [];
        riskSettings = importedData.riskSettings || riskSettings;

        // حفظ جميع البيانات
        await saveTrades();
        await saveTradingPlan();
        await saveExpenses();
        await saveNoTradingDays();
        await saveUserInfo();
        await saveAlertSettingsToDB(); // استخدام الدالة المعدلة
        await saveNotifications();
        await saveRiskSettings();

        // تحديث الواجهة
        renderCalendar();
        renderPlanSummary();
        updateAnalyticsChart();
        updateDaysStatistics();
        loadUserInfo();
        loadTheme();

        alert('Complete backup restored successfully!');
        closeModal('jsonImportModal');
        
    } catch (error) {
        console.error('Error importing JSON backup:', error);
        alert('Error importing backup: ' + error.message);
    }
}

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

// جعل الدالة تعمل تلقائياً عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', function() {
    // سيتم استدعاء addJSONOptions تلقائياً عند فتح النوافذ
});