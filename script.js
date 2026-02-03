// ====================================
// PLAYSTATION CAFE MANAGER - FULL SYSTEM
// ====================================

// Global State
let state = {
    devices: [],
    games: [],
    products: [],
    sessions: [],
    users: [],
    currentUser: null,
    settings: {
        currencySymbol: 'ج.م'
    },
    currentDevice: null,
    currentGameId: null,
    currentProductId: null,
    selectedGameMode: null,
    activeTimers: {}
};

// ====================================
// INITIALIZATION
// ====================================

function init() {
    loadFromStorage();
    initializeDefaultAdmin();
    checkLogin();
}

function initializeDefaultAdmin() {
    if (state.users.length === 0) {
        state.users.push({
            id: 1,
            username: 'admin',
            password: 'admin',
            fullname: 'المدير',
            role: 'admin',
            permissions: ['devices', 'games', 'products', 'inventory', 'reports', 'users', 'settings']
        });
        saveToStorage();
    }
}

function checkLogin() {
    const savedUser = localStorage.getItem('ps_current_user');
    if (savedUser) {
        state.currentUser = JSON.parse(savedUser);
        showMainApp();
    } else {
        showLoginScreen();
    }
}

function showLoginScreen() {
    document.getElementById('login-screen').classList.remove('hidden');
    document.getElementById('main-app').style.display = 'none';
}

function showMainApp() {
    document.getElementById('login-screen').classList.add('hidden');
    document.getElementById('main-app').style.display = 'block';
    
    initializeDevices();
    initializeDefaultGames();
    renderDevices();
    renderGames();
    renderProducts();
    renderInventory();
    renderUsers();
    setupEventListeners();
    updateStats();
    updateReport();
    updateUserInfo();
    applyPermissions();
    startTimerUpdates();
}

function initializeDevices() {
    if (state.devices.length === 0) {
        for (let i = 1; i <= 20; i++) {
            state.devices.push({
                id: i,
                name: `PS${i}`,
                status: 'available',
                session: null
            });
        }
        saveToStorage();
    }
}

function initializeDefaultGames() {
    if (state.games.length === 0) {
        state.games = [
            { id: 1, name: 'مالتي', price: 30, icon: '👥', type: 'multi', isDefault: true },
            { id: 2, name: 'فردي', price: 20, icon: '🎮', type: 'single', isDefault: true },
            { id: 3, name: 'بينج بونج', price: 15, icon: '🏓', type: 'other' },
            { id: 4, name: 'بلياردو', price: 25, icon: '🎱', type: 'other' }
        ];
        saveToStorage();
    }
}

// ====================================
// LOGIN & USER MANAGEMENT
// ====================================

function setupEventListeners() {
    // Login
    document.getElementById('login-btn').addEventListener('click', handleLogin);
    document.getElementById('login-password').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleLogin();
    });
    document.getElementById('logout-btn').addEventListener('click', handleLogout);
    
    // Navigation - Sidebar links
    document.querySelectorAll('.nav-item').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const page = link.dataset.page;
            switchPage(page);
        });
    });

    // Settings
    document.getElementById('save-settings-btn').addEventListener('click', saveSettings);
    document.getElementById('reset-data-btn').addEventListener('click', resetAllData);
    
    // Products
    document.getElementById('add-product-btn').addEventListener('click', () => {
        document.getElementById('product-name').value = '';
        document.getElementById('product-price').value = '';
        document.getElementById('product-cost').value = '';
        document.getElementById('product-quantity').value = '0';
        openModal('add-product-modal');
    });
    document.getElementById('save-product-btn').addEventListener('click', saveProduct);
    document.getElementById('update-product-btn').addEventListener('click', updateProduct);
    document.getElementById('confirm-restock-btn').addEventListener('click', confirmRestock);
    
    // Games
    document.getElementById('add-game-btn').addEventListener('click', () => {
        document.getElementById('game-name').value = '';
        document.getElementById('game-price').value = '';
        document.getElementById('game-icon').value = '🎮';
        openModal('add-game-modal');
    });
    document.getElementById('save-game-btn').addEventListener('click', saveGame);
    document.getElementById('update-game-btn').addEventListener('click', updateGame);
    
    // Users
    document.getElementById('add-user-btn').addEventListener('click', () => {
        document.getElementById('new-username').value = '';
        document.getElementById('new-password').value = '';
        document.getElementById('new-fullname').value = '';
        document.querySelectorAll('.permission-check').forEach(cb => cb.checked = false);
        openModal('add-user-modal');
    });
    document.getElementById('save-user-btn').addEventListener('click', saveUser);
    
    // Session type selector
    document.querySelectorAll('.type-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            
            const timedInput = document.getElementById('timed-input');
            if (this.dataset.type === 'timed') {
                timedInput.classList.remove('hidden');
            } else {
                timedInput.classList.add('hidden');
            }
        });
    });
    
    // Game mode selector
    document.querySelectorAll('.mode-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            state.selectedGameMode = this.dataset.mode;
        });
    });
    
    // Start session confirmation
    document.getElementById('confirm-start-btn').addEventListener('click', confirmStartSession);
    
    // Update settings display
    updateSettings();
}

