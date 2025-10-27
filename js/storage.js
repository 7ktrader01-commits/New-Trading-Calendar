// js/storage.js
class TradingJournalDB {
    constructor() {
        this.dbName = 'TradingJournalDB';
        this.version = 5; // زيادة الإصدار إلى 5 لإضافة الحقول الجديدة
        this.db = null;
        this.init();
    }

    async init() {
        return new Promise((resolve, reject) => {
            // أولاً نحاول فتح قاعدة البيانات بدون تحديد إصدار لمعرفة الإصدار الحالي
            const versionRequest = indexedDB.open(this.dbName);
            
            versionRequest.onerror = () => reject(versionRequest.error);
            versionRequest.onsuccess = () => {
                const db = versionRequest.result;
                const currentVersion = db.version;
                db.close();
                
                // إذا كان الإصدار الحالي أكبر أو يساوي إصدارنا المطلوب، نفتح بدون ترقية
                if (currentVersion >= this.version) {
                    const openRequest = indexedDB.open(this.dbName, currentVersion);
                    
                    openRequest.onerror = () => reject(openRequest.error);
                    openRequest.onsuccess = () => {
                        this.db = openRequest.result;
                        resolve(this.db);
                    };
                } else {
                    // إذا كان الإصدار الحالي أقل، نفتح مع ترقية
                    const upgradeRequest = indexedDB.open(this.dbName, this.version);

                    upgradeRequest.onerror = () => reject(upgradeRequest.error);
                    upgradeRequest.onsuccess = () => {
                        this.db = upgradeRequest.result;
                        resolve(this.db);
                    };

                    upgradeRequest.onupgradeneeded = (event) => {
                        const db = event.target.result;
                        this.createObjectStores(db);
                    };
                }
            };
        });
    }

    createObjectStores(db) {
        // Create object stores for all data types
        if (!db.objectStoreNames.contains('trades')) {
            const tradesStore = db.createObjectStore('trades', { keyPath: 'id' });
            tradesStore.createIndex('date', 'date', { unique: false });
            tradesStore.createIndex('symbol', 'symbol', { unique: false });
            tradesStore.createIndex('strategy', 'strategy', { unique: false });
        } else {
            // تحديث مخزن التداولات الحالي لإضافة الفهرس الجديد
            try {
                const transaction = db.transaction(['trades'], 'readwrite');
                const tradesStore = transaction.objectStore('trades');
                if (!tradesStore.indexNames.contains('strategy')) {
                    tradesStore.createIndex('strategy', 'strategy', { unique: false });
                }
            } catch (error) {
                console.log('Cannot update trades store indexes:', error);
            }
        }

        if (!db.objectStoreNames.contains('userInfo')) {
            db.createObjectStore('userInfo', { keyPath: 'id' });
        }

        if (!db.objectStoreNames.contains('tradingPlan')) {
            db.createObjectStore('tradingPlan', { keyPath: 'id' });
        }

        if (!db.objectStoreNames.contains('noTradingDays')) {
            db.createObjectStore('noTradingDays', { keyPath: 'date' });
        }

        if (!db.objectStoreNames.contains('expenses')) {
            const expensesStore = db.createObjectStore('expenses', { keyPath: 'id' });
            expensesStore.createIndex('date', 'date', { unique: false });
        }

        if (!db.objectStoreNames.contains('alertSettings')) {
            db.createObjectStore('alertSettings', { keyPath: 'id' });
        }

        if (!db.objectStoreNames.contains('notifications')) {
            const notificationsStore = db.createObjectStore('notifications', { keyPath: 'id' });
            notificationsStore.createIndex('timestamp', 'timestamp', { unique: false });
        }

        if (!db.objectStoreNames.contains('theme')) {
            db.createObjectStore('theme', { keyPath: 'id' });
        }

        if (!db.objectStoreNames.contains('migration')) {
            db.createObjectStore('migration', { keyPath: 'id' });
        }

        // إضافة object store جديد لإعدادات المخاطر
        if (!db.objectStoreNames.contains('riskSettings')) {
            db.createObjectStore('riskSettings', { keyPath: 'id' });
        }
    }

    // Generic methods for all data types
    async getAll(storeName) {
        if (!this.db) {
            await this.init();
        }
        return new Promise((resolve, reject) => {
            try {
                const transaction = this.db.transaction([storeName], 'readonly');
                const store = transaction.objectStore(storeName);
                const request = store.getAll();

                request.onerror = () => reject(request.error);
                request.onsuccess = () => resolve(request.result || []);
            } catch (error) {
                reject(error);
            }
        });
    }

