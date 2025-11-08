// Global state - Gerçek File System Access API ile
let state = {
    currentUser: null,
    projects: [],
    definitions: {
        currencies: [{code: 'TRY', name: 'Türk Lirası', symbol: '₺', rate: 1.0}],
        hierarchy: {
            level1: [],
            level2: [],
            level3: [],
            level4: []
        },
        hierarchyLabels: {
            level1: 'Seviye 1',
            level2: 'Seviye 2', 
            level3: 'Seviye 3',
            level4: 'Seviye 4'
        },
        statuses: [
            {id: '1', name: 'Planlama', color: '#6c757d', background: '', isDefaultStart: true, isDefaultEnd: false},
            {id: '2', name: 'Devam Ediyor', color: '#4361ee', background: '', isDefaultStart: false, isDefaultEnd: false},
            {id: '3', name: 'Tamamlandı', color: '#4cc9f0', background: '', isDefaultStart: false, isDefaultEnd: true},
            {id: '4', name: 'Askıda', color: '#f8961e', background: '', isDefaultStart: false, isDefaultEnd: false}
        ],
        users: [
            {id: '1', username: 'admin', password: 'admin', fullName: 'Sistem Yöneticisi', role: 'admin', createdAt: new Date().toISOString()},
            {id: '2', username: 'user1', password: '1234', fullName: 'Proje Yöneticisi', role: 'user', createdAt: new Date().toISOString()}
        ],
        folders: [
            {id: '1', order: 1, name: '01_Dokümanlar', description: 'Proje dokümanları ve evraklar'},
            {id: '2', order: 2, name: '02_Faturalar', description: 'Projeye ait faturalar'},
            {id: '3', order: 3, name: '03_Sözleşmeler', description: 'Proje sözleşmeleri'},
            {id: '4', order: 4, name: '04_Raporlar', description: 'Proje raporları'},
            {id: '5', order: 5, name: '05_Resimler', description: 'Proje fotoğrafları'}
        ]
    },
    settings: {
        theme: 'light',
        language: 'tr',
        autoLock: 10,
        backupFrequency: 'daily',
        backupCount: 10
    },
    security: {
        userSettings: {},
        globalSettings: {
            maxLoginAttempts: 3,
            sessionTimeout: 30
        }
    },
    folderHandles: {
        data: null,
        projects: null
    },
    backupHistory: []
};

// DOM Elements
const elements = {};

// File System API desteği kontrolü
const isFileSystemSupported = 'showDirectoryPicker' in window;

// ===== KLASÖR KONFİGÜRASYON YÖNETİMİ =====
const FolderConfigManager = {
    configFile: 'folder_config.json',
    
    async saveFolderConfig() {
        if (!state.folderHandles.data) return false;
        
        const config = {
            dataFolder: state.folderHandles.data.name,
            projectsFolder: state.folderHandles.projects.name,
            selectedAt: new Date().toISOString(),
            version: '1.0'
        };
        
        try {
            const jsonData = JSON.stringify(config, null, 2);
            
            if (isFileSystemSupported) {
                const fileHandle = await state.folderHandles.data.getFileHandle(this.configFile, { create: true });
                const writable = await fileHandle.createWritable();
                await writable.write(jsonData);
                await writable.close();
            }
            
            // LocalStorage'da da yedekle
            localStorage.setItem('folderConfig', jsonData);
            return true;
        } catch (error) {
            console.error('Klasör config kaydedilirken hata:', error);
            return false;
        }
    },

    async loadFolderConfig() {
        try {
            let config = null;
            
            // Önce FileSystem'den dene
            if (isFileSystemSupported && state.folderHandles.data) {
                try {
                    const fileHandle = await state.folderHandles.data.getFileHandle(this.configFile);
                    const file = await fileHandle.getFile();
                    const content = await file.text();
                    config = JSON.parse(content);
                } catch (e) {
                    // Dosya yok, localStorage'dan dene
                    const saved = localStorage.getItem('folderConfig');
                    if (saved) config = JSON.parse(saved);
                }
            } else {
                // LocalStorage'dan yükle
                const saved = localStorage.getItem('folderConfig');
                if (saved) config = JSON.parse(saved);
            }
            
            return config;
        } catch (error) {
            console.error('Klasör config yüklenirken hata:', error);
            return null;
        }
    },

    async verifyFolderAccess() {
        if (!isFileSystemSupported) return true;
        
        try {
            if (state.folderHandles.data) {
                await state.folderHandles.data.getFileHandle(this.configFile, { create: false });
                return true;
            }
        } catch (error) {
            console.log('Klasör erişimi doğrulanamadı:', error);
        }
        return false;
    }
};

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    initializeElements();
    loadAllData();
    setupEventListeners();
    checkFolderPermissions();
    
    // YENİ: Klasör seçim modalına veri yükleme butonları ekle
    setTimeout(() => {
        addDataButtonsToFolderModal();
    }, 500);
});

function initializeElements() {
    elements.pages = {
        login: document.getElementById('page-login'),
        dashboard: document.getElementById('page-dashboard'),
        projeler: document.getElementById('page-projeler'),
        yeni: document.getElementById('page-yeni'),
        detay: document.getElementById('page-detay'),
        takvim: document.getElementById('page-takvim'),
        rehber: document.getElementById('page-rehber'),
        yedekleme: document.getElementById('page-yedekleme'),
        ayarlar: document.getElementById('page-ayarlar')
    };

    elements.folderModal = {
        modal: document.getElementById('folderSelectionModal'),
        dataFolderPath: document.getElementById('dataFolderPath'),
        projectFolderPath: document.getElementById('projectFolderPath'),
        btnSelectDataFolder: document.getElementById('btnSelectDataFolder'),
        btnSelectProjectFolder: document.getElementById('btnSelectProjectFolder'),
        btnConfirm: document.getElementById('btnConfirmFolderSelection'),
        btnCancel: document.getElementById('btnCancelFolderSelection'),
        dataFolderStatus: document.getElementById('dataFolderStatus'),
        projectFolderStatus: document.getElementById('projectFolderStatus')
    };

    elements.login = {
        user: document.getElementById('loginUser'),
        pin: document.getElementById('loginPin'),
        remember: document.getElementById('rememberMe'),
        msg: document.getElementById('loginMsg'),
        btnLogin: document.getElementById('btnLogin'),
        btnCancel: document.getElementById('btnCancel')
    };

    elements.themeToggle = document.getElementById('themeToggle');
    elements.languageToggle = document.getElementById('languageToggle');
    
    elements.uiDataLoc = document.getElementById('uiDataLoc');
    elements.uiProjRoot = document.getElementById('uiProjRoot');
    elements.uiUser = document.getElementById('uiUser');
    elements.btnLock = document.getElementById('btnLock');
    
    elements.themeSelect = document.getElementById('themeSelect');
    elements.autoLock = document.getElementById('autoLock');
    elements.newPin = document.getElementById('newPin');
    elements.btnSaveTheme = document.getElementById('btnSaveTheme');
    elements.btnSaveSecurity = document.getElementById('btnSaveSecurity');
    elements.btnSaveDefinitions = document.getElementById('btnSaveDefinitions');
    
    elements.btnAddCurrency = document.getElementById('btnAddCurrency');
    elements.btnAddStatus = document.getElementById('btnAddStatus');
    elements.btnAddUser = document.getElementById('btnAddUser');
    elements.btnAddFolder = document.getElementById('btnAddFolder');
}