function handleLogin() {
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;
    
    const user = state.users.find(u => u.username === username && u.password === password);
    
    if (user) {
        state.currentUser = user;
        localStorage.setItem('ps_current_user', JSON.stringify(user));
        showMainApp();
        showToast(`مرحباً ${user.fullname}`);
    } else {
        showToast('اسم المستخدم أو كلمة المرور غير صحيحة', 'error');
    }
}

function handleLogout() {
    if (confirm('هل تريد تسجيل الخروج؟')) {
        state.currentUser = null;
        localStorage.removeItem('ps_current_user');
        showLoginScreen();
    }
}

function updateUserInfo() {
    document.getElementById('current-user-name').textContent = state.currentUser.fullname;
    document.getElementById('current-user-role').textContent = state.currentUser.role === 'admin' ? 'مدير' : 'موظف';
}

function applyPermissions() {
    const permissions = state.currentUser.permissions;
    
    // Hide nav items based on permissions - Sidebar links
    const navMap = {
        'devices': 'devices',
        'games': 'games',
        'products': 'products',
        'inventory': 'inventory',
        'reports': 'report',
        'users': 'users',
        'settings': 'settings'
    };
    
    Object.keys(navMap).forEach(perm => {
        const navItem = document.querySelector(`.nav-item[data-page="${navMap[perm]}"]`);
        if (navItem) {
            if (permissions.includes(perm)) {
                navItem.classList.remove('hidden');
            } else {
                navItem.classList.add('hidden');
            }
        }
    });
    
    // Hide action buttons in pages
    if (!permissions.includes('games')) {
        const addGameBtn = document.getElementById('add-game-btn');
        if (addGameBtn) addGameBtn.style.display = 'none';
    }
    
    if (!permissions.includes('products')) {
        const addProductBtn = document.getElementById('add-product-btn');
        if (addProductBtn) addProductBtn.style.display = 'none';
    }
    
    if (!permissions.includes('users')) {
        const addUserBtn = document.getElementById('add-user-btn');
        if (addUserBtn) addUserBtn.style.display = 'none';
    }
}

function renderUsers() {
    if (!hasPermission('users')) return;
    
    const list = document.getElementById('users-list');
    list.innerHTML = '';
    
    state.users.forEach(user => {
        const item = document.createElement('div');
        item.className = 'user-item';
        
        const permissionText = user.role === 'admin' ? 'جميع الصلاحيات' : `${user.permissions.length} صلاحية`;
        
        item.innerHTML = `
            <div class="user-item-info">
                <div class="user-item-name">${user.fullname}</div>
                <div class="user-item-role">${user.username} - ${user.role === 'admin' ? 'مدير' : 'موظف'}</div>
                <div class="user-permissions">${permissionText}</div>
            </div>
            <div class="user-actions">
                ${user.role !== 'admin' ? `<button class="btn btn-danger btn-sm" onclick="deleteUser(${user.id})">🗑️</button>` : ''}
            </div>
        `;
        list.appendChild(item);
    });
}

function saveUser() {
    const username = document.getElementById('new-username').value.trim();
    const password = document.getElementById('new-password').value;
    const fullname = document.getElementById('new-fullname').value.trim();
    
    if (!username || !password || !fullname) {
        showToast('الرجاء إدخال جميع البيانات', 'error');
        return;
    }
    
    if (state.users.some(u => u.username === username)) {
        showToast('اسم المستخدم موجود بالفعل', 'error');
        return;
    }
    
    const permissions = Array.from(document.querySelectorAll('.permission-check:checked')).map(cb => cb.value);
    
    const user = {
        id: Date.now(),
        username: username,
        password: password,
        fullname: fullname,
        role: 'user',
        permissions: permissions
    };
    
    state.users.push(user);
    saveToStorage();
    renderUsers();
    closeModal('add-user-modal');
    showToast('تم إضافة المستخدم');
}

function deleteUser(userId) {
    if (confirm('حذف هذا المستخدم؟')) {
        state.users = state.users.filter(u => u.id !== userId);
        saveToStorage();
        renderUsers();
        showToast('تم حذف المستخدم');
    }
}

function hasPermission(perm) {
    return state.currentUser && (state.currentUser.role === 'admin' || state.currentUser.permissions.includes(perm));
}

// ====================================
// LOCAL STORAGE
// ====================================

function saveToStorage() {
    localStorage.setItem('playstation_cafe_state', JSON.stringify(state));
}

function loadFromStorage() {
    const saved = localStorage.getItem('playstation_cafe_state');
    if (saved) {
        state = JSON.parse(saved);
        // Restore Date objects
        state.sessions.forEach(session => {
            session.startTime = new Date(session.startTime);
            if (session.endTime) session.endTime = new Date(session.endTime);
            if (session.pausedAt) session.pausedAt = new Date(session.pausedAt);
        });
        state.devices.forEach(device => {
            if (device.session) {
                device.session.startTime = new Date(device.session.startTime);
                if (device.session.pausedAt) device.session.pausedAt = new Date(device.session.pausedAt);
            }
        });
    }
}