    async get(storeName, key) {
        if (!this.db) {
            await this.init();
        }
        return new Promise((resolve, reject) => {
            try {
                const transaction = this.db.transaction([storeName], 'readonly');
                const store = transaction.objectStore(storeName);
                const request = store.get(key);

                request.onerror = () => reject(request.error);
                request.onsuccess = () => resolve(request.result);
            } catch (error) {
                reject(error);
            }
        });
    }

    async put(storeName, data) {
        if (!this.db) {
            await this.init();
        }
        return new Promise((resolve, reject) => {
            try {
                const transaction = this.db.transaction([storeName], 'readwrite');
                const store = transaction.objectStore(storeName);
                const request = store.put(data);

                request.onerror = () => reject(request.error);
                request.onsuccess = () => resolve(request.result);
            } catch (error) {
                reject(error);
            }
        });
    }

    async add(storeName, data) {
        if (!this.db) {
            await this.init();
        }
        return new Promise((resolve, reject) => {
            try {
                const transaction = this.db.transaction([storeName], 'readwrite');
                const store = transaction.objectStore(storeName);
                const request = store.add(data);

                request.onerror = () => reject(request.error);
                request.onsuccess = () => resolve(request.result);
            } catch (error) {
                reject(error);
            }
        });
    }

    async delete(storeName, key) {
        if (!this.db) {
            await this.init();
        }
        return new Promise((resolve, reject) => {
            try {
                const transaction = this.db.transaction([storeName], 'readwrite');
                const store = transaction.objectStore(storeName);
                const request = store.delete(key);

                request.onerror = () => reject(request.error);
                request.onsuccess = () => {
                    console.log(`Successfully deleted item with key: ${key} from ${storeName}`);
                    resolve(request.result);
                };
            } catch (error) {
                console.error(`Error deleting item from ${storeName}:`, error);
                reject(error);
            }
        });
    }

    async clear(storeName) {
        if (!this.db) {
            await this.init();
        }
        return new Promise((resolve, reject) => {
            try {
                const transaction = this.db.transaction([storeName], 'readwrite');
                const store = transaction.objectStore(storeName);
                const request = store.clear();

                request.onerror = () => reject(request.error);
                request.onsuccess = () => resolve(request.result);
            } catch (error) {
                reject(error);
            }
        });
    }

    // Specific methods for trades
    async getTrades() {
        const trades = await this.getAll('trades');
        // تأكد من أن جميع الصفقات تحتوي على الحقول الجديدة
        return trades.map(trade => ({
            strategy: '',
            float: '',
            marketCap: '',
            broker: '',
            accountType: 'Demo',
            ...trade
        })) || [];
    }

    async saveTrade(trade) {
        // تأكد من وجود جميع الحقول الجديدة
        const updatedTrade = {
            strategy: '',
            float: '',
            marketCap: '',
            broker: '',
            accountType: 'Demo',
            ...trade
        };
        await this.put('trades', updatedTrade);
    }

    async deleteTrade(tradeId) {
        await this.delete('trades', tradeId);
    }

    async saveAllTrades(trades) {
        const transaction = this.db.transaction(['trades'], 'readwrite');
        const store = transaction.objectStore('trades');
        
        // Clear existing trades
        await this.clear('trades');
        
        // Add all new trades
        for (const trade of trades) {
            const updatedTrade = {
                strategy: '',
                float: '',
                marketCap: '',
                broker: '',
                accountType: 'Demo',
                ...trade
            };
            await this.put('trades', updatedTrade);
        }
    }

    // Specific methods for user info
    async getUserInfo() {
        const userInfo = await this.get('userInfo', 'current');
        return userInfo || { id: 'current', name: 'User Name', image: null };
    }

    async saveUserInfo(userInfo) {
        userInfo.id = 'current';
        await this.put('userInfo', userInfo);
    }

    // Specific methods for trading plan
    async getTradingPlan() {
        const plan = await this.get('tradingPlan', 'current');
        return plan || { 
            id: 'current', 
            capital: 10000, 
            weeklyTarget: 2, 
            monthlyTarget: 10, 
            yearlyTarget: 100 
        };
    }

    async saveTradingPlan(plan) {
        plan.id = 'current';
        await this.put('tradingPlan', plan);
    }

    // Specific methods for no trading days
    async getNoTradingDays() {
        const days = await this.getAll('noTradingDays');
        return days.map(day => day.date) || [];
    }