// YENİ: Klasör seçim modalına veri butonları ekle
function addDataButtonsToFolderModal() {
    const folderModalContent = document.querySelector('.folder-modal-content');
    if (!folderModalContent) return;

    // Mevcut içeriği kontrol et, zaten eklenmişse tekrar ekleme
    if (document.getElementById('dataManagementSection')) return;

    const dataManagementHtml = `
        <div class="mb-4" id="dataManagementSection">
            <div class="d-flex align-items-center justify-content-between mb-3">
                <div>
                    <h6 class="mb-1">Veri Yönetimi</h6>
                    <small class="text-muted">Mevcut verileri yükleyin veya yeni oluşturun</small>
                </div>
            </div>
            <div class="btn-group w-100">
                <button class="btn btn-outline-success" id="btnCheckExistingData">
                    <i class="bi bi-search"></i> Veri Kontrol Et
                </button>
                <button class="btn btn-outline-primary" id="btnImportData">
                    <i class="bi bi-download"></i> Veri Yükle
                </button>
                <button class="btn btn-outline-warning" id="btnExportData">
                    <i class="bi bi-upload"></i> Veri Kaydet
                </button>
            </div>
            <div id="dataStatus" class="mt-2 small text-muted"></div>
        </div>
    `;

    // Backup yükleme bölümünden önce ekle
    const backupSection = folderModalContent.querySelector('.mb-4:last-child');
    if (backupSection) {
        backupSection.insertAdjacentHTML('beforebegin', dataManagementHtml);
    } else {
        folderModalContent.insertAdjacentHTML('beforeend', dataManagementHtml);
    }

    // Event listener'ları ekle
    document.getElementById('btnCheckExistingData')?.addEventListener('click', checkExistingData);
    document.getElementById('btnImportData')?.addEventListener('click', importAllData);
    document.getElementById('btnExportData')?.addEventListener('click', exportAllData);

    // Mevcut verileri kontrol et
    setTimeout(() => {
        DataImportExport.checkExistingData().then(result => {
            const dataStatus = document.getElementById('dataStatus');
            if (dataStatus) {
                if (result && result.exists) {
                    dataStatus.innerHTML = `<span class="text-success">✅ Veri dosyası bulundu: ${result.counts.projects} proje, ${result.counts.contacts} kişi</span>`;
                } else {
                    dataStatus.innerHTML = '<span class="text-warning">⚠️ Kayıtlı veri bulunamadı</span>';
                }
            }
        });
    }, 1000);
}

// Tüm verileri yükle
async function loadAllData() {
    // Önce klasör konfigürasyonunu yükle
    const folderConfig = await FolderConfigManager.loadFolderConfig();
    if (folderConfig) {
        state.folderHandles.data = { name: folderConfig.dataFolder };
        state.folderHandles.projects = { name: folderConfig.projectsFolder };
        
        // Klasör erişimini doğrula
        const hasAccess = await FolderConfigManager.verifyFolderAccess();
        if (!hasAccess) {
            state.folderHandles.data = null;
            state.folderHandles.projects = null;
        }
    }

    // YENİ: Otomatik veri yükleme
    await DataImportExport.autoLoadDataOnStartup();

    const savedSettings = localStorage.getItem('appSettings');
    if (savedSettings) {
        try {
            state.settings = { ...state.settings, ...JSON.parse(savedSettings) };
        } catch (e) {
            console.error('Ayarlar yüklenirken hata:', e);
        }
    }

    const savedDefinitions = localStorage.getItem('appDefinitions');
    if (savedDefinitions) {
        try {
            // YENİ: Sadece boş olan tanımlamaları doldur
            if (state.definitions.currencies.length === 0) {
                state.definitions = { ...state.definitions, ...JSON.parse(savedDefinitions) };
            }
        } catch (e) {
            console.error('Tanımlamalar yüklenirken hata:', e);
        }
    }

    const savedSecurity = localStorage.getItem('securitySettings');
    if (savedSecurity) {
        try {
            state.security = { ...state.security, ...JSON.parse(savedSecurity) };
        } catch (e) {
            console.error('Güvenlik ayarları yüklenirken hata:', e);
        }
    }

    const savedProjects = localStorage.getItem('appProjects');
    if (savedProjects) {
        try {
            // YENİ: Sadece boşsa yükle
            if (state.projects.length === 0) {
                state.projects = JSON.parse(savedProjects);
            }
        } catch (e) {
            console.error('Projeler yüklenirken hata:', e);
        }
    }

    const savedBackupHistory = localStorage.getItem('backupHistory');
    if (savedBackupHistory) {
        try {
            state.backupHistory = JSON.parse(savedBackupHistory);
        } catch (e) {
            console.error('Yedek geçmişi yüklenirken hata:', e);
        }
    }

    await loadFolderHandles();
    await FileSystemManager.loadSystemDefinitions();
    
    applySettings();
    loadDefinitionsToUI();
}

// Klasör handle'larını yükle
async function loadFolderHandles() {
    if (!isFileSystemSupported) {
        return;
    }

    try {
        const dataHandleJson = localStorage.getItem('dataFolderHandle');
        if (dataHandleJson) {
            try {
                const handleData = JSON.parse(dataHandleJson);
                state.folderHandles.data = { name: handleData.name || 'Data_Folder' };
            } catch (e) {
                console.log('Data klasör handle yüklenemedi');
            }
        }

        const projectsHandleJson = localStorage.getItem('projectsFolderHandle');
        if (projectsHandleJson) {
            try {
                const handleData = JSON.parse(projectsHandleJson);
                state.folderHandles.projects = { name: handleData.name || 'Projects_Folder' };
            } catch (e) {
                console.log('Projeler klasör handle yüklenemedi');
            }
        }
    } catch (error) {
        console.error('Klasör handleları yüklenirken hata:', error);
    }
}

// Klasör izinlerini kontrol et
async function checkFolderPermissions() {
    if (!isFileSystemSupported) {
        setupDemoMode();
        return;
    }

    if (state.folderHandles.data && state.folderHandles.projects) {
        updateFolderUI();
        showLoginPage();
    } else {
        showFolderSelectionModal();
    }
}

// Demo mod (File System API desteklenmiyorsa)
function setupDemoMode() {
    state.folderHandles.data = { name: 'Demo_Data_Folder' };
    state.folderHandles.projects = { name: 'Demo_Projects_Folder' };
    updateFolderUI();
    showLoginPage();
}

function showFolderSelectionModal() {
    if (elements.folderModal.modal) {
        elements.folderModal.modal.style.display = 'flex';
    }
    hideAllPages();
    updateFolderSelectionUI();
}

function hideFolderSelectionModal() {
    if (elements.folderModal.modal) {
        elements.folderModal.modal.style.display = 'none';
    }
}

function updateFolderSelectionUI() {
    if (elements.folderModal.dataFolderPath && state.folderHandles.data) {
        elements.folderModal.dataFolderPath.textContent = state.folderHandles.data.name;
    }
    if (elements.folderModal.dataFolderStatus) {
        elements.folderModal.dataFolderStatus.textContent = state.folderHandles.data ? 'Seçildi' : 'Bekleniyor';
        elements.folderModal.dataFolderStatus.className = state.folderHandles.data ? 
            'status-badge status-success' : 'status-badge status-warning';
    }

    if (elements.folderModal.projectFolderPath && state.folderHandles.projects) {
        elements.folderModal.projectFolderPath.textContent = state.folderHandles.projects.name;
    }
    if (elements.folderModal.projectFolderStatus) {
        elements.folderModal.projectFolderStatus.textContent = state.folderHandles.projects ? 'Seçildi' : 'Bekleniyor';
        elements.folderModal.projectFolderStatus.className = state.folderHandles.projects ? 
            'status-badge status-success' : 'status-badge status-warning';
    }

    checkFolderSelection();
}

function updateFolderUI() {
    if (elements.uiDataLoc && state.folderHandles.data) {
        elements.uiDataLoc.textContent = state.folderHandles.data.name;
    }
    if (elements.uiProjRoot && state.folderHandles.projects) {
        elements.uiProjRoot.textContent = state.folderHandles.projects.name;
    }
}

// Event Listeners
function setupEventListeners() {
    setupFolderSelectionEvents();
    setupThemeAndLanguageEvents();
    
    document.querySelectorAll('[data-route]').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const route = e.target.closest('[data-route]').getAttribute('data-route');
            showPage(route);
        });
    });

    if (elements.login.btnLogin) {
        elements.login.btnLogin.addEventListener('click', handleLogin);
    }
    
    if (elements.login.btnCancel) {
        elements.login.btnCancel.addEventListener('click', () => {
            if (elements.login.user) elements.login.user.value = '';
            if (elements.login.pin) elements.login.pin.value = '';
            if (elements.login.msg) elements.login.msg.textContent = '';
        });
    }

    if (elements.btnLock) {
        elements.btnLock.addEventListener('click', lockApp);
    }

    const btnCreate = document.getElementById('btnCreate');
    if (btnCreate) {
        btnCreate.addEventListener('click', createNewProject);
    }

    const btnCreateBackup = document.getElementById('btnCreateBackup');
    if (btnCreateBackup) {
        btnCreateBackup.addEventListener('click', createBackup);
    }

    setupSettingsEvents();
    setupDefinitionEvents();
}