function resetAllData() {
    if (!hasPermission('settings')) {
        showToast('ليس لديك صلاحية', 'error');
        return;
    }
    
    if (confirm('⚠️ هذا سيحذف جميع البيانات. هل أنت متأكد؟')) {
        const currentUser = state.currentUser;
        localStorage.clear();
        state = {
            devices: [],
            games: [],
            products: [],
            sessions: [],
            users: [],
            currentUser: currentUser,
            settings: { currencySymbol: 'ج.م' },
            currentDevice: null,
            currentGameId: null,
            currentProductId: null,
            selectedGameMode: null,
            activeTimers: {}
        };
        initializeDefaultAdmin();
        initializeDevices();
        initializeDefaultGames();
        saveToStorage();
        localStorage.setItem('ps_current_user', JSON.stringify(currentUser));
        location.reload();
    }
}

// ====================================
// NAVIGATION
// ====================================

function switchPage(pageName) {
    const requiredPerm = {
        'devices': 'devices',
        'games': 'games',
        'products': 'products',
        'inventory': 'inventory',
        'report': 'reports',
        'users': 'users',
        'settings': 'settings'
    };
    
    if (requiredPerm[pageName] && !hasPermission(requiredPerm[pageName])) {
        showToast('ليس لديك صلاحية لهذه الصفحة', 'error');
        return;
    }
    
    // Update nav - Sidebar items
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    const activeItem = document.querySelector(`[data-page="${pageName}"]`);
    if (activeItem) activeItem.classList.add('active');
    
    // Update pages
    document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
    document.getElementById(`${pageName}-page`).classList.add('active');
    
    // Refresh content
    if (pageName === 'report') updateReport();
    else if (pageName === 'games') renderGames();
    else if (pageName === 'inventory') renderInventory();
    else if (pageName === 'users') renderUsers();
}

// ====================================
// DEVICES
// ====================================

function renderDevices() {
    const grid = document.getElementById('device-grid');
    grid.innerHTML = '';
    
    state.devices.forEach(device => {
        const card = createDeviceCard(device);
        grid.appendChild(card);
    });
    
    updateStats();
}

function createDeviceCard(device) {
    const div = document.createElement('div');
    const session = device.session;
    const status = session && session.isPaused ? 'paused' : device.status;
    div.className = `device-card ${status}`;
    
    const isAvailable = device.status === 'available';
    
    let timerHTML = '';
    let revenueHTML = '';
    let gameHTML = '';
    let actionsHTML = '';
    
    if (isAvailable) {
        actionsHTML = `
            <button class="btn btn-success btn-block" onclick="openStartModal(${device.id})">
                ▶️ بدء
            </button>
        `;
    } else {
        const game = state.games.find(g => g.id === session.gameId);
        const gameName = game ? game.name : 'غير معروف';
        
        const statusText = session.isPaused ? '⏸️ متوقف مؤقتاً' : '🔴 مشغول';
        
        timerHTML = `<div class="device-timer" id="timer-${device.id}">00:00</div>`;
        revenueHTML = `<div class="device-revenue" id="revenue-${device.id}">0 ${state.settings.currencySymbol}</div>`;
        gameHTML = `<div class="device-game">${gameName}</div>`;
        
        const pauseResumeBtn = session.isPaused ? 
            `<button class="btn btn-success btn-block" onclick="resumeSession(${device.id})">▶️ استئناف</button>` :
            `<button class="btn btn-warning btn-block" onclick="pauseSession(${device.id})">⏸️ إيقاف مؤقت</button>`;
        
        actionsHTML = `
            <button class="btn btn-danger btn-block" onclick="stopSession(${device.id})">
                ⏹️ إيقاف نهائي
            </button>
            ${pauseResumeBtn}
            <div class="device-actions-row">
                <button class="btn btn-warning btn-sm" onclick="addTime(${device.id})">
                    +5 دقائق
                </button>
                <button class="btn btn-secondary btn-sm" onclick="openSellProductModal(${device.id})">
                    🛒 بيع
                </button>
            </div>
            <button class="btn btn-secondary btn-block" onclick="openTransferModal(${device.id})">
                🔄 نقل
            </button>
        `;
    }
    
    div.innerHTML = `
        <div class="device-name">${device.name}</div>
        <div class="device-status ${status}">
            ${isAvailable ? '✅ متاح' : (session.isPaused ? '⏸️ متوقف مؤقتاً' : '🔴 مشغول')}
        </div>
        ${gameHTML}
        ${timerHTML}
        ${revenueHTML}
        <div class="device-actions">
            ${actionsHTML}
        </div>
    `;
    
    return div;
}

function updateStats() {
    const available = state.devices.filter(d => d.status === 'available').length;
    const busy = state.devices.filter(d => d.status === 'busy').length;
    
    document.getElementById('available-count').textContent = available;
    document.getElementById('busy-count').textContent = busy;
}

// ====================================
// SESSION MANAGEMENT
// ====================================

function openStartModal(deviceId) {
    if (!hasPermission('devices')) {
        showToast('ليس لديك صلاحية', 'error');
        return;
    }
    
    state.currentDevice = deviceId;
    state.selectedGameMode = null;
    
    // Reset mode buttons
    document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
    
    // Populate other games
    const select = document.getElementById('game-select');
    select.innerHTML = '<option value="">اختر لعبة أخرى...</option>';
    
    const otherGames = state.games.filter(g => g.type === 'other');
    otherGames.forEach(game => {
        const option = document.createElement('option');
        option.value = game.id;
        option.textContent = `${game.icon} ${game.name} - ${game.price} ${state.settings.currencySymbol}/ساعة`;
        select.appendChild(option);
    });
    
    document.getElementById('session-hours').value = 1;
    document.getElementById('session-minutes').value = 0;
    document.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
    document.querySelector('[data-type="timed"]').classList.add('active');
    document.getElementById('timed-input').classList.remove('hidden');
    
    openModal('start-modal');
}