    async saveNoTradingDay(date) {
        await this.put('noTradingDays', { date: date });
    }

    async deleteNoTradingDay(date) {
        await this.delete('noTradingDays', date);
    }

    async saveAllNoTradingDays(days) {
        await this.clear('noTradingDays');
        for (const date of days) {
            await this.put('noTradingDays', { date: date });
        }
    }

    // Specific methods for expenses
    async getExpenses() {
        const expenses = await this.getAll('expenses');
        return expenses || [];
    }

    async saveExpense(expense) {
        if (!expense.id) {
            expense.id = Date.now() + Math.random();
        }
        await this.put('expenses', expense);
    }

    async deleteExpense(expenseId) {
        await this.delete('expenses', expenseId);
    }

    async saveAllExpenses(expenses) {
        await this.clear('expenses');
        for (const expense of expenses) {
            if (!expense.id) {
                expense.id = Date.now() + Math.random();
            }
            await this.put('expenses', expense);
        }
    }

    // Specific methods for alert settings
    async getAlertSettings() {
        const settings = await this.get('alertSettings', 'current');
        return settings || {
            id: 'current',
            expenseRatio: { enabled: true, value: 20 },
            monthlyLimit: { enabled: true, value: 500 },
            subscriptionReminder: { enabled: true, days: 3 },
            capitalAlert: { enabled: false, value: 1000 }
        };
    }

    async saveAlertSettings(settings) {
        settings.id = 'current';
        await this.put('alertSettings', settings);
    }

    // Specific methods for notifications
    async getNotifications() {
        const notifications = await this.getAll('notifications');
        return notifications || [];
    }

    async saveNotification(notification) {
        if (!notification.id) {
            notification.id = Date.now() + Math.random();
        }
        await this.put('notifications', notification);
    }

    async saveAllNotifications(notifications) {
        await this.clear('notifications');
        for (const notification of notifications) {
            if (!notification.id) {
                notification.id = Date.now() + Math.random();
            }
            await this.put('notifications', notification);
        }
    }

    async markAllNotificationsAsRead() {
        const notifications = await this.getNotifications();
        const updatedNotifications = notifications.map(notification => ({
            ...notification,
            read: true
        }));
        await this.saveAllNotifications(updatedNotifications);
    }

    async clearAllNotifications() {
        await this.clear('notifications');
    }

    // Specific methods for theme
    async getTheme() {
        const theme = await this.get('theme', 'current');
        return theme || { id: 'current', theme: 'dark' };
    }

    async saveTheme(theme) {
        await this.put('theme', { id: 'current', theme: theme });
    }

    // Specific methods for risk settings
    async getRiskSettings() {
        const settings = await this.get('riskSettings', 'current');
        return settings || {
            id: 'current',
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

    async saveRiskSettings(settings) {
        settings.id = 'current';
        await this.put('riskSettings', settings);
    }

    // Migration from localStorage (for backward compatibility)
    async migrateFromLocalStorage() {
        // Check if migration is needed
        const migrationDone = await this.get('migration', 'done');
        if (migrationDone && migrationDone.migrated) {
            console.log('Migration already completed');
            return;
        }

        try {
            console.log('Starting migration from localStorage to IndexedDB...');

            // Migrate trades
            const oldTrades = JSON.parse(localStorage.getItem('tradingJournal')) || [];
            if (oldTrades.length > 0) {
                console.log(`Migrating ${oldTrades.length} trades...`);
                await this.saveAllTrades(oldTrades);
                localStorage.removeItem('tradingJournal');
            }

            // Migrate user info
            const oldUserInfo = JSON.parse(localStorage.getItem('journalUserInfo'));
            if (oldUserInfo) {
                console.log('Migrating user info...');
                await this.saveUserInfo(oldUserInfo);
                localStorage.removeItem('journalUserInfo');
            }

            // Migrate trading plan
            const oldTradingPlan = JSON.parse(localStorage.getItem('tradingPlan'));
            if (oldTradingPlan) {
                console.log('Migrating trading plan...');
                await this.saveTradingPlan(oldTradingPlan);
                localStorage.removeItem('tradingPlan');
            }

            // Migrate no trading days
            const oldNoTradingDays = JSON.parse(localStorage.getItem('noTradingDays')) || [];
            if (oldNoTradingDays.length > 0) {
                console.log(`Migrating ${oldNoTradingDays.length} no trading days...`);
                await this.saveAllNoTradingDays(oldNoTradingDays);
                localStorage.removeItem('noTradingDays');
            }

            // Migrate expenses
            const oldExpenses = JSON.parse(localStorage.getItem('walletExpenses')) || [];
            if (oldExpenses.length > 0) {
                console.log(`Migrating ${oldExpenses.length} expenses...`);
                await this.saveAllExpenses(oldExpenses);
                localStorage.removeItem('walletExpenses');
            }

            // Migrate alert settings
            const oldAlertSettings = JSON.parse(localStorage.getItem('walletAlertSettings'));
            if (oldAlertSettings) {
                console.log('Migrating alert settings...');
                await this.saveAlertSettings(oldAlertSettings);
                localStorage.removeItem('walletAlertSettings');
            }

            // Migrate notifications
            const oldNotifications = JSON.parse(localStorage.getItem('tradingNotifications')) || [];
            if (oldNotifications.length > 0) {
                console.log(`Migrating ${oldNotifications.length} notifications...`);
                await this.saveAllNotifications(oldNotifications);
                localStorage.removeItem('tradingNotifications');
            }

            // Migrate theme
            const oldTheme = localStorage.getItem('theme');
            if (oldTheme) {
                console.log('Migrating theme...');
                await this.saveTheme(oldTheme);
                localStorage.removeItem('theme');
            }

            // Mark migration as done
            await this.put('migration', { id: 'done', migrated: true, migratedAt: new Date().toISOString() });

            console.log('Migration from localStorage to IndexedDB completed successfully');
        } catch (error) {
            console.error('Error during migration:', error);
            // Don't throw error, just log it
        }
    }

    // Method to delete database (for testing)
    async deleteDatabase() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.deleteDatabase(this.dbName);
            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
                this.db = null;
                resolve();
            };
        });
    }
}