// Tema ve Dil Seçici Eventleri
function setupThemeAndLanguageEvents() {
    if (elements.themeToggle) {
        elements.themeToggle.addEventListener('change', function() {
            const isDark = this.checked;
            state.settings.theme = isDark ? 'dark' : 'light';
            document.body.setAttribute('data-theme', state.settings.theme);
            saveSettings();
            updateThemeToggleUI();
        });
    }

    if (elements.languageToggle) {
        elements.languageToggle.addEventListener('change', function() {
            const isEnglish = this.checked;
            state.settings.language = isEnglish ? 'en' : 'tr';
            saveSettings();
            applyLanguage();
            updateLanguageToggleUI();
        });
    }
}

// Ayarlar Eventleri
function setupSettingsEvents() {
    if (elements.btnSaveTheme) {
        elements.btnSaveTheme.addEventListener('click', saveThemeSettings);
    }

    if (elements.btnSaveSecurity) {
        elements.btnSaveSecurity.addEventListener('click', saveSecuritySettings);
    }

    if (elements.btnSaveDefinitions) {
        elements.btnSaveDefinitions.addEventListener('click', saveAllDefinitions);
    }
}

// Sistem Tanımları Eventleri
function setupDefinitionEvents() {
    if (elements.btnAddCurrency) {
        elements.btnAddCurrency.addEventListener('click', showAddCurrencyModal);
    }

    if (elements.btnAddStatus) {
        elements.btnAddStatus.addEventListener('click', showAddStatusModal);
    }

    if (elements.btnAddUser) {
        elements.btnAddUser.addEventListener('click', showAddUserModal);
    }

    if (elements.btnAddFolder) {
        elements.btnAddFolder.addEventListener('click', showAddFolderModal);
    }

    document.getElementById('btnSaveCurrency')?.addEventListener('click', saveCurrency);
    document.getElementById('btnSaveStatus')?.addEventListener('click', saveStatus);
    document.getElementById('btnSaveUser')?.addEventListener('click', saveUser);
    document.getElementById('btnSaveFolder')?.addEventListener('click', saveFolder);
    document.getElementById('btnSaveHierarchy')?.addEventListener('click', saveHierarchy);
    document.getElementById('btnSaveHierarchyLabels')?.addEventListener('click', saveHierarchyLabels);
}

// Klasör seçim eventleri
function setupFolderSelectionEvents() {
    if (elements.folderModal.btnSelectDataFolder) {
        elements.folderModal.btnSelectDataFolder.addEventListener('click', async () => {
            await selectDataFolder();
        });
    }

    if (elements.folderModal.btnSelectProjectFolder) {
        elements.folderModal.btnSelectProjectFolder.addEventListener('click', async () => {
            await selectProjectsFolder();
        });
    }

    if (elements.folderModal.btnConfirm) {
        elements.folderModal.btnConfirm.addEventListener('click', () => {
            confirmFolderSelection();
        });
    }

    if (elements.folderModal.btnCancel) {
        elements.folderModal.btnCancel.addEventListener('click', () => {
            alert('Klasör seçimi gerekli. Lütfen devam etmek için klasörleri seçin.');
        });
    }
}

// Data klasörü seç
async function selectDataFolder() {
    if (!isFileSystemSupported) {
        state.folderHandles.data = { name: 'Yatırım_Proje_Verileri_' + Date.now() };
        updateFolderSelectionUI();
        return;
    }

    try {
        const handle = await window.showDirectoryPicker({
            id: 'dataFolder',
            mode: 'readwrite'
        });
        
        if (await handle.requestPermission({ mode: 'readwrite' }) === 'granted') {
            state.folderHandles.data = handle;
            
            const handleInfo = {
                name: handle.name,
                selectedAt: new Date().toISOString()
            };
            localStorage.setItem('dataFolderHandle', JSON.stringify(handleInfo));
            
            updateFolderSelectionUI();
        }
    } catch (error) {
        console.error('Veri klasörü seçilirken hata:', error);
        if (error.name !== 'AbortError') {
            alert('Klasör seçimi iptal edildi veya bir hata oluştu: ' + error.message);
        }
    }
}

// Projeler klasörü seç
async function selectProjectsFolder() {
    if (!isFileSystemSupported) {
        state.folderHandles.projects = { name: 'Yatırım_Projeleri_' + Date.now() };
        updateFolderSelectionUI();
        return;
    }

    try {
        const handle = await window.showDirectoryPicker({
            id: 'projectsFolder',
            mode: 'readwrite'
        });
        
        if (await handle.requestPermission({ mode: 'readwrite' }) === 'granted') {
            state.folderHandles.projects = handle;
            
            const handleInfo = {
                name: handle.name,
                selectedAt: new Date().toISOString()
            };
            localStorage.setItem('projectsFolderHandle', JSON.stringify(handleInfo));
            
            updateFolderSelectionUI();
        }
    } catch (error) {
        console.error('Projeler klasörü seçilirken hata:', error);
        if (error.name !== 'AbortError') {
            alert('Klasör seçimi iptal edildi veya bir hata oluştu: ' + error.message);
        }
    }
}

function checkFolderSelection() {
    const bothSelected = state.folderHandles.data && state.folderHandles.projects;
    if (elements.folderModal.btnConfirm) {
        elements.folderModal.btnConfirm.disabled = !bothSelected;
    }
}

function confirmFolderSelection() {
    if (state.folderHandles.data && state.folderHandles.projects) {
        if (isFileSystemSupported) {
            initializeFolderStructure();
        }
        
        // KLASÖR KONFİGÜRASYONUNU KAYDET
        FolderConfigManager.saveFolderConfig();
        
        updateFolderUI();
        hideFolderSelectionModal();
        showLoginPage();
    } else {
        alert('Lütfen her iki klasörü de seçin.');
    }
}

// Klasör yapısını oluştur
async function initializeFolderStructure() {
    try {
        if (state.folderHandles.data) {
            try {
                await state.folderHandles.data.getDirectoryHandle('backups', { create: true });
                await state.folderHandles.data.getDirectoryHandle('exports', { create: true });
                await state.folderHandles.data.getDirectoryHandle('settings', { create: true });
            } catch (error) {
                // Klasörler zaten mevcut
            }
        }

        if (state.folderHandles.projects) {
            try {
                const readmeFile = await state.folderHandles.projects.getFileHandle('README.txt', { create: true });
                const writable = await readmeFile.createWritable();
                await writable.write('Yatırım Proje Yönetimi - Proje Klasörü\nBu klasör otomatik olarak oluşturulmuştur.\n\nOluşturulma Tarihi: ' + new Date().toLocaleString('tr-TR'));
                await writable.close();
            } catch (error) {
                // Dosya zaten mevcut
            }
        }
    } catch (error) {
        console.error('Klasör yapısı oluşturulurken hata:', error);
    }
}

// Sayfa yönetimi
function hideAllPages() {
    Object.values(elements.pages).forEach(page => {
        if (page) page.style.display = 'none';
    });
}

function showLoginPage() {
    hideAllPages();
    if (elements.pages.login) {
        elements.pages.login.style.display = 'block';
    }
    
    if (elements.login.user) elements.login.user.value = 'admin';
    if (elements.login.pin) elements.login.pin.value = 'admin';
}

function showPage(pageId) {
    hideAllPages();
    const page = elements.pages[pageId];
    if (page) {
        page.style.display = 'block';
        if (pageId === 'dashboard') loadDashboard();
        if (pageId === 'projeler') loadProjectsPage();
        if (pageId === 'yedekleme') loadBackupPage();
        if (pageId === 'ayarlar') loadSettingsPage();
        if (pageId === 'yeni') loadNewProjectPage();
        if (pageId === 'takvim') CalendarManager.init();
        if (pageId === 'rehber') ContactManager.init();
    }
}