function confirmStartSession() {
    const deviceId = state.currentDevice;
    const device = state.devices.find(d => d.id === deviceId);
    
    let gameId = null;
    
    // Check if mode button selected
    if (state.selectedGameMode) {
        const game = state.games.find(g => g.type === state.selectedGameMode);
        if (game) gameId = game.id;
    } else {
        // Check select dropdown
        gameId = parseInt(document.getElementById('game-select').value);
    }
    
    if (!gameId) {
        showToast('الرجاء اختيار لعبة', 'error');
        return;
    }
    
    const game = state.games.find(g => g.id === gameId);
    if (!game) return;
    
    const sessionType = document.querySelector('.type-btn.active').dataset.type;
    
    let totalMinutes = null;
    if (sessionType === 'timed') {
        const hours = parseInt(document.getElementById('session-hours').value) || 0;
        const minutes = parseInt(document.getElementById('session-minutes').value) || 0;
        totalMinutes = (hours * 60) + minutes;
        
        if (totalMinutes < 1) {
            showToast('الرجاء إدخال وقت صحيح', 'error');
            return;
        }
    }
    
    const session = {
        type: sessionType,
        startTime: new Date(),
        duration: totalMinutes,
        gameId: gameId,
        gameName: game.name,
        gamePrice: game.price,
        products: [],
        isPaused: false,
        pausedTime: 0
    };
    
    device.status = 'busy';
    device.session = session;
    
    saveToStorage();
    renderDevices();
    closeModal('start-modal');
    showToast(`تم بدء ${device.name}`);
}

function pauseSession(deviceId) {
    const device = state.devices.find(d => d.id === deviceId);
    if (!device || !device.session || device.session.isPaused) return;
    
    device.session.isPaused = true;
    device.session.pausedAt = new Date();
    
    saveToStorage();
    renderDevices();
    showToast(`تم إيقاف ${device.name} مؤقتاً`);
}

function resumeSession(deviceId) {
    const device = state.devices.find(d => d.id === deviceId);
    if (!device || !device.session || !device.session.isPaused) return;
    
    // Calculate paused duration and add to total paused time
    const pauseDuration = new Date() - device.session.pausedAt;
    device.session.pausedTime = (device.session.pausedTime || 0) + pauseDuration;
    
    device.session.isPaused = false;
    device.session.pausedAt = null;
    
    saveToStorage();
    renderDevices();
    showToast(`تم استئناف ${device.name}`);
}

function stopSession(deviceId) {
    const device = state.devices.find(d => d.id === deviceId);
    if (!device || !device.session) return;
    
    const session = device.session;
    const endTime = new Date();
    
    // Calculate actual working time (excluding paused time)
    let actualDuration = endTime - session.startTime;
    if (session.pausedTime) {
        actualDuration -= session.pausedTime;
    }
    if (session.isPaused && session.pausedAt) {
        actualDuration -= (endTime - session.pausedAt);
    }
    
    const durationHours = actualDuration / (1000 * 60 * 60);
    const sessionCost = durationHours * session.gamePrice;
    const productsCost = session.products.reduce((sum, p) => sum + p.price, 0);
    const productsProfitCost = session.products.reduce((sum, p) => sum + (p.price - p.cost), 0);
    const totalCost = sessionCost + productsCost;
    
    // Save to history
    const completedSession = {
        deviceName: device.name,
        gameName: session.gameName,
        startTime: session.startTime,
        endTime: endTime,
        duration: Math.round(actualDuration / 1000 / 60), // minutes
        sessionCost: sessionCost,
        products: session.products,
        productsCost: productsCost,
        productsProfit: productsProfitCost,
        total: totalCost,
        date: getTodayDate()
    };
    
    state.sessions.push(completedSession);
    
    // Clear device
    device.status = 'available';
    device.session = null;
    
    saveToStorage();
    renderDevices();
    showInvoice(completedSession);
    showToast(`${device.name} تم الإيقاف - ${totalCost.toFixed(2)} ${state.settings.currencySymbol}`);
}

function addTime(deviceId) {
    const device = state.devices.find(d => d.id === deviceId);
    if (!device || !device.session || device.session.type !== 'timed') return;
    
    device.session.duration += 5;
    saveToStorage();
    showToast(`تمت إضافة 5 دقائق لـ ${device.name}`);
}

function openTransferModal(deviceId) {
    state.currentDevice = deviceId;
    const container = document.getElementById('transfer-device-list');
    container.innerHTML = '';
    
    const availableDevices = state.devices.filter(d => d.status === 'available');
    
    if (availableDevices.length === 0) {
        container.innerHTML = '<div class="empty-state"><div class="empty-state-text">لا توجد أجهزة متاحة</div></div>';
    } else {
        availableDevices.forEach(device => {
            const btn = document.createElement('button');
            btn.className = 'device-select-btn';
            btn.textContent = device.name;
            btn.onclick = () => transferSession(deviceId, device.id);
            container.appendChild(btn);
        });
    }
    
    openModal('transfer-modal');
}