// Create global instance
const tradingJournalDB = new TradingJournalDB();

// Global data variables (will be populated from IndexedDB)
let trades = [];
let userInfo = { name: 'User Name', image: null };
let tradingPlan = { 
    capital: 10000, 
    weeklyTarget: 2, 
    monthlyTarget: 10, 
    yearlyTarget: 100 
};
let noTradingDays = [];
let expenses = [];
let alertSettings = {
    expenseRatio: { enabled: true, value: 20 },
    monthlyLimit: { enabled: true, value: 500 },
    subscriptionReminder: { enabled: true, days: 3 },
    capitalAlert: { enabled: false, value: 1000 }
};
let notifications = [];
let riskSettings = {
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

// Data loading functions
async function loadAllData() {
    try {
        console.log('Loading all data from IndexedDB...');
        
        // Wait for database initialization
        await tradingJournalDB.init();
        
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

// Data saving functions
async function saveTrades() {
    try {
        // Clear all trades first to ensure no duplicates
        await tradingJournalDB.clear('trades');
        
        // Save all current trades
        for (const trade of trades) {
            await tradingJournalDB.saveTrade(trade);
        }
        console.log(`Successfully saved ${trades.length} trades to IndexedDB`);
    } catch (error) {
        console.error('Error saving trades:', error);
    }
}

async function saveUserInfo() {
    try {
        await tradingJournalDB.saveUserInfo(userInfo);
    } catch (error) {
        console.error('Error saving user info:', error);
    }
}

async function saveTradingPlan() {
    try {
        await tradingJournalDB.saveTradingPlan(tradingPlan);
    } catch (error) {
        console.error('Error saving trading plan:', error);
    }
}

async function saveNoTradingDays() {
    try {
        await tradingJournalDB.saveAllNoTradingDays(noTradingDays);
    } catch (error) {
        console.error('Error saving no trading days:', error);
    }
}

async function saveExpenses() {
    try {
        await tradingJournalDB.saveAllExpenses(expenses);
    } catch (error) {
        console.error('Error saving expenses:', error);
    }
}

async function saveAlertSettings() {
    try {
        await tradingJournalDB.saveAlertSettings(alertSettings);
    } catch (error) {
        console.error('Error saving alert settings:', error);
    }
}

async function saveNotifications() {
    try {
        await tradingJournalDB.saveAllNotifications(notifications);
    } catch (error) {
        console.error('Error saving notifications:', error);
    }
}

async function saveRiskSettings() {
    try {
        await tradingJournalDB.saveRiskSettings(riskSettings);
    } catch (error) {
        console.error('Error saving risk settings:', error);
    }
}

// Export for debugging
window.tradingJournalDB = tradingJournalDB;