// Giriş işlemi
function handleLogin() {
    const username = elements.login.user ? elements.login.user.value.trim() : '';
    const pin = elements.login.pin ? elements.login.pin.value : '';

    if (!username || !pin) {
        if (elements.login.msg) elements.login.msg.textContent = 'Kullanıcı adı ve PIN gerekli';
        return;
    }

    const user = state.definitions.users.find(u => u.username === username && u.password === pin);
    if (user) {
        state.currentUser = { 
            username: user.username, 
            pin: user.password,
            name: user.fullName,
            role: user.role
        };
        if (elements.uiUser) elements.uiUser.textContent = state.currentUser.name;
        
        if (elements.login.remember && elements.login.remember.checked) {
            localStorage.setItem('rememberedUser', username);
        }

        showPage('dashboard');
    } else {
        if (elements.login.msg) elements.login.msg.textContent = 'Kullanıcı adı veya PIN hatalı';
    }
}

// Tema ve Dil UI Güncellemeleri
function updateThemeToggleUI() {
    if (elements.themeToggle) {
        elements.themeToggle.checked = state.settings.theme === 'dark';
    }
    if (elements.themeSelect) {
        elements.themeSelect.value = state.settings.theme;
    }
}

function updateLanguageToggleUI() {
    if (elements.languageToggle) {
        elements.languageToggle.checked = state.settings.language === 'en';
    }
}

// Ayarlar yönetimi
function saveSettings() {
    localStorage.setItem('appSettings', JSON.stringify(state.settings));
}

function applySettings() {
    document.body.setAttribute('data-theme', state.settings.theme);
    updateThemeToggleUI();
    applyLanguage();
    updateLanguageToggleUI();

    if (elements.autoLock) {
        elements.autoLock.value = state.settings.autoLock;
    }
}

function applyLanguage() {
    document.documentElement.lang = state.settings.language;
    if (window.I18N) {
        I18N.setLanguage(state.settings.language);
    }
}

// Uygulama kilitleme
function lockApp() {
    state.currentUser = null;
    if (elements.uiUser) {
        elements.uiUser.textContent = '(oturum yok)';
    }
    showLoginPage();
}

// Dashboard yükleme
function loadDashboard() {
    updateKPICards();
    loadCharts();
}

function updateKPICards() {
    const total = state.projects.length;
    const active = state.projects.filter(p => p.status === 'Devam Ediyor').length;
    const done = state.projects.filter(p => p.status === 'Tamamlandı').length;
    
    const kpiTotal = document.getElementById('kpiTotal');
    const kpiActive = document.getElementById('kpiActive');
    const kpiDone = document.getElementById('kpiDone');
    
    if (kpiTotal) kpiTotal.textContent = total;
    if (kpiActive) kpiActive.textContent = active;
    if (kpiDone) kpiDone.textContent = done;
}

function loadCharts() {
    // Grafikler burada yüklenecek
}

// Projeler sayfası
function loadProjectsPage() {
    renderProjectsTable();
}