function transferSession(fromId, toId) {
    const fromDevice = state.devices.find(d => d.id === fromId);
    const toDevice = state.devices.find(d => d.id === toId);
    
    if (!fromDevice || !toDevice || !fromDevice.session) return;
    
    toDevice.session = fromDevice.session;
    toDevice.status = 'busy';
    
    fromDevice.session = null;
    fromDevice.status = 'available';
    
    saveToStorage();
    renderDevices();
    closeModal('transfer-modal');
    showToast(`تم النقل من ${fromDevice.name} إلى ${toDevice.name}`);
}

// ====================================
// TIMER UPDATES
// ====================================

function startTimerUpdates() {
    setInterval(() => {
        updateAllTimers();
    }, 1000);
}

function updateAllTimers() {
    state.devices.forEach(device => {
        if (device.status === 'busy' && device.session && !device.session.isPaused) {
            updateDeviceTimer(device);
        }
    });
}

function updateDeviceTimer(device) {
    const session = device.session;
    const now = new Date();
    
    // Calculate elapsed time excluding paused time
    let elapsed = now - session.startTime;
    if (session.pausedTime) {
        elapsed -= session.pausedTime;
    }
    
    const elapsedSeconds = Math.floor(elapsed / 1000);
    
    // Check if timed session expired
    if (session.type === 'timed') {
        const totalSeconds = session.duration * 60;
        const remaining = totalSeconds - elapsedSeconds;
        
        if (remaining <= 0) {
            stopSession(device.id);
            return;
        }
        
        const remainingHours = Math.floor(remaining / 3600);
        const remainingMinutes = Math.floor((remaining % 3600) / 60);
        const remainingSecondsDisplay = remaining % 60;
        
        const timerEl = document.getElementById(`timer-${device.id}`);
        if (timerEl) {
            if (remainingHours > 0) {
                timerEl.textContent = `${String(remainingHours).padStart(2, '0')}:${String(remainingMinutes).padStart(2, '0')}:${String(remainingSecondsDisplay).padStart(2, '0')}`;
            } else {
                timerEl.textContent = `${String(remainingMinutes).padStart(2, '0')}:${String(remainingSecondsDisplay).padStart(2, '0')}`;
            }
        }
    } else {
        // Open session
        const hours = Math.floor(elapsedSeconds / 3600);
        const minutes = Math.floor((elapsedSeconds % 3600) / 60);
        const seconds = elapsedSeconds % 60;
        
        const timerEl = document.getElementById(`timer-${device.id}`);
        if (timerEl) {
            if (hours > 0) {
                timerEl.textContent = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
            } else {
                timerEl.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
            }
        }
    }
    
    // Update revenue
    const hours = elapsed / (1000 * 60 * 60);
    const sessionCost = hours * session.gamePrice;
    const productsCost = session.products.reduce((sum, p) => sum + p.price, 0);
    const total = sessionCost + productsCost;
    
    const revenueEl = document.getElementById(`revenue-${device.id}`);
    if (revenueEl) {
        revenueEl.textContent = `${total.toFixed(2)} ${state.settings.currencySymbol}`;
    }
}

// ====================================
// GAMES MANAGEMENT
// ====================================

function renderGames() {
    if (!hasPermission('games')) return;
    
    const list = document.getElementById('game-list');
    list.innerHTML = '';
    
    const otherGames = state.games.filter(g => g.type === 'other');
    
    if (otherGames.length === 0) {
        list.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">🎮</div>
                <div class="empty-state-text">لا توجد ألعاب إضافية</div>
            </div>
        `;
        return;
    }
    
    otherGames.forEach(game => {
        const item = document.createElement('div');
        item.className = 'game-item';
        item.innerHTML = `
            <div class="game-icon-display">${game.icon}</div>
            <div class="game-info">
                <div class="game-name">${game.name}</div>
                <div class="game-price">${game.price} ${state.settings.currencySymbol} / ساعة</div>
            </div>
            <div class="game-actions">
                <button class="btn btn-warning btn-sm" onclick="editGame(${game.id})">✏️</button>
                <button class="btn btn-danger btn-sm" onclick="deleteGame(${game.id})">🗑️</button>
            </div>
        `;
        list.appendChild(item);
    });
}

function saveGame() {
    if (!hasPermission('games')) {
        showToast('ليس لديك صلاحية', 'error');
        return;
    }
    
    const name = document.getElementById('game-name').value.trim();
    const price = parseFloat(document.getElementById('game-price').value);
    const icon = document.getElementById('game-icon').value.trim() || '🎮';
    
    if (!name || isNaN(price) || price < 0) {
        showToast('الرجاء إدخال بيانات صحيحة', 'error');
        return;
    }
    
    const game = {
        id: Date.now(),
        name: name,
        price: price,
        icon: icon,
        type: 'other'
    };
    
    state.games.push(game);
    saveToStorage();
    renderGames();
    closeModal('add-game-modal');
    showToast('تم إضافة اللعبة');
}

function editGame(gameId) {
    if (!hasPermission('games')) {
        showToast('ليس لديك صلاحية', 'error');
        return;
    }
    
    const game = state.games.find(g => g.id === gameId);
    if (!game) return;
    
    state.currentGameId = gameId;
    document.getElementById('edit-game-name').value = game.name;
    document.getElementById('edit-game-price').value = game.price;
    document.getElementById('edit-game-icon').value = game.icon;
    
    openModal('edit-game-modal');
}

function updateGame() {
    const game = state.games.find(g => g.id === state.currentGameId);
    if (!game) return;
    
    const name = document.getElementById('edit-game-name').value.trim();
    const price = parseFloat(document.getElementById('edit-game-price').value);
    const icon = document.getElementById('edit-game-icon').value.trim() || '🎮';
    
    if (!name || isNaN(price) || price < 0) {
        showToast('الرجاء إدخال بيانات صحيحة', 'error');
        return;
    }
    
    game.name = name;
    game.price = price;
    game.icon = icon;
    
    saveToStorage();
    renderGames();
    renderDevices();
    closeModal('edit-game-modal');
    showToast('تم تحديث اللعبة');
}

function deleteGame(gameId) {
    if (!hasPermission('games')) {
        showToast('ليس لديك صلاحية', 'error');
        return;
    }
    
    const inUse = state.devices.some(d => d.session && d.session.gameId === gameId);
    
    if (inUse) {
        showToast('لا يمكن حذف لعبة قيد الاستخدام', 'error');
        return;
    }
    
    if (confirm('حذف هذه اللعبة؟')) {
        state.games = state.games.filter(g => g.id !== gameId);
        saveToStorage();
        renderGames();
        showToast('تم حذف اللعبة');
    }
}

function setGameIcon(icon) {
    document.getElementById('game-icon').value = icon;
}

function setEditGameIcon(icon) {
    document.getElementById('edit-game-icon').value = icon;
}

// ====================================
// PRODUCTS & INVENTORY
// ====================================

function renderProducts() {
    if (!hasPermission('products')) return;
    
    const list = document.getElementById('product-list');
    list.innerHTML = '';
    
    if (state.products.length === 0) {
        list.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">📦</div>
                <div class="empty-state-text">لا توجد منتجات مضافة</div>
            </div>
        `;
        return;
    }
    
    state.products.forEach(product => {
        const stockClass = product.quantity <= 5 ? 'low-stock' : '';
        const item = document.createElement('div');
        item.className = 'product-item';
        item.innerHTML = `
            <div class="product-info">
                <div class="product-name">${product.name}</div>
                <div class="product-price">${product.price} ${state.settings.currencySymbol}</div>
                <div class="product-stock ${stockClass}">المخزون: ${product.quantity}</div>
            </div>
            <div class="product-actions">
                <button class="btn btn-warning btn-sm" onclick="editProduct(${product.id})">✏️</button>
                <button class="btn btn-danger btn-sm" onclick="deleteProduct(${product.id})">🗑️</button>
            </div>
        `;
        list.appendChild(item);
    });
}