function renderProjectsTable() {
    const tbody = document.getElementById('tblProjects');
    if (!tbody) {
        return;
    }
    
    tbody.innerHTML = '';

    if (state.projects.length === 0) {
        tbody.innerHTML = '<tr><td colspan="11" class="text-center py-4 text-muted">Henüz proje bulunmuyor</td></tr>';
        return;
    }

    state.projects.forEach(project => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><code>${project.id}</code></td>
            <td><strong>${escapeHtml(project.name)}</strong></td>
            <td>${escapeHtml(project.location || '')}</td>
            <td>${escapeHtml(project.department || '')}</td>
            <td>${escapeHtml(project.region || '')}</td>
            <td>${escapeHtml(project.tag || '')}</td>
            <td><span class="badge bg-primary">${escapeHtml(project.status)}</span></td>
            <td>${project.startDate || ''}</td>
            <td>${project.endDate || ''}</td>
            <td>${project.progress || 0}%</td>
            <td class="text-end">
                <button class="btn btn-sm btn-outline-primary" onclick="viewProject('${project.id}')">
                    <i class="bi bi-eye"></i>
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Yeni proje sayfası
function loadNewProjectPage() {
    loadHierarchyDropdowns();
    loadStatusDropdown();
    loadCurrencyDropdown();
}

function loadHierarchyDropdowns() {
    const labels = state.definitions.hierarchyLabels || {
        level1: 'Seviye 1',
        level2: 'Seviye 2',
        level3: 'Seviye 3', 
        level4: 'Seviye 4'
    };

    // Başlıkları güncelle
    document.querySelectorAll('.hierarchy-selector label').forEach((label, index) => {
        const level = index + 1;
        label.textContent = labels[`level${level}`] || `Seviye ${level}`;
    });

    // Seviye 1 dropdown'ını doldur
    const selL1 = document.getElementById('selL1');
    if (selL1) {
        selL1.innerHTML = '<option value="">Seçiniz</option>';
        state.definitions.hierarchy.level1.forEach(item => {
            const option = document.createElement('option');
            option.value = item.id;
            option.textContent = item.name;
            selL1.appendChild(option);
        });
        
        selL1.addEventListener('change', function() {
            const selL2 = document.getElementById('selL2');
            if (selL2) {
                selL2.innerHTML = '<option value="">Seçiniz</option>';
                selL2.disabled = !this.value;
                
                if (this.value) {
                    const level2Items = state.definitions.hierarchy.level2.filter(item => item.parentId === this.value);
                    level2Items.forEach(item => {
                        const option = document.createElement('option');
                        option.value = item.id;
                        option.textContent = item.name;
                        selL2.appendChild(option);
                    });
                }
            }
        });
    }

    // Seviye 2 değiştiğinde Seviye 3'ü güncelle
    const selL2 = document.getElementById('selL2');
    if (selL2) {
        selL2.addEventListener('change', function() {
            const selL3 = document.getElementById('selL3');
            if (selL3) {
                selL3.innerHTML = '<option value="">Seçiniz</option>';
                selL3.disabled = !this.value;
                
                if (this.value) {
                    const level3Items = state.definitions.hierarchy.level3.filter(item => item.parentId === this.value);
                    level3Items.forEach(item => {
                        const option = document.createElement('option');
                        option.value = item.id;
                        option.textContent = item.name;
                        selL3.appendChild(option);
                    });
                }
            }
        });
    }

    // Seviye 3 değiştiğinde Seviye 4'ü güncelle
    const selL3 = document.getElementById('selL3');
    if (selL3) {
        selL3.addEventListener('change', function() {
            const selL4 = document.getElementById('selL4');
            if (selL4) {
                selL4.innerHTML = '<option value="">Seçiniz</option>';
                selL4.disabled = !this.value;
                
                if (this.value) {
                    const level4Items = state.definitions.hierarchy.level4.filter(item => item.parentId === this.value);
                    level4Items.forEach(item => {
                        const option = document.createElement('option');
                        option.value = item.id;
                        option.textContent = item.name;
                        selL4.appendChild(option);
                    });
                }
            }
        });
    }
}

function loadStatusDropdown() {
    const selStatus = document.getElementById('selStatus');
    if (selStatus) {
        selStatus.innerHTML = '';
        state.definitions.statuses.forEach(status => {
            const option = document.createElement('option');
            option.value = status.name;
            option.textContent = status.name;
            selStatus.appendChild(option);
        });
    }
}

function loadCurrencyDropdown() {
    const fCurr = document.getElementById('fCurr');
    if (fCurr) {
        fCurr.innerHTML = '';
        state.definitions.currencies.forEach(currency => {
            const option = document.createElement('option');
            option.value = currency.code;
            option.textContent = `${currency.code} - ${currency.name}`;
            fCurr.appendChild(option);
        });
    }
}

// Yeni proje oluşturma
async function createNewProject() {
    const nameInput = document.getElementById('fName');
    const name = nameInput ? nameInput.value.trim() : '';
    
    if (!name) {
        const newMsg = document.getElementById('newMsg');
        if (newMsg) newMsg.textContent = 'Proje adı gereklidir';
        return;
    }
    
    const defaultStatus = state.definitions.statuses.find(s => s.isDefaultStart) || state.definitions.statuses[0];
    
    const now = new Date();
    const day = now.getDate().toString().padStart(2, '0');
    const month = (now.getMonth() + 1).toString().padStart(2, '0');
    const year = now.getFullYear().toString().slice(-2);
    
    const project = {
        id: generateProjectId(),
        name: name,
        description: document.getElementById('fDesc') ? document.getElementById('fDesc').value.trim() : '',
        location: document.getElementById('selL1') ? document.getElementById('selL1').value : '',
        department: document.getElementById('selL2') ? document.getElementById('selL2').value : '',
        region: document.getElementById('selL3') ? document.getElementById('selL3').value : '',
        tag: document.getElementById('selL4') ? document.getElementById('selL4').value : '',
        status: defaultStatus.name,
        startDate: now.toISOString().split('T')[0],
        budget: document.getElementById('fBudget') ? parseFloat(document.getElementById('fBudget').value) || 0 : 0,
        currency: document.getElementById('fCurr') ? document.getElementById('fCurr').value : 'TRY',
        actualBudget: 0,
        progress: 0,
        createdBy: state.currentUser?.username || 'system',
        createdAt: now.toISOString()
    };
    
    state.projects.push(project);
    localStorage.setItem('appProjects', JSON.stringify(state.projects));
    
    await createProjectFolder(project);
    
    alert('✅ Proje başarıyla oluşturuldu!');
    showPage('projeler');
}

// Proje ID oluşturma
function generateProjectId() {
    const now = new Date();
    const year = now.getFullYear().toString().slice(-2);
    const month = (now.getMonth() + 1).toString().padStart(2, '0');
    const day = now.getDate().toString().padStart(2, '0');
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    
    return `YTR${year}${month}${day}${random}`;
}

// Proje klasörü oluştur
async function createProjectFolder(project) {
    if (!state.folderHandles.projects || !isFileSystemSupported) {
        return;
    }

    try {
        const now = new Date();
        const day = now.getDate().toString().padStart(2, '0');
        const month = (now.getMonth() + 1).toString().padStart(2, '0');
        const year = now.getFullYear().toString().slice(-2);
        
        const projectFolderName = `${project.id}_${project.name.replace(/[^a-zA-Z0-9ğüşöçıİĞÜŞÖÇ]/g, '_')}_${day}${month}${year}`;
        const projectFolder = await state.folderHandles.projects.getDirectoryHandle(projectFolderName, { create: true });
        
        for (const folder of state.definitions.folders) {
            await projectFolder.getDirectoryHandle(folder.name, { create: true });
        }
        
    } catch (error) {
        console.error('Proje klasörü oluşturulurken hata:', error);
    }
}

// Proje görüntüleme
window.viewProject = function(projectId) {
    const project = state.projects.find(p => p.id === projectId);
    if (project) {
        const uiDetayTitle = document.getElementById('uiDetayTitle');
        if (uiDetayTitle) {
            uiDetayTitle.textContent = project.name;
        }
        showPage('detay');
    }
};

// Yedekleme sayfası
function loadBackupPage() {
    renderBackupHistory();
}

function renderBackupHistory() {
    const tbody = document.getElementById('backupHistory');
    if (!tbody) return;

    tbody.innerHTML = '';

    if (state.backupHistory.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center py-4 text-muted">Henüz yedek bulunmuyor</td></tr>';
        return;
    }

    state.backupHistory.forEach(backup => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${new Date(backup.date).toLocaleString('tr-TR')}</td>
            <td>${backup.type}</td>
            <td>${backup.size}</td>
            <td><span class="badge bg-success">Tamamlandı</span></td>
            <td class="text-end">
                <button class="btn btn-sm btn-outline-primary" onclick="restoreBackup('${backup.id}')">
                    <i class="bi bi-download"></i>
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// Yedek oluştur
function createBackup() {
    const backupType = document.getElementById('backupType') ? document.getElementById('backupType').value : 'full';
    const backup = {
        id: Date.now().toString(),
        date: new Date().toISOString(),
        type: backupType,
        size: calculateBackupSize(),
        data: JSON.stringify({
            projects: state.projects,
            definitions: state.definitions,
            settings: state.settings,
            security: state.security,
            backupDate: new Date().toISOString()
        }, null, 2)
    };
    
    state.backupHistory.unshift(backup);
    
    if (state.backupHistory.length > state.settings.backupCount) {
        state.backupHistory = state.backupHistory.slice(0, state.settings.backupCount);
    }
    
    localStorage.setItem('backupHistory', JSON.stringify(state.backupHistory));
    renderBackupHistory();
    alert('✅ Yedekleme başarıyla oluşturuldu.');
}

function calculateBackupSize() {
    const data = JSON.stringify(state);
    const sizeInKB = (new Blob([data]).size / 1024).toFixed(2);
    return sizeInKB + ' KB';
}

window.restoreBackup = function(backupId) {
    const backup = state.backupHistory.find(b => b.id === backupId);
    if (backup && confirm('Bu yedeği geri yüklemek istediğinizden emin misiniz? Mevcut verileriniz değişecektir.')) {
        try {
            const data = JSON.parse(backup.data);
            state.projects = data.projects || [];
            state.definitions = data.definitions || state.definitions;
            state.settings = data.settings || state.settings;
            state.security = data.security || state.security;
            
            localStorage.setItem('appProjects', JSON.stringify(state.projects));
            localStorage.setItem('appDefinitions', JSON.stringify(state.definitions));
            localStorage.setItem('appSettings', JSON.stringify(state.settings));
            localStorage.setItem('securitySettings', JSON.stringify(state.security));
            
            alert('✅ Yedek başarıyla geri yüklendi.');
            showPage('dashboard');
        } catch (e) {
            console.error('Yedek geri yüklenirken hata:', e);
            alert('❌ Yedek geri yüklenirken hata oluştu.');
        }
    }
};

// Ayarlar sayfası
function loadSettingsPage() {
    loadSettingsForm();
    loadDefinitionsToUI();
    
    // YENİ: Ayarlar sayfasına veri yönetimi butonları ekle
    setTimeout(() => {
        addDataManagementToSettings();
    }, 100);
}

// YENİ: Ayarlar sayfasına veri yönetimi bölümü ekle
function addDataManagementToSettings() {
    const settingsCentralized = document.querySelector('.settings-centralized');
    if (!settingsCentralized || document.getElementById('dataManagementCard')) return;

    const dataManagementHtml = `
        <div class="col-12">
            <div class="card p-4 mb-4" id="dataManagementCard">
                <h5 class="mb-3">💾 Veri Yönetimi</h5>
                <div class="row">
                    <div class="col-md-6">
                        <div class="card bg-light p-3 mb-3">
                            <h6 class="mb-2">Veri Aktarımı</h6>
                            <p class="small text-muted mb-3">Tüm verilerinizi yedekleyin veya geri yükleyin</p>
                            <div class="btn-group w-100">
                                <button class="btn btn-success" onclick="exportAllData()">
                                    <i class="bi bi-upload me-1"></i> Dışa Aktar
                                </button>
                                <button class="btn btn-primary" onclick="importAllData()">
                                    <i class="bi bi-download me-1"></i> İçe Aktar
                                </button>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-6">
                        <div class="card bg-light p-3">
                            <h6 class="mb-2">Veri Durumu</h6>
                            <p class="small text-muted mb-3">Mevcut verilerinizi kontrol edin</p>
                            <button class="btn btn-outline-info w-100" onclick="checkExistingData()">
                                <i class="bi bi-search me-1"></i> Veri Kontrol Et
                            </button>
                            <div class="mt-2 small" id="currentDataStatus">
                                <i class="bi bi-clock"></i> Kontrol ediliyor...
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    // Sistem tanımları kartından sonra ekle
    const systemDefinitionsCard = settingsCentralized.querySelector('.card:first-child');
    if (systemDefinitionsCard) {
        systemDefinitionsCard.insertAdjacentHTML('afterend', dataManagementHtml);
    }

    // Mevcut veri durumunu güncelle
    setTimeout(() => {
        DataImportExport.checkExistingData().then(result => {
            const statusElement = document.getElementById('currentDataStatus');
            if (statusElement) {
                if (result && result.exists) {
                    statusElement.innerHTML = `<span class="text-success"><i class="bi bi-check-circle"></i> ${result.counts.projects} proje, ${result.counts.contacts} kişi</span>`;
                } else {
                    statusElement.innerHTML = '<span class="text-warning"><i class="bi bi-exclamation-triangle"></i> Kayıtlı veri bulunamadı</span>';
                }
            }
        });
    }, 1500);
}

function loadSettingsForm() {
    if (elements.themeSelect) {
        elements.themeSelect.value = state.settings.theme;
    }
    
    if (elements.autoLock) {
        elements.autoLock.value = state.settings.autoLock;
    }
}

// Tema ayarlarını kaydet
function saveThemeSettings() {
    if (elements.themeSelect) {
        state.settings.theme = elements.themeSelect.value;
    }
    saveSettings();
    applySettings();
    alert('✅ Tema ayarları kaydedildi.');
}

// Güvenlik ayarlarını kaydet
function saveSecuritySettings() {
    if (elements.autoLock) {
        state.settings.autoLock = parseInt(elements.autoLock.value);
    }
    
    const newPin = elements.newPin ? elements.newPin.value.trim() : '';
    if (newPin) {
        if (state.currentUser) {
            const user = state.definitions.users.find(u => u.username === state.currentUser.username);
            if (user) {
                user.password = newPin;
                if (state.currentUser.pin) {
                    state.currentUser.pin = newPin;
                }
                if (!state.security.userSettings[state.currentUser.username]) {
                    state.security.userSettings[state.currentUser.username] = {};
                }
                state.security.userSettings[state.currentUser.username].lastPasswordChange = new Date().toISOString();
                
                alert('✅ PIN başarıyla değiştirildi.');
            }
        }
        elements.newPin.value = '';
    }
    
    saveSettings();
    localStorage.setItem('securitySettings', JSON.stringify(state.security));
    alert('✅ Güvenlik ayarları kaydedildi.');
}

// YENİ: Sistem Tanımları Yönetimi
function loadDefinitionsToUI() {
    loadCurrenciesTable();
    loadHierarchyLists();
    loadStatusTable();
    loadUsersTable();
    loadFoldersTable();
    loadHierarchyLabels();
}

// Para Birimleri
function loadCurrenciesTable() {
    const tbody = document.getElementById('currencyTableBody');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    state.definitions.currencies.forEach(currency => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${escapeHtml(currency.name)}</td>
            <td><code>${escapeHtml(currency.code)}</code></td>
            <td>${currency.rate}</td>
            <td class="text-end">
                <button class="btn btn-sm btn-outline-warning me-1" onclick="editCurrency('${currency.code}')">
                    <i class="bi bi-pencil"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger" onclick="deleteCurrency('${currency.code}')">
                    <i class="bi bi-trash"></i>
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function showAddCurrencyModal() {
    document.getElementById('currencyName').value = '';
    document.getElementById('currencyCode').value = '';
    document.getElementById('currencyRate').value = '1.0';
    
    const modal = new bootstrap.Modal(document.getElementById('currencyModal'));
    modal.show();
}

window.editCurrency = function(code) {
    const currency = state.definitions.currencies.find(c => c.code === code);
    if (!currency) return;

    document.getElementById('currencyName').value = currency.name;
    document.getElementById('currencyCode').value = currency.code;
    document.getElementById('currencyRate').value = currency.rate;

    const modal = new bootstrap.Modal(document.getElementById('currencyModal'));
    const saveBtn = document.getElementById('btnSaveCurrency');
    saveBtn.textContent = 'Güncelle';
    saveBtn.onclick = () => updateCurrency(code);

    modal.show();
};

function updateCurrency(code) {
    const currencyIndex = state.definitions.currencies.findIndex(c => c.code === code);
    if (currencyIndex === -1) return;

    const updatedCurrency = {
        code: document.getElementById('currencyCode').value.trim().toUpperCase(),
        name: document.getElementById('currencyName').value.trim(),
        rate: parseFloat(document.getElementById('currencyRate').value) || 1.0
    };

    state.definitions.currencies[currencyIndex] = updatedCurrency;
    loadCurrenciesTable();
    
    const modal = bootstrap.Modal.getInstance(document.getElementById('currencyModal'));
    modal.hide();
    
    alert('✅ Para birimi başarıyla güncellendi.');
}

function saveCurrency() {
    const name = document.getElementById('currencyName').value.trim();
    const code = document.getElementById('currencyCode').value.trim().toUpperCase();
    const rate = parseFloat(document.getElementById('currencyRate').value);
    
    if (!name || !code) {
        alert('Lütfen para birimi adı ve kodunu girin.');
        return;
    }
    
    if (state.definitions.currencies.find(c => c.code === code)) {
        alert('Bu para birimi kodu zaten mevcut.');
        return;
    }
    
    const newCurrency = {
        code: code,
        name: name,
        rate: rate || 1.0
    };
    
    state.definitions.currencies.push(newCurrency);
    loadCurrenciesTable();
    
    const modal = bootstrap.Modal.getInstance(document.getElementById('currencyModal'));
    modal.hide();
    
    alert('✅ Para birimi başarıyla eklendi.');
}

function deleteCurrency(code) {
    if (confirm('Bu para birimini silmek istediğinizden emin misiniz?')) {
        state.definitions.currencies = state.definitions.currencies.filter(c => c.code !== code);
        loadCurrenciesTable();
        alert('✅ Para birimi silindi.');
    }
}

// Hiyerarşi Yönetimi
function loadHierarchyLists() {
    loadHierarchyLevel('level1', state.definitions.hierarchy.level1);
    loadHierarchyLevel('level2', state.definitions.hierarchy.level2);
    loadHierarchyLevel('level3', state.definitions.hierarchy.level3);
    loadHierarchyLevel('level4', state.definitions.hierarchy.level4);
}

function loadHierarchyLevel(levelId, items) {
    const container = document.getElementById(levelId + 'List');
    if (!container) return;
    
    container.innerHTML = '';
    
    if (items.length === 0) {
        container.innerHTML = '<div class="text-muted small">Henüz tanım yok</div>';
        return;
    }
    
    items.forEach(item => {
        const div = document.createElement('div');
        div.className = 'd-flex justify-content-between align-items-center mb-1 p-2 border rounded';
        div.innerHTML = `
            <span>${escapeHtml(item.name)}</span>
            <div>
                <button class="btn btn-sm btn-outline-warning me-1" onclick="editHierarchyItem('${levelId}', '${item.id}')">
                    <i class="bi bi-pencil"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger" onclick="deleteHierarchyItem('${levelId}', '${item.id}')">
                    <i class="bi bi-trash"></i>
                </button>
            </div>
        `;
        container.appendChild(div);
    });
}

// Hiyerarşi etiketlerini yükle
function loadHierarchyLabels() {
    const labels = state.definitions.hierarchyLabels || {
        level1: 'Seviye 1',
        level2: 'Seviye 2',
        level3: 'Seviye 3',
        level4: 'Seviye 4'
    };

    document.getElementById('hierarchyLabel1').value = labels.level1;
    document.getElementById('hierarchyLabel2').value = labels.level2;
    document.getElementById('hierarchyLabel3').value = labels.level3;
    document.getElementById('hierarchyLabel4').value = labels.level4;
}

// Hiyerarşi etiketlerini kaydet
function saveHierarchyLabels() {
    const labels = {
        level1: document.getElementById('hierarchyLabel1').value.trim() || 'Seviye 1',
        level2: document.getElementById('hierarchyLabel2').value.trim() || 'Seviye 2',
        level3: document.getElementById('hierarchyLabel3').value.trim() || 'Seviye 3',
        level4: document.getElementById('hierarchyLabel4').value.trim() || 'Seviye 4'
    };

    state.definitions.hierarchyLabels = labels;
    alert('✅ Hiyerarşi etiketleri kaydedildi.');
}

window.showAddHierarchyModal = function(level) {
    const modal = new bootstrap.Modal(document.getElementById('hierarchyModal'));
    const title = document.getElementById('hierarchyModalTitle');
    const levelSelect = document.getElementById('hierarchyLevel');
    const parentSelection = document.getElementById('parentSelection');
    const parentLabel = document.getElementById('parentLabel');
    const parentId = document.getElementById('parentId');
    
    title.textContent = `Seviye ${level} Ekle`;
    levelSelect.value = level;
    
    if (level > 1) {
        parentSelection.style.display = 'block';
        parentLabel.textContent = `Seviye ${level - 1} Seçin`;
        parentId.innerHTML = '<option value="">Seçiniz</option>';
        
        const parentItems = state.definitions.hierarchy[`level${level - 1}`];
        parentItems.forEach(item => {
            const option = document.createElement('option');
            option.value = item.id;
            option.textContent = item.name;
            parentId.appendChild(option);
        });
    } else {
        parentSelection.style.display = 'none';
    }
    
    document.getElementById('hierarchyName').value = '';
    
    modal.show();
};

window.editHierarchyItem = function(level, id) {
    const items = state.definitions.hierarchy[level];
    const item = items.find(i => i.id === id);
    if (!item) return;

    const levelNum = parseInt(level.replace('level', ''));
    
    const modal = new bootstrap.Modal(document.getElementById('hierarchyModal'));
    const title = document.getElementById('hierarchyModalTitle');
    const levelSelect = document.getElementById('hierarchyLevel');
    const parentSelection = document.getElementById('parentSelection');
    const parentLabel = document.getElementById('parentLabel');
    const parentId = document.getElementById('parentId');
    const nameInput = document.getElementById('hierarchyName');
    
    title.textContent = `Seviye ${levelNum} Düzenle`;
    levelSelect.value = levelNum;
    nameInput.value = item.name;
    
    if (levelNum > 1) {
        parentSelection.style.display = 'block';
        parentLabel.textContent = `Seviye ${levelNum - 1} Seçin`;
        parentId.innerHTML = '<option value="">Seçiniz</option>';
        
        const parentItems = state.definitions.hierarchy[`level${levelNum - 1}`];
        parentItems.forEach(parentItem => {
            const option = document.createElement('option');
            option.value = parentItem.id;
            option.textContent = parentItem.name;
            if (item.parentId === parentItem.id) {
                option.selected = true;
            }
            parentId.appendChild(option);
        });
    } else {
        parentSelection.style.display = 'none';
    }
    
    const saveBtn = document.getElementById('btnSaveHierarchy');
    saveBtn.textContent = 'Güncelle';
    saveBtn.onclick = () => updateHierarchyItem(level, id);

    modal.show();
};

function updateHierarchyItem(level, id) {
    const items = state.definitions.hierarchy[level];
    const itemIndex = items.findIndex(i => i.id === id);
    if (itemIndex === -1) return;

    const levelNum = parseInt(level.replace('level', ''));
    const name = document.getElementById('hierarchyName').value.trim();
    const parentId = levelNum > 1 ? document.getElementById('parentId').value : null;

    if (!name) {
        alert('Lütfen bir isim girin.');
        return;
    }

    if (levelNum > 1 && !parentId) {
        alert('Lütfen bir üst seviye seçin.');
        return;
    }

    const updatedItem = {
        id: id,
        name: name,
        ...(levelNum > 1 && { parentId: parentId })
    };

    state.definitions.hierarchy[level][itemIndex] = updatedItem;
    loadHierarchyLists();
    
    const modal = bootstrap.Modal.getInstance(document.getElementById('hierarchyModal'));
    modal.hide();
    
    alert('✅ Hiyerarşi öğesi başarıyla güncellendi.');
}

function saveHierarchy() {
    const level = parseInt(document.getElementById('hierarchyLevel').value);
    const name = document.getElementById('hierarchyName').value.trim();
    const parentId = document.getElementById('parentId').value;
    
    if (!name) {
        alert('Lütfen bir isim girin.');
        return;
    }
    
    if (level > 1 && !parentId) {
        alert('Lütfen bir üst seviye seçin.');
        return;
    }
    
    const newItem = {
        id: Date.now().toString(),
        name: name,
        ...(level > 1 && { parentId: parentId })
    };
    
    state.definitions.hierarchy[`level${level}`].push(newItem);
    loadHierarchyLists();
    
    const modal = bootstrap.Modal.getInstance(document.getElementById('hierarchyModal'));
    modal.hide();
    
    alert('✅ Hiyerarşi öğesi başarıyla eklendi.');
}

function deleteHierarchyItem(level, id) {
    if (confirm('Bu öğeyi silmek istediğinizden emin misiniz?')) {
        state.definitions.hierarchy[level] = state.definitions.hierarchy[level].filter(item => item.id !== id);
        loadHierarchyLists();
        alert('✅ Öğe silindi.');
    }
}

// Proje Durumları
function loadStatusTable() {
    const tbody = document.getElementById('statusTableBody');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    state.definitions.statuses.forEach(status => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>
                <span class="badge" style="background-color: ${status.color}">${escapeHtml(status.name)}</span>
            </td>
            <td>
                <div style="width: 20px; height: 20px; background-color: ${status.color}; border: 1px solid #ccc;"></div>
            </td>
            <td>${status.isDefaultStart ? '✅' : ''}</td>
            <td>${status.isDefaultEnd ? '✅' : ''}</td>
            <td class="text-end">
                <button class="btn btn-sm btn-outline-warning me-1" onclick="editStatus('${status.id}')">
                    <i class="bi bi-pencil"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger" onclick="deleteStatus('${status.id}')">
                    <i class="bi bi-trash"></i>
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function showAddStatusModal() {
    document.getElementById('statusName').value = '';
    document.getElementById('statusColor').value = '#4361ee';
    document.getElementById('statusBackground').value = '';
    document.getElementById('defaultNone').checked = true;
    
    const modal = new bootstrap.Modal(document.getElementById('statusModal'));
    modal.show();
}

window.editStatus = function(id) {
    const status = state.definitions.statuses.find(s => s.id === id);
    if (!status) return;

    document.getElementById('statusName').value = status.name;
    document.getElementById('statusColor').value = status.color;
    
    if (status.isDefaultStart) {
        document.getElementById('defaultStart').checked = true;
    } else if (status.isDefaultEnd) {
        document.getElementById('defaultEnd').checked = true;
    } else {
        document.getElementById('defaultNone').checked = true;
    }

    const modal = new bootstrap.Modal(document.getElementById('statusModal'));
    const saveBtn = document.getElementById('btnSaveStatus');
    saveBtn.textContent = 'Güncelle';
    saveBtn.onclick = () => updateStatus(id);

    modal.show();
};

function updateStatus(id) {
    const statusIndex = state.definitions.statuses.findIndex(s => s.id === id);
    if (statusIndex === -1) return;

    const name = document.getElementById('statusName').value.trim();
    const color = document.getElementById('statusColor').value;
    const defaultType = document.querySelector('input[name="defaultType"]:checked').value;
    
    if (!name) {
        alert('Lütfen durum adını girin.');
        return;
    }
    
    if (defaultType === 'start') {
        state.definitions.statuses.forEach(s => s.isDefaultStart = false);
    } else if (defaultType === 'end') {
        state.definitions.statuses.forEach(s => s.isDefaultEnd = false);
    }
    
    const updatedStatus = {
        ...state.definitions.statuses[statusIndex],
        name: name,
        color: color,
        isDefaultStart: defaultType === 'start',
        isDefaultEnd: defaultType === 'end'
    };
    
    state.definitions.statuses[statusIndex] = updatedStatus;
    loadStatusTable();
    
    const modal = bootstrap.Modal.getInstance(document.getElementById('statusModal'));
    modal.hide();
    
    alert('✅ Durum başarıyla güncellendi.');
}

function saveStatus() {
    const name = document.getElementById('statusName').value.trim();
    const color = document.getElementById('statusColor').value;
    const defaultType = document.querySelector('input[name="defaultType"]:checked').value;
    
    if (!name) {
        alert('Lütfen durum adını girin.');
        return;
    }
    
    if (defaultType === 'start') {
        state.definitions.statuses.forEach(s => s.isDefaultStart = false);
    } else if (defaultType === 'end') {
        state.definitions.statuses.forEach(s => s.isDefaultEnd = false);
    }
    
    const newStatus = {
        id: Date.now().toString(),
        name: name,
        color: color,
        background: '',
        isDefaultStart: defaultType === 'start',
        isDefaultEnd: defaultType === 'end'
    };
    
    state.definitions.statuses.push(newStatus);
    loadStatusTable();
    
    const modal = bootstrap.Modal.getInstance(document.getElementById('statusModal'));
    modal.hide();
    
    alert('✅ Durum başarıyla eklendi.');
}

function deleteStatus(id) {
    if (confirm('Bu durumu silmek istediğinizden emin misiniz?')) {
        state.definitions.statuses = state.definitions.statuses.filter(s => s.id !== id);
        loadStatusTable();
        alert('✅ Durum silindi.');
    }
}

// Kullanıcı Yönetimi
function loadUsersTable() {
    const tbody = document.getElementById('userTableBody');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    state.definitions.users.forEach(user => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${escapeHtml(user.username)}</td>
            <td>${escapeHtml(user.fullName)}</td>
            <td>
                <span class="badge ${user.role === 'admin' ? 'bg-danger' : 'bg-primary'}">
                    ${user.role === 'admin' ? 'Yönetici' : 'Kullanıcı'}
                </span>
            </td>
            <td class="text-end">
                <button class="btn btn-sm btn-outline-warning me-1" onclick="editUser('${user.id}')">
                    <i class="bi bi-pencil"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger" onclick="deleteUser('${user.id}')">
                    <i class="bi bi-trash"></i>
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function showAddUserModal() {
    document.getElementById('userUsername').value = '';
    document.getElementById('userPassword').value = '';
    document.getElementById('userFullName').value = '';
    document.getElementById('userRole').value = 'user';
    
    const modal = new bootstrap.Modal(document.getElementById('userModal'));
    modal.show();
}

function saveUser() {
    const username = document.getElementById('userUsername').value.trim();
    const password = document.getElementById('userPassword').value;
    const fullName = document.getElementById('userFullName').value.trim();
    const role = document.getElementById('userRole').value;
    
    if (!username || !password || !fullName) {
        alert('Lütfen tüm alanları doldurun.');
        return;
    }
    
    if (state.definitions.users.find(u => u.username === username)) {
        alert('Bu kullanıcı adı zaten mevcut.');
        return;
    }
    
    const newUser = {
        id: Date.now().toString(),
        username: username,
        password: password,
        fullName: fullName,
        role: role,
        createdAt: new Date().toISOString()
    };
    
    state.definitions.users.push(newUser);
    loadUsersTable();
    
    const modal = bootstrap.Modal.getInstance(document.getElementById('userModal'));
    modal.hide();
    
    alert('✅ Kullanıcı başarıyla eklendi.');
}

window.editUser = function(id) {
    const user = state.definitions.users.find(u => u.id === id);
    if (user) {
        document.getElementById('userUsername').value = user.username;
        document.getElementById('userPassword').value = user.password;
        document.getElementById('userFullName').value = user.fullName;
        document.getElementById('userRole').value = user.role;
        
        const modal = new bootstrap.Modal(document.getElementById('userModal'));
        const saveBtn = document.getElementById('btnSaveUser');
        saveBtn.textContent = 'Güncelle';
        saveBtn.onclick = function() {
            updateUser(id);
            modal.hide();
        };
        
        modal._element.addEventListener('hidden.bs.modal', function() {
            saveBtn.textContent = 'Kaydet';
            saveBtn.onclick = saveUser;
        });
        
        modal.show();
    }
};

function updateUser(id) {
    const username = document.getElementById('userUsername').value.trim();
    const password = document.getElementById('userPassword').value;
    const fullName = document.getElementById('userFullName').value.trim();
    const role = document.getElementById('userRole').value;
    
    const userIndex = state.definitions.users.findIndex(u => u.id === id);
    if (userIndex !== -1) {
        state.definitions.users[userIndex] = {
            ...state.definitions.users[userIndex],
            username: username,
            password: password,
            fullName: fullName,
            role: role
        };
        loadUsersTable();
        alert('✅ Kullanıcı başarıyla güncellendi.');
    }
}

function deleteUser(id) {
    if (confirm('Bu kullanıcıyı silmek istediğinizden emin misiniz?')) {
        state.definitions.users = state.definitions.users.filter(u => u.id !== id);
        loadUsersTable();
        alert('✅ Kullanıcı silindi.');
    }
}

// Klasör Yönetimi
function loadFoldersTable() {
    const tbody = document.getElementById('folderTableBody');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    const sortedFolders = [...state.definitions.folders].sort((a, b) => a.order - b.order);
    
    sortedFolders.forEach(folder => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${folder.order}</td>
            <td>${escapeHtml(folder.name)}</td>
            <td>${escapeHtml(folder.description)}</td>
            <td class="text-end">
                <button class="btn btn-sm btn-outline-warning me-1" onclick="editFolder('${folder.id}')">
                    <i class="bi bi-pencil"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger" onclick="deleteFolder('${folder.id}')">
                    <i class="bi bi-trash"></i>
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function showAddFolderModal() {
    document.getElementById('folderOrder').value = '';
    document.getElementById('folderName').value = '';
    document.getElementById('folderDescription').value = '';
    
    const modal = new bootstrap.Modal(document.getElementById('folderModal'));
    modal.show();
}

window.editFolder = function(id) {
    const folder = state.definitions.folders.find(f => f.id === id);
    if (!folder) return;

    document.getElementById('folderOrder').value = folder.order;
    document.getElementById('folderName').value = folder.name;
    document.getElementById('folderDescription').value = folder.description;

    const modal = new bootstrap.Modal(document.getElementById('folderModal'));
    const saveBtn = document.getElementById('btnSaveFolder');
    saveBtn.textContent = 'Güncelle';
    saveBtn.onclick = () => updateFolder(id);

    modal.show();
};

function updateFolder(id) {
    const folderIndex = state.definitions.folders.findIndex(f => f.id === id);
    if (folderIndex === -1) return;

    const order = parseInt(document.getElementById('folderOrder').value);
    const name = document.getElementById('folderName').value.trim();
    const description = document.getElementById('folderDescription').value.trim();

    if (!order || !name) {
        alert('Lütfen sıra numarası ve klasör ismini girin.');
        return;
    }

    const updatedFolder = {
        ...state.definitions.folders[folderIndex],
        order: order,
        name: name,
        description: description
    };

    state.definitions.folders[folderIndex] = updatedFolder;
    loadFoldersTable();

    const modal = bootstrap.Modal.getInstance(document.getElementById('folderModal'));
    modal.hide();

    alert('✅ Klasör başarıyla güncellendi.');
}

function saveFolder() {
    const order = parseInt(document.getElementById('folderOrder').value);
    const name = document.getElementById('folderName').value.trim();
    const description = document.getElementById('folderDescription').value.trim();
    
    if (!order || !name) {
        alert('Lütfen sıra numarası ve klasör ismini girin.');
        return;
    }
    
    const newFolder = {
        id: Date.now().toString(),
        order: order,
        name: name,
        description: description
    };
    
    state.definitions.folders.push(newFolder);
    loadFoldersTable();
    
    const modal = bootstrap.Modal.getInstance(document.getElementById('folderModal'));
    modal.hide();
    
    alert('✅ Klasör başarıyla eklendi.');
}

function deleteFolder(id) {
    if (confirm('Bu klasörü silmek istediğinizden emin misiniz?')) {
        state.definitions.folders = state.definitions.folders.filter(f => f.id !== id);
        loadFoldersTable();
        alert('✅ Klasör silindi.');
    }
}

// Tüm tanımları kaydet
function saveAllDefinitions() {
    localStorage.setItem('appDefinitions', JSON.stringify(state.definitions));
    FileSystemManager.saveSystemDefinitions();
    alert('✅ Tüm tanımlar başarıyla kaydedildi.');
}

// Global fonksiyonlar
window.exportToPDF = function() {
    alert('📄 PDF export özelliği yakında eklenecek');
};

window.exportToExcel = function() {
    alert('📊 Excel export özelliği yakında eklenecek');
};