function renderInventory() {
    if (!hasPermission('inventory')) return;
    
    const totalProducts = state.products.length;
    const totalStock = state.products.reduce((sum, p) => sum + p.quantity, 0);
    const totalValue = state.products.reduce((sum, p) => sum + (p.cost * p.quantity), 0);
    
    document.getElementById('total-products-count').textContent = totalProducts;
    document.getElementById('total-stock-count').textContent = totalStock;
    document.getElementById('total-stock-value').textContent = `${totalValue.toFixed(2)} ${state.settings.currencySymbol}`;
    
    const list = document.getElementById('inventory-list');
    list.innerHTML = '';
    
    if (state.products.length === 0) {
        list.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">📦</div>
                <div class="empty-state-text">لا توجد منتجات في المخزون</div>
            </div>
        `;
        return;
    }
    
    state.products.forEach(product => {
        const profit = product.price - product.cost;
        const profitMargin = ((profit / product.price) * 100).toFixed(1);
        const stockValue = product.cost * product.quantity;
        const stockClass = product.quantity <= 5 ? 'low-stock' : '';
        
        const item = document.createElement('div');
        item.className = 'inventory-item';
        item.innerHTML = `
            <div class="inventory-header">
                <div class="inventory-item-name">${product.name}</div>
                <button class="btn btn-success btn-sm" onclick="openRestockModal(${product.id})">+ إعادة تخزين</button>
            </div>
            <div class="inventory-details">
                <div class="inventory-detail">
                    <span>الكمية:</span>
                    <span class="${stockClass}">${product.quantity}</span>
                </div>
                <div class="inventory-detail">
                    <span>سعر البيع:</span>
                    <span>${product.price} ${state.settings.currencySymbol}</span>
                </div>
                <div class="inventory-detail">
                    <span>سعر الشراء:</span>
                    <span>${product.cost} ${state.settings.currencySymbol}</span>
                </div>
                <div class="inventory-detail">
                    <span>هامش الربح:</span>
                    <span>${profitMargin}%</span>
                </div>
                <div class="inventory-detail">
                    <span>قيمة المخزون:</span>
                    <span>${stockValue.toFixed(2)} ${state.settings.currencySymbol}</span>
                </div>
            </div>
        `;
        list.appendChild(item);
    });
}

function saveProduct() {
    if (!hasPermission('products')) {
        showToast('ليس لديك صلاحية', 'error');
        return;
    }
    
    const name = document.getElementById('product-name').value.trim();
    const price = parseFloat(document.getElementById('product-price').value);
    const cost = parseFloat(document.getElementById('product-cost').value);
    const quantity = parseInt(document.getElementById('product-quantity').value) || 0;
    
    if (!name || isNaN(price) || price < 0 || isNaN(cost) || cost < 0) {
        showToast('الرجاء إدخال بيانات صحيحة', 'error');
        return;
    }
    
    const product = {
        id: Date.now(),
        name: name,
        price: price,
        cost: cost,
        quantity: quantity
    };
    
    state.products.push(product);
    saveToStorage();
    renderProducts();
    renderInventory();
    closeModal('add-product-modal');
    
    document.getElementById('product-name').value = '';
    document.getElementById('product-price').value = '';
    document.getElementById('product-cost').value = '';
    document.getElementById('product-quantity').value = '';
    
    showToast('تم إضافة المنتج');
}

function editProduct(productId) {
    if (!hasPermission('products')) {
        showToast('ليس لديك صلاحية', 'error');
        return;
    }
    
    const product = state.products.find(p => p.id === productId);
    if (!product) return;
    
    state.currentProductId = productId;
    document.getElementById('edit-product-name').value = product.name;
    document.getElementById('edit-product-price').value = product.price;
    document.getElementById('edit-product-cost').value = product.cost;
    
    openModal('edit-product-modal');
}

function updateProduct() {
    const product = state.products.find(p => p.id === state.currentProductId);
    if (!product) return;
    
    const name = document.getElementById('edit-product-name').value.trim();
    const price = parseFloat(document.getElementById('edit-product-price').value);
    const cost = parseFloat(document.getElementById('edit-product-cost').value);
    
    if (!name || isNaN(price) || price < 0 || isNaN(cost) || cost < 0) {
        showToast('الرجاء إدخال بيانات صحيحة', 'error');
        return;
    }
    
    product.name = name;
    product.price = price;
    product.cost = cost;
    
    saveToStorage();
    renderProducts();
    renderInventory();
    closeModal('edit-product-modal');
    showToast('تم تحديث المنتج');
}

function deleteProduct(productId) {
    if (!hasPermission('products')) {
        showToast('ليس لديك صلاحية', 'error');
        return;
    }
    
    if (confirm('حذف هذا المنتج؟')) {
        state.products = state.products.filter(p => p.id !== productId);
        saveToStorage();
        renderProducts();
        renderInventory();
        showToast('تم حذف المنتج');
    }
}

function openRestockModal(productId) {
    if (!hasPermission('inventory')) {
        showToast('ليس لديك صلاحية', 'error');
        return;
    }
    
    const product = state.products.find(p => p.id === productId);
    if (!product) return;
    
    state.currentProductId = productId;
    document.getElementById('restock-product-name').textContent = product.name;
    document.getElementById('restock-current-qty').textContent = product.quantity;
    document.getElementById('restock-quantity').value = '';
    
    openModal('restock-modal');
}

function confirmRestock() {
    const product = state.products.find(p => p.id === state.currentProductId);
    if (!product) return;
    
    const addQty = parseInt(document.getElementById('restock-quantity').value);
    
    if (isNaN(addQty) || addQty < 1) {
        showToast('الرجاء إدخال كمية صحيحة', 'error');
        return;
    }
    
    product.quantity += addQty;
    
    saveToStorage();
    renderInventory();
    renderProducts();
    closeModal('restock-modal');
    showToast(`تمت إضافة ${addQty} من ${product.name}`);
}

function openSellProductModal(deviceId) {
    if (!hasPermission('devices')) {
        showToast('ليس لديك صلاحية', 'error');
        return;
    }
    
    state.currentDevice = deviceId;
    const container = document.getElementById('product-selection');
    container.innerHTML = '';
    
    const availableProducts = state.products.filter(p => p.quantity > 0);
    
    if (availableProducts.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-text">لا توجد منتجات متاحة في المخزون</div>
            </div>
        `;
    } else {
        availableProducts.forEach(product => {
            const item = document.createElement('div');
            item.className = 'product-select-item';
            item.innerHTML = `
                <div class="product-select-info">
                    <div class="product-select-name">${product.name}</div>
                    <div class="product-select-price">${product.price} ${state.settings.currencySymbol}</div>
                    <div class="product-select-stock">متوفر: ${product.quantity}</div>
                </div>
                <button class="btn btn-success btn-sm" onclick="sellProduct(${product.id})">بيع</button>
            `;
            container.appendChild(item);
        });
    }
    
    openModal('sell-product-modal');
}

function sellProduct(productId) {
    const device = state.devices.find(d => d.id === state.currentDevice);
    const product = state.products.find(p => p.id === productId);
    
    if (!device || !device.session || !product) return;
    
    if (product.quantity <= 0) {
        showToast('المنتج غير متوفر في المخزون', 'error');
        return;
    }
    
    device.session.products.push({
        id: product.id,
        name: product.name,
        price: product.price,
        cost: product.cost
    });
    
    product.quantity--;
    
    saveToStorage();
    renderProducts();
    renderInventory();
    closeModal('sell-product-modal');
    showToast(`تمت إضافة ${product.name} إلى ${device.name}`);
}

// ====================================
// INVOICE
// ====================================

function showInvoice(session) {
    const container = document.getElementById('invoice-details');
    
    let productsHTML = '';
    if (session.products.length > 0) {
        productsHTML = `
            <div class="invoice-products">
                <h3>المنتجات</h3>
                ${session.products.map(p => `
                    <div class="invoice-row">
                        <span>${p.name}</span>
                        <span>${p.price.toFixed(2)} ${state.settings.currencySymbol}</span>
                    </div>
                `).join('')}
            </div>
        `;
    }
    
    container.innerHTML = `
        <div class="invoice-row">
            <span>الجهاز:</span>
            <span><strong>${session.deviceName}</strong></span>
        </div>
        <div class="invoice-row">
            <span>اللعبة:</span>
            <span><strong>${session.gameName}</strong></span>
        </div>
        <div class="invoice-row">
            <span>المدة:</span>
            <span>${session.duration} دقيقة</span>
        </div>
        <div class="invoice-row">
            <span>تكلفة الجلسة:</span>
            <span>${session.sessionCost.toFixed(2)} ${state.settings.currencySymbol}</span>
        </div>
        ${productsHTML}
        <div class="invoice-row">
            <span>تكلفة المنتجات:</span>
            <span>${session.productsCost.toFixed(2)} ${state.settings.currencySymbol}</span>
        </div>
        <div class="invoice-row total">
            <span>الإجمالي:</span>
            <span>${session.total.toFixed(2)} ${state.settings.currencySymbol}</span>
        </div>
    `;
    
    openModal('invoice-modal');
}

// ====================================
// REPORT
// ====================================

function updateReport() {
    if (!hasPermission('reports')) return;
    
    const today = getTodayDate();
    document.getElementById('report-date').textContent = today;
    
    const todaySessions = state.sessions.filter(s => s.date === today);
    
    const totalRevenue = todaySessions.reduce((sum, s) => sum + s.total, 0);
    const productRevenue = todaySessions.reduce((sum, s) => sum + s.productsCost, 0);
    const productsProfit = todaySessions.reduce((sum, s) => sum + (s.productsProfit || 0), 0);
    const netProfit = totalRevenue - productRevenue + productsProfit;
    const activeSessions = state.devices.filter(d => d.status === 'busy').length;
    
    document.getElementById('total-revenue').textContent = `${totalRevenue.toFixed(2)} ${state.settings.currencySymbol}`;
    document.getElementById('total-sessions').textContent = todaySessions.length;
    document.getElementById('product-revenue').textContent = `${productRevenue.toFixed(2)} ${state.settings.currencySymbol}`;
    document.getElementById('net-profit').textContent = `${productsProfit.toFixed(2)} ${state.settings.currencySymbol}`;
    document.getElementById('active-sessions').textContent = activeSessions;
    
    renderSessionHistory(todaySessions);
}

function renderSessionHistory(sessions) {
    const container = document.getElementById('session-list');
    
    if (sessions.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">📋</div>
                <div class="empty-state-text">لا توجد جلسات اليوم</div>
            </div>
        `;
        return;
    }
    
    container.innerHTML = '';
    
    const sorted = [...sessions].sort((a, b) => b.endTime - a.endTime);
    
    sorted.forEach(session => {
        const item = document.createElement('div');
        item.className = 'session-item';
        
        const startTime = formatTime(session.startTime);
        const endTime = formatTime(session.endTime);
        
        let productsText = '';
        if (session.products.length > 0) {
            productsText = ` + ${session.products.length} منتج`;
        }
        
        item.innerHTML = `
            <div class="session-header">
                <div class="session-device">${session.deviceName} - ${session.gameName}</div>
                <div class="session-amount">${session.total.toFixed(2)} ${state.settings.currencySymbol}</div>
            </div>
            <div class="session-details">
                ${startTime} - ${endTime} (${session.duration} دقيقة)${productsText}
            </div>
        `;
        
        container.appendChild(item);
    });
}

// ====================================
// SETTINGS
// ====================================

function updateSettings() {
    document.getElementById('currency-symbol').value = state.settings.currencySymbol;
}

function saveSettings() {
    if (!hasPermission('settings')) {
        showToast('ليس لديك صلاحية', 'error');
        return;
    }
    
    const currency = document.getElementById('currency-symbol').value.trim();
    
    if (!currency) {
        showToast('الرجاء إدخال رمز العملة', 'error');
        return;
    }
    
    state.settings.currencySymbol = currency;
    saveToStorage();
    
    renderDevices();
    renderGames();
    renderProducts();
    renderInventory();
    updateReport();
    
    showToast('تم حفظ الإعدادات');
}

// ====================================
// MODALS
// ====================================

function openModal(modalId) {
    document.getElementById(modalId).classList.add('active');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

// ====================================
// UTILITIES
// ====================================

function getTodayDate() {
    const now = new Date();
    return now.toISOString().split('T')[0];
}

function formatTime(date) {
    const d = new Date(date);
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
}

function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// ====================================
// START APP
// ====================================

document.addEventListener('DOMContentLoaded', init);
