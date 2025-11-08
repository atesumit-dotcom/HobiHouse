// enhanced-features.js - Gelişmiş Özellikler v4.0 - TAM KOD
// Bu dosya mevcut app.js ile birlikte çalışır

/* ===== VERİ İTHALAT/İHRACAT SİSTEMİ ===== */
const DataImportExport = {
    // Tüm verileri tek bir JSON dosyasına kaydet
    async exportAllData() {
        if (!window.state || !window.state.folderHandles || !window.state.folderHandles.data) {
            alert('Veri deposu seçili değil!');
            return false;
        }

        try {
            const exportData = {
                metadata: {
                    exportedAt: new Date().toISOString(),
                    version: '4.0',
                    dataType: 'full-export',
                    recordCounts: {
                        currencies: state.definitions.currencies.length,
                        hierarchy: {
                            level1: state.definitions.hierarchy.level1.length,
                            level2: state.definitions.hierarchy.level2.length,
                            level3: state.definitions.hierarchy.level3.length,
                            level4: state.definitions.hierarchy.level4.length
                        },
                        statuses: state.definitions.statuses.length,
                        users: state.definitions.users.length,
                        folders: state.definitions.folders.length,
                        contacts: ContactManager.contacts.length,
                        projects: state.projects.length,
                        risks: RiskManagement.risks.length,
                        todos: CalendarManager.todos.length
                    }
                },
                currencies: state.definitions.currencies,
                hierarchy: state.definitions.hierarchy,
                hierarchyLabels: state.definitions.hierarchyLabels,
                statuses: state.definitions.statuses,
                users: state.definitions.users,
                folders: state.definitions.folders,
                contacts: ContactManager.contacts,
                projects: state.projects,
                settings: state.settings,
                risks: RiskManagement.risks,
                todos: CalendarManager.todos
            };

            const success = await FileSystemManager.saveToFile('app_data_export.json', exportData);
            
            if (success) {
                alert('✅ Tüm veriler başarıyla dışa aktarıldı!\n\nDosya: app_data_export.json');
                return true;
            } else {
                alert('❌ Veriler dışa aktarılırken hata oluştu!');
                return false;
            }
        } catch (error) {
            console.error('Veri aktarım hatası:', error);
            alert('❌ Veri aktarım hatası: ' + error.message);
            return false;
        }
    },

    // Tüm verileri JSON dosyasından yükle
    async importAllData() {
        if (!window.state || !window.state.folderHandles || !window.state.folderHandles.data) {
            alert('Veri deposu seçili değil!');
            return false;
        }

        try {
            const importData = await FileSystemManager.loadFromFile('app_data_export.json');
            
            if (!importData) {
                alert('❌ İçe aktarılacak veri dosyası bulunamadı!\n\nLütfen önce veri dosyasının doğru konumda olduğundan emin olun.');
                return false;
            }

            // Veri doğrulama
            if (!importData.metadata || !importData.currencies) {
                alert('❌ Geçersiz veri dosyası formatı!');
                return false;
            }

            // Onay iste
            if (!confirm(`BU VERİLERİ İÇE AKTARMAK İSTEDİĞİNİZDEN EMİN MİSİNİZ?\n\n• ${importData.currencies.length} para birimi\n• ${importData.projects?.length || 0} proje\n• ${importData.contacts?.length || 0} kişi\n• ${importData.users?.length || 0} kullanıcı\n\nMevcut tüm verileriniz bu verilerle değiştirilecektir!`)) {
                return false;
            }

            // Verileri içe aktar
            if (importData.currencies) state.definitions.currencies = importData.currencies;
            if (importData.hierarchy) state.definitions.hierarchy = importData.hierarchy;
            if (importData.hierarchyLabels) state.definitions.hierarchyLabels = importData.hierarchyLabels;
            if (importData.statuses) state.definitions.statuses = importData.statuses;
            if (importData.users) state.definitions.users = importData.users;
            if (importData.folders) state.definitions.folders = importData.folders;
            if (importData.contacts) ContactManager.contacts = importData.contacts;
            if (importData.projects) state.projects = importData.projects;
            if (importData.settings) state.settings = { ...state.settings, ...importData.settings };
            if (importData.risks) RiskManagement.risks = importData.risks;
            if (importData.todos) CalendarManager.todos = importData.todos;

            // LocalStorage'ı güncelle
            localStorage.setItem('appProjects', JSON.stringify(state.projects));
            localStorage.setItem('appDefinitions', JSON.stringify(state.definitions));
            localStorage.setItem('appSettings', JSON.stringify(state.settings));
            localStorage.setItem('securitySettings', JSON.stringify(state.security));

            // UI'ı güncelle
            if (window.loadDefinitionsToUI) window.loadDefinitionsToUI();
            if (window.renderProjectsTable) window.renderProjectsTable();
            if (ContactManager.renderContactList) ContactManager.renderContactList();
            if (RiskManagement.renderRisksTable) RiskManagement.renderRisksTable();
            if (CalendarManager.renderTodoList) CalendarManager.renderTodoList();
            if (CalendarManager.renderCalendar) CalendarManager.renderCalendar();

            // Ayarları uygula
            if (window.applySettings) window.applySettings();

            alert(`✅ Veriler başarıyla içe aktarıldı!\n\nAktarım Tarihi: ${new Date(importData.metadata.exportedAt).toLocaleString('tr-TR')}\nVersiyon: ${importData.metadata.version}`);
            
            return true;
        } catch (error) {
            console.error('Veri içe aktarma hatası:', error);
            alert('❌ Veri içe aktarma hatası: ' + error.message);
            return false;
        }
    },

    // Uygulama başlangıcında otomatik veri yükleme
    async autoLoadDataOnStartup() {
        if (!window.state || !window.state.folderHandles || !window.state.folderHandles.data) {
            console.log('Veri deposu seçili değil, otomatik yükleme atlandı');
            return false;
        }

        try {
            const importData = await FileSystemManager.loadFromFile('app_data_export.json');
            
            if (!importData) {
                console.log('Otomatik yüklenecek veri dosyası bulunamadı');
                return false;
            }

            console.log('Otomatik veri yükleme başlatılıyor...', importData.metadata);

            // Verileri sessizce içe aktar (kullanıcı onayı olmadan)
            if (importData.currencies) state.definitions.currencies = importData.currencies;
            if (importData.hierarchy) state.definitions.hierarchy = importData.hierarchy;
            if (importData.hierarchyLabels) state.definitions.hierarchyLabels = importData.hierarchyLabels;
            if (importData.statuses) state.definitions.statuses = importData.statuses;
            if (importData.users) state.definitions.users = importData.users;
            if (importData.folders) state.definitions.folders = importData.folders;
            if (importData.contacts) ContactManager.contacts = importData.contacts;
            if (importData.projects) state.projects = importData.projects;
            if (importData.settings) state.settings = { ...state.settings, ...importData.settings };
            if (importData.risks) RiskManagement.risks = importData.risks;
            if (importData.todos) CalendarManager.todos = importData.todos;

            // LocalStorage'ı güncelle
            localStorage.setItem('appProjects', JSON.stringify(state.projects));
            localStorage.setItem('appDefinitions', JSON.stringify(state.definitions));
            localStorage.setItem('appSettings', JSON.stringify(state.settings));

            console.log('Otomatik veri yükleme tamamlandı');
            return true;
        } catch (error) {
            console.error('Otomatik veri yükleme hatası:', error);
            return false;
        }
    },

    // Mevcut verileri kontrol et ve istatistik göster
    async checkExistingData() {
        if (!window.state || !window.state.folderHandles || !window.state.folderHandles.data) {
            return null;
        }

        try {
            const existingData = await FileSystemManager.loadFromFile('app_data_export.json');
            return existingData ? {
                exists: true,
                metadata: existingData.metadata,
                counts: {
                    currencies: existingData.currencies?.length || 0,
                    projects: existingData.projects?.length || 0,
                    contacts: existingData.contacts?.length || 0,
                    users: existingData.users?.length || 0
                }
            } : { exists: false };
        } catch (error) {
            console.error('Veri kontrol hatası:', error);
            return { exists: false, error: error.message };
        }
    }
};

/* ===== ÇOK DİL DESTEĞİ ===== */
const I18N = {
    currentLang: 'tr',
    translations: {
        tr: {
            // Navigasyon
            dashboard: 'Dashboard',
            projects: 'Projeler',
            newProject: 'Yeni Proje',
            calendar: 'Takvim',
            guide: 'Rehber',
            backup: 'Yedekleme',
            settings: 'Ayarlar',
            
            // Dashboard
            totalProjects: 'Toplam Proje',
            activeProjects: 'Devam Ediyor',
            completedProjects: 'Tamamlandı',
            averageProgress: 'Ort. İlerleme',
            totalBudget: 'Toplam Bütçe',
            actualBudget: 'Gerçekleşen Bütçe',
            budgetRatio: 'Bütçe Oranı',
            
            // Sistem Tanımları
            systemDefinitions: 'Sistem Tanımları',
            currency: 'Para Birimi',
            hierarchy: 'Hiyerarşi',
            projectStatus: 'Proje Durumu',
            users: 'Kullanıcılar',
            folders: 'Alt Klasörler',
            addCurrency: 'Para Birimi Ekle',
            addStatus: 'Durum Ekle',
            addUser: 'Kullanıcı Ekle',
            addFolder: 'Klasör Ekle',
            
            // Genel
            search: 'Ara...',
            save: 'Kaydet',
            cancel: 'İptal',
            delete: 'Sil',
            edit: 'Düzenle',
            confirm: 'Onayla',
            success: 'Başarılı',
            error: 'Hata',
            warning: 'Uyarı'
        },
        en: {
            // Navigation
            dashboard: 'Dashboard',
            projects: 'Projects',
            newProject: 'New Project',
            calendar: 'Calendar',
            guide: 'Directory',
            backup: 'Backup',
            settings: 'Settings',
            
            // Dashboard
            totalProjects: 'Total Projects',
            activeProjects: 'Active',
            completedProjects: 'Completed',
            averageProgress: 'Avg. Progress',
            totalBudget: 'Total Budget',
            actualBudget: 'Actual Budget',
            budgetRatio: 'Budget Ratio',
            
            // System Definitions
            systemDefinitions: 'System Definitions',
            currency: 'Currency',
            hierarchy: 'Hierarchy',
            projectStatus: 'Project Status',
            users: 'Users',
            folders: 'Subfolders',
            addCurrency: 'Add Currency',
            addStatus: 'Add Status',
            addUser: 'Add User',
            addFolder: 'Add Folder',
            
            // General
            search: 'Search...',
            save: 'Save',
            cancel: 'Cancel',
            delete: 'Delete',
            edit: 'Edit',
            confirm: 'Confirm',
            success: 'Success',
            error: 'Error',
            warning: 'Warning'
        }
    },

    init() {
        const savedLang = localStorage.getItem('preferredLanguage') || 'tr';
        this.setLanguage(savedLang);
    },

    setLanguage(lang) {
        this.currentLang = lang;
        localStorage.setItem('preferredLanguage', lang);
        this.applyTranslations();
        
        if (window.state) {
            window.state.settings.language = lang;
            if (window.saveSettings) {
                window.saveSettings();
            }
        }
    },

    applyTranslations() {
        const texts = this.translations[this.currentLang];
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            if (texts[key]) {
                el.textContent = texts[key];
            }
        });

        this.translateDynamicContent();
    },

    translateDynamicContent() {
        const texts = this.translations[this.currentLang];
        
        const kpiLabels = document.querySelectorAll('.kpi-label');
        kpiLabels.forEach(label => {
            const originalText = label.textContent.trim();
            const translationMap = {
                'Toplam Proje': 'totalProjects',
                'Devam Ediyor': 'activeProjects',
                'Tamamlandı': 'completedProjects',
                'Ort. İlerleme': 'averageProgress',
                'Toplam Bütçe': 'totalBudget',
                'Gerçekleşen Bütçe': 'actualBudget',
                'Bütçe Oranı': 'budgetRatio'
            };
            
            if (translationMap[originalText] && texts[translationMap[originalText]]) {
                label.textContent = texts[translationMap[originalText]];
            }
        });

        const buttons = document.querySelectorAll('.btn');
        buttons.forEach(btn => {
            const originalText = btn.textContent.trim();
            const translationMap = {
                'Para Birimi Ekle': 'addCurrency',
                'Durum Ekle': 'addStatus',
                'Kullanıcı Ekle': 'addUser',
                'Klasör Ekle': 'addFolder',
                'Kaydet': 'save',
                'İptal': 'cancel'
            };
            
            if (translationMap[originalText] && texts[translationMap[originalText]]) {
                btn.textContent = texts[translationMap[originalText]];
            }
        });
    },

    t(key) {
        return this.translations[this.currentLang][key] || key;
    }
};

/* ===== DOSYA SİSTEMİ YÖNETİMİ ===== */
const FileSystemManager = {
    async saveToFile(filename, data) {
        if (!window.state || !window.state.folderHandles || !window.state.folderHandles.data) {
            return this.saveToLocalStorage(filename, data);
        }

        try {
            const jsonData = JSON.stringify(data, null, 2);
            const blob = new Blob([jsonData], { type: 'application/json' });
            
            if (isFileSystemSupported) {
                const fileHandle = await window.state.folderHandles.data.getFileHandle(filename, { create: true });
                const writable = await fileHandle.createWritable();
                await writable.write(blob);
                await writable.close();
            }
            
            // LocalStorage'da da yedekle
            localStorage.setItem(filename.replace('.json', ''), JSON.stringify(data));
            return true;
        } catch (error) {
            console.error('Dosya kaydedilirken hata:', error);
            return this.saveToLocalStorage(filename, data);
        }
    },

    async loadFromFile(filename) {
        if (!window.state || !window.state.folderHandles || !window.state.folderHandles.data) {
            return this.loadFromLocalStorage(filename);
        }

        try {
            if (isFileSystemSupported) {
                const fileHandle = await window.state.folderHandles.data.getFileHandle(filename);
                const file = await fileHandle.getFile();
                const content = await file.text();
                const data = JSON.parse(content);
                return data;
            } else {
                return this.loadFromLocalStorage(filename);
            }
        } catch (error) {
            console.error('Dosya yüklenirken hata:', error);
            return this.loadFromLocalStorage(filename);
        }
    },

    saveToLocalStorage(filename, data) {
        try {
            localStorage.setItem(filename.replace('.json', ''), JSON.stringify(data));
            return true;
        } catch (error) {
            console.error('localStorage kaydedilirken hata:', error);
            return false;
        }
    },

    loadFromLocalStorage(filename) {
        try {
            const key = filename.replace('.json', '');
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        } catch (error) {
            console.error('localStorage yüklenirken hata:', error);
            return null;
        }
    },

    async saveSystemDefinitions() {
        if (!window.state || !window.state.definitions) return false;

        const definitions = window.state.definitions;
        const files = {
            'currencies.json': definitions.currencies,
            'hierarchy.json': definitions.hierarchy,
            'project_statuses.json': definitions.statuses,
            'users.json': definitions.users,
            'subfolders.json': definitions.folders,
            'hierarchy_labels.json': definitions.hierarchyLabels || {
                level1: 'Seviye 1',
                level2: 'Seviye 2', 
                level3: 'Seviye 3',
                level4: 'Seviye 4'
            }
        };

        let allSuccess = true;
        for (const [filename, data] of Object.entries(files)) {
            const success = await this.saveToFile(filename, data);
            if (!success) allSuccess = false;
        }

        return allSuccess;
    },

    async loadSystemDefinitions() {
        if (!window.state) return false;

        const files = ['currencies', 'hierarchy', 'project_statuses', 'users', 'subfolders', 'hierarchy_labels'];
        let loadedCount = 0;

        for (const file of files) {
            const data = await this.loadFromFile(file + '.json');
            if (data && window.state.definitions) {
                if (file === 'hierarchy_labels') {
                    window.state.definitions.hierarchyLabels = data;
                } else {
                    window.state.definitions[file] = data;
                }
                loadedCount++;
            }
        }

        return loadedCount > 0;
    },

    async saveCalendarData(calendarData) {
        return await this.saveToFile('calendar_data.json', calendarData);
    },

    async loadCalendarData() {
        return await this.loadFromFile('calendar_data.json');
    },

    async saveContactsData(contactsData) {
        return await this.saveToFile('contacts_data.json', contactsData);
    },

    async loadContactsData() {
        return await this.loadFromFile('contacts_data.json');
    },

    // YENİ: Ayarları Veri Deposu'na Kaydetme
    async saveSettingsToDataFolder() {
        if (!window.state) return false;

        try {
            const settings = {
                systemDefinitions: window.state.definitions,
                themeSettings: window.state.settings,
                securitySettings: window.state.security,
                savedAt: new Date().toISOString(),
                version: '4.0'
            };

            const success = await this.saveToFile('app_settings.json', settings);
            return success;
        } catch (error) {
            console.error('Ayarlar kaydedilirken hata:', error);
            return false;
        }
    },

    // YENİ: Ayarları Veri Deposu'ndan Yükleme
    async loadSettingsFromDataFolder() {
        if (!window.state) return false;

        try {
            const settings = await this.loadFromFile('app_settings.json');
            if (settings) {
                // Sistem tanımlamalarını yükle
                if (settings.systemDefinitions) {
                    window.state.definitions = { ...window.state.definitions, ...settings.systemDefinitions };
                }
                
                // Tema ayarlarını yükle
                if (settings.themeSettings) {
                    window.state.settings = { ...window.state.settings, ...settings.themeSettings };
                    if (window.applySettings) window.applySettings();
                }
                
                // Güvenlik ayarlarını yükle
                if (settings.securitySettings) {
                    window.state.security = { ...window.state.security, ...settings.securitySettings };
                }
                
                return true;
            }
            return false;
        } catch (error) {
            console.error('Ayarlar yüklenirken hata:', error);
            return false;
        }
    }
};

/* ===== BACKUP YÜKLEME SİSTEMİ ===== */
const BackupLoader = {
    async loadBackupFile() {
        return new Promise((resolve) => {
            const fileInput = document.createElement('input');
            fileInput.type = 'file';
            fileInput.accept = '.json,.backup';
            fileInput.style.display = 'none';
            
            fileInput.onchange = (e) => {
                const file = e.target.files[0];
                if (!file) {
                    resolve(null);
                    return;
                }
                
                const reader = new FileReader();
                reader.onload = (event) => {
                    try {
                        const backupData = JSON.parse(event.target.result);
                        resolve(backupData);
                    } catch (error) {
                        console.error('Backup dosyası okunurken hata:', error);
                        alert('❌ Geçersiz backup dosyası!');
                        resolve(null);
                    }
                };
                
                reader.readAsText(file);
            };
            
            document.body.appendChild(fileInput);
            fileInput.click();
            document.body.removeChild(fileInput);
        });
    },

    async restoreFromBackup(backupData, mergeMode = false) {
        if (!backupData || !window.state) {
            alert('❌ Geçersiz backup verisi!');
            return false;
        }

        try {
            // Backup doğrulama
            if (!this.validateBackup(backupData)) {
                alert('❌ Geçersiz backup formatı!');
                return false;
            }

            if (mergeMode) {
                // Birleştirme modu
                this.mergeBackupData(backupData);
                alert('✅ Backup başarıyla birleştirildi!');
            } else {
                // Üzerine yazma modu
                this.overwriteWithBackup(backupData);
                alert('✅ Backup başarıyla geri yüklendi!');
            }

            // LocalStorage'ı güncelle
            this.updateLocalStorage();
            
            // Verileri dosyaya kaydet
            await DataImportExport.exportAllData();
            
            // Sayfayı yenile
            setTimeout(() => {
                if (window.showPage) window.showPage('dashboard');
            }, 1000);
            
            return true;
        } catch (error) {
            console.error('Backup geri yüklenirken hata:', error);
            alert('❌ Backup geri yüklenirken hata oluştu: ' + error.message);
            return false;
        }
    },

    validateBackup(backupData) {
        // Basit backup doğrulama
        return backupData && 
               (backupData.projects !== undefined || 
                backupData.definitions !== undefined ||
                backupData.settings !== undefined);
    },

    mergeBackupData(backupData) {
        // Projeleri birleştir
        if (backupData.projects && Array.isArray(backupData.projects)) {
            const existingIds = new Set(window.state.projects.map(p => p.id));
            backupData.projects.forEach(project => {
                if (!existingIds.has(project.id)) {
                    window.state.projects.push(project);
                }
            });
        }

        // Tanımlamaları birleştir (benzersiz olanları ekle)
        if (backupData.definitions) {
            this.mergeDefinitions(backupData.definitions);
        }

        // Ayarları birleştir (yeni ayarları koru)
        if (backupData.settings) {
            window.state.settings = { ...backupData.settings, ...window.state.settings };
        }
    },

    mergeDefinitions(backupDefinitions) {
        // Para birimlerini birleştir
        if (backupDefinitions.currencies) {
            const existingCodes = new Set(window.state.definitions.currencies.map(c => c.code));
            backupDefinitions.currencies.forEach(currency => {
                if (!existingCodes.has(currency.code)) {
                    window.state.definitions.currencies.push(currency);
                }
            });
        }

        // Durumları birleştir
        if (backupDefinitions.statuses) {
            const existingIds = new Set(window.state.definitions.statuses.map(s => s.id));
            backupDefinitions.statuses.forEach(status => {
                if (!existingIds.has(status.id)) {
                    window.state.definitions.statuses.push(status);
                }
            });
        }

        // Kullanıcıları birleştir
        if (backupDefinitions.users) {
            const existingUsernames = new Set(window.state.definitions.users.map(u => u.username));
            backupDefinitions.users.forEach(user => {
                if (!existingUsernames.has(user.username)) {
                    window.state.definitions.users.push(user);
                }
            });
        }
    },

    overwriteWithBackup(backupData) {
        // Tüm verileri backup ile değiştir
        if (backupData.projects) window.state.projects = backupData.projects;
        if (backupData.definitions) window.state.definitions = backupData.definitions;
        if (backupData.settings) window.state.settings = backupData.settings;
        if (backupData.security) window.state.security = backupData.security;
    },

    updateLocalStorage() {
        if (window.state) {
            localStorage.setItem('appProjects', JSON.stringify(window.state.projects));
            localStorage.setItem('appDefinitions', JSON.stringify(window.state.definitions));
            localStorage.setItem('appSettings', JSON.stringify(window.state.settings));
            localStorage.setItem('securitySettings', JSON.stringify(window.state.security));
        }
    },

    async showBackupRestoreOptions(backupData) {
        return new Promise((resolve) => {
            const modalHtml = `
                <div class="modal fade" id="backupRestoreModal" tabindex="-1">
                    <div class="modal-dialog">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title">Backup Geri Yükleme Seçenekleri</h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                            </div>
                            <div class="modal-body">
                                <div class="alert alert-info">
                                    <strong>Backup Bilgileri:</strong><br>
                                    - Proje Sayısı: ${backupData.projects?.length || 0}<br>
                                    - Para Birimleri: ${backupData.definitions?.currencies?.length || 0}<br>
                                    - Durumlar: ${backupData.definitions?.statuses?.length || 0}<br>
                                    - Kullanıcılar: ${backupData.definitions?.users?.length || 0}
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Geri Yükleme Modu:</label>
                                    <select class="form-select" id="restoreMode">
                                        <option value="overwrite">Üzerine Yaz (Tüm verileri değiştir)</option>
                                        <option value="merge">Birleştir (Yeni verileri ekle)</option>
                                    </select>
                                </div>
                                <div class="form-check mb-3">
                                    <input class="form-check-input" type="checkbox" id="backupConfirm">
                                    <label class="form-check-label" for="backupConfirm">
                                        Bu işlemin geri alınamaz olduğunu anlıyorum
                                    </label>
                                </div>
                            </div>
                            <div class="modal-footer">
                                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">İptal</button>
                                <button type="button" class="btn btn-primary" id="confirmRestore">Geri Yükle</button>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            // Modal'ı ekle
            if (!document.getElementById('backupRestoreModal')) {
                document.body.insertAdjacentHTML('beforeend', modalHtml);
            }

            const modal = new bootstrap.Modal(document.getElementById('backupRestoreModal'));
            const confirmBtn = document.getElementById('confirmRestore');
            
            confirmBtn.onclick = () => {
                const restoreMode = document.getElementById('restoreMode').value;
                const confirmed = document.getElementById('backupConfirm').checked;
                
                if (!confirmed) {
                    alert('Lütfen onay kutusunu işaretleyin!');
                    return;
                }
                
                modal.hide();
                resolve(restoreMode);
            };

            modal._element.addEventListener('hidden.bs.modal', () => {
                resolve(null);
            });

            modal.show();
        });
    }
};

/* ===== RİSK YÖNETİMİ ===== */
const RiskManagement = {
    risks: [],

    init() {
        this.loadRisks();
        this.renderRiskMatrix();
        this.renderRisksTable();
        this.updateRiskStats();
    },

    addRisk(riskData) {
        const risk = {
            id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
            ...riskData,
            score: riskData.probability * riskData.impact,
            status: 'active',
            createdAt: new Date().toISOString().split('T')[0],
            createdBy: window.state ? (window.state.currentUser?.username || 'Sistem') : 'Sistem'
        };
        
        this.risks.push(risk);
        this.saveRisks();
        this.renderRiskMatrix();
        this.renderRisksTable();
        this.updateRiskStats();
        this.updateDashboardRisks();
        
        return risk;
    },

    renderRiskMatrix() {
        const matrix = document.getElementById('riskMatrix');
        if (!matrix) return;
        
        matrix.innerHTML = '';
        
        matrix.style.display = 'grid';
        matrix.style.gridTemplateColumns = 'repeat(5, 1fr)';
        matrix.style.gap = '4px';
        matrix.style.marginTop = '1rem';
        
        for (let impact = 5; impact >= 1; impact--) {
            for (let probability = 1; probability <= 5; probability++) {
                const cell = document.createElement('div');
                cell.className = `risk-cell ${this.getRiskClass(probability, impact)}`;
                cell.style.padding = '8px';
                cell.style.borderRadius = '4px';
                cell.style.textAlign = 'center';
                cell.style.fontSize = '0.8rem';
                cell.style.cursor = 'pointer';
                cell.style.transition = 'all 0.3s ease';
                
                cell.textContent = `${probability}x${impact}`;
                cell.title = `Olasılık: ${probability}, Etki: ${impact}`;
                
                const risksInCell = this.risks.filter(r => 
                    r.probability === probability && r.impact === impact && r.status === 'active'
                );
                
                if (risksInCell.length > 0) {
                    cell.innerHTML += `<br><small style="font-size: 0.7rem;">${risksInCell.length} risk</small>`;
                    cell.style.transform = 'scale(1.05)';
                    cell.style.boxShadow = '0 2px 8px rgba(0,0,0,0.2)';
                }
                
                cell.onclick = () => this.showRisksInCell(probability, impact);
                matrix.appendChild(cell);
            }
        }
    },

    getRiskClass(probability, impact) {
        const score = probability * impact;
        if (score <= 4) return 'risk-low';
        if (score <= 12) return 'risk-medium';
        return 'risk-high';
    },

    showRisksInCell(probability, impact) {
        const risks = this.risks.filter(r => 
            r.probability === probability && r.impact === impact && r.status === 'active'
        );
        
        if (risks.length > 0) {
            let message = `Bu hücredeki riskler (${risks.length} adet):\n\n`;
            risks.forEach(risk => {
                const project = window.state && window.state.projects ? 
                    window.state.projects.find(p => p.id === risk.projectId) : null;
                const projectName = project ? project.name : 'Genel';
                message += `• ${risk.description} (${projectName})\n`;
            });
            alert(message);
        }
    },

    renderRisksTable() {
        const tbody = document.getElementById('tblRisks');
        if (!tbody) return;
        
        tbody.innerHTML = '';
        
        this.risks.forEach(risk => {
            const project = window.state && window.state.projects ? 
                window.state.projects.find(p => p.id === risk.projectId) : null;
                
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${this.escapeHtml(risk.description)}</td>
                <td>${project ? this.escapeHtml(project.name) : '-'}</td>
                <td>${risk.probability}/5</td>
                <td>${risk.impact}/5</td>
                <td><span class="badge ${this.getRiskClass(risk.probability, risk.impact)}">${risk.score}</span></td>
                <td>
                    <select class="form-select form-select-sm" onchange="RiskManagement.updateRiskStatus('${risk.id}', this.value)">
                        <option value="active" ${risk.status === 'active' ? 'selected' : ''}>Aktif</option>
                        <option value="monitoring" ${risk.status === 'monitoring' ? 'selected' : ''}>İzlemede</option>
                        <option value="resolved" ${risk.status === 'resolved' ? 'selected' : ''}>Çözüldü</option>
                        <option value="closed" ${risk.status === 'closed' ? 'selected' : ''}>Kapandı</option>
                    </select>
                </td>
                <td>
                    <button class="btn btn-sm btn-outline-danger" onclick="RiskManagement.deleteRisk('${risk.id}')">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    },

    updateRiskStatus(riskId, newStatus) {
        const risk = this.risks.find(r => r.id === riskId);
        if (risk) {
            risk.status = newStatus;
            this.saveRisks();
            this.renderRiskMatrix();
            this.updateRiskStats();
            this.updateDashboardRisks();
        }
    },

    deleteRisk(riskId) {
        if (confirm('Bu riski silmek istediğinizden emin misiniz?')) {
            this.risks = this.risks.filter(r => r.id !== riskId);
            this.saveRisks();
            this.renderRiskMatrix();
            this.renderRisksTable();
            this.updateRiskStats();
            this.updateDashboardRisks();
        }
    },

    updateRiskStats() {
        const totalRisks = this.risks.filter(r => r.status === 'active').length;
        const highRisks = this.risks.filter(r => r.status === 'active' && this.getRiskClass(r.probability, r.impact) === 'risk-high').length;
        const mediumRisks = this.risks.filter(r => r.status === 'active' && this.getRiskClass(r.probability, r.impact) === 'risk-medium').length;
        const lowRisks = this.risks.filter(r => r.status === 'active' && this.getRiskClass(r.probability, r.impact) === 'risk-low').length;

        this.updateRiskKPI('totalRisks', totalRisks);
        this.updateRiskKPI('highRisks', highRisks);
        this.updateRiskKPI('mediumRisks', mediumRisks);
        this.updateRiskKPI('lowRisks', lowRisks);
    },

    updateRiskKPI(elementId, value) {
        const element = document.getElementById(elementId);
        if (element) {
            element.textContent = value;
        }
    },

    updateDashboardRisks() {
        const kpiRisks = document.getElementById('kpiRisks');
        if (kpiRisks) {
            const activeRisks = this.risks.filter(r => r.status === 'active').length;
            kpiRisks.textContent = activeRisks;
        }
    },

    saveRisks() {
        return FileSystemManager.saveToFile('risks.json', this.risks);
    },

    loadRisks() {
        FileSystemManager.loadFromFile('risks.json').then(data => {
            if (data && Array.isArray(data)) {
                this.risks = data;
            }
        });
    },

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};

/* ===== BACKUP VE RECOVERY ===== */
const BackupManager = {
    backups: [],

    init() {
        this.loadBackups();
        this.renderBackupList();
        this.updateSystemHealth();
        this.setupAutoBackup();
        this.setupBackupLoader();
    },

    async createBackup(name = null, type = 'manual') {
        if (!window.state) {
            alert('Sistem durumu yüklenemedi!');
            return null;
        }

        const backupData = {
            projects: window.state.projects || [],
            definitions: window.state.definitions || {},
            settings: window.state.settings || {},
            security: window.state.security || {},
            backupDate: new Date().toISOString(),
            version: '4.0'
        };
        
        const backup = {
            id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
            name: name || `Backup-${new Date().toLocaleString('tr-TR').replace(/[/:\\]/g, '-')}`,
            timestamp: new Date().toISOString(),
            data: backupData,
            size: JSON.stringify(backupData).length,
            type: type
        };

        this.backups.unshift(backup);
        
        const success = await FileSystemManager.saveToFile(`backup_${backup.id}.json`, backup);
        if (success) {
            this.saveBackups();
            this.renderBackupList();
            this.updateSystemHealth();
            
            return backup;
        } else {
            alert('Backup oluşturulurken hata oluştu!');
            return null;
        }
    },

    async restoreBackup(backupId) {
        const backup = this.backups.find(b => b.id === backupId);
        if (!backup) {
            alert('Backup bulunamadı!');
            return false;
        }

        if (confirm('BU BACKUP\'I GERİ YÜKLEMEK İSTEDİĞİNİZDEN EMİN MİSİNİZ?\n\nMevcut tüm verileriniz bu backup ile değiştirilecektir!')) {
            try {
                Object.keys(backup.data).forEach(key => {
                    if (window.state && window.state[key] !== undefined) {
                        window.state[key] = backup.data[key];
                    }
                });
                
                localStorage.setItem('appProjects', JSON.stringify(window.state.projects));
                localStorage.setItem('appDefinitions', JSON.stringify(window.state.definitions));
                localStorage.setItem('appSettings', JSON.stringify(window.state.settings));
                localStorage.setItem('securitySettings', JSON.stringify(window.state.security));
                
                await FileSystemManager.saveSystemDefinitions();
                
                alert('✅ Backup başarıyla geri yüklendi! Sayfa yeniden yükleniyor...');
                setTimeout(() => location.reload(), 2000);
                return true;
            } catch (error) {
                console.error('Backup geri yükleme hatası:', error);
                alert('Backup geri yükleme hatası: ' + error.message);
                return false;
            }
        }
        
        return false;
    },

    renderBackupList() {
        const container = document.getElementById('backupList');
        if (!container) return;

        container.innerHTML = '';
        
        if (this.backups.length === 0) {
            container.innerHTML = '<div class="text-center text-muted p-3">Henüz backup bulunmuyor</div>';
            return;
        }
        
        this.backups.slice(0, 10).forEach(backup => {
            const div = document.createElement('div');
            div.className = `backup-item card p-3 mb-2`;
            div.style.borderLeft = `4px solid ${
                backup.type === 'auto' ? 'var(--warning-color)' : 
                backup.type === 'manual' ? 'var(--success-color)' : 'var(--primary-color)'
            }`;
            
            div.innerHTML = `
                <div class="d-flex justify-content-between align-items-center">
                    <div class="flex-grow-1">
                        <h6 class="mb-1">${this.escapeHtml(backup.name)}</h6>
                        <small class="text-muted">${new Date(backup.timestamp).toLocaleString('tr-TR')}</small>
                        <br>
                        <small class="text-muted">${Math.round(backup.size / 1024)} KB - ${this.getBackupTypeText(backup.type)}</small>
                    </div>
                    <div class="btn-group">
                        <button class="btn btn-sm btn-outline-primary" onclick="BackupManager.restoreBackup('${backup.id}')" title="Geri Yükle">
                            <i class="bi bi-arrow-clockwise"></i>
                        </button>
                        <button class="btn btn-sm btn-outline-danger" onclick="BackupManager.deleteBackup('${backup.id}')" title="Sil">
                            <i class="bi bi-trash"></i>
                        </button>
                    </div>
                </div>
            `;
            container.appendChild(div);
        });
    },

    getBackupTypeText(type) {
        const types = {
            'manual': 'Manuel',
            'auto': 'Otomatik',
            'scheduled': 'Zamanlanmış'
        };
        return types[type] || type;
    },

    deleteBackup(backupId) {
        if (confirm('Bu backup\'ı silmek istediğinizden emin misiniz?')) {
            this.backups = this.backups.filter(b => b.id !== backupId);
            this.saveBackups();
            this.renderBackupList();
            this.updateSystemHealth();
        }
    },

    updateSystemHealth() {
        this.updateKPI('totalBackups', this.backups.length);
        
        const lastBackupElement = document.getElementById('lastBackup');
        if (lastBackupElement) {
            if (this.backups.length > 0) {
                const last = this.backups[0];
                lastBackupElement.textContent = new Date(last.timestamp).toLocaleString('tr-TR');
            } else {
                lastBackupElement.textContent = '-';
            }
        }
        
        const totalDataElement = document.getElementById('totalData');
        if (totalDataElement) {
            const totalSize = this.backups.reduce((sum, backup) => sum + backup.size, 0);
            totalDataElement.textContent = Math.round(totalSize / 1024) + ' KB';
        }
        
        const storageProgress = document.getElementById('storageProgress');
        if (storageProgress) {
            const totalSize = this.backups.reduce((sum, backup) => sum + backup.size, 0);
            const progress = Math.min((totalSize / (1024 * 1024)) * 100, 100);
            storageProgress.style.width = progress + '%';
            storageProgress.textContent = Math.round(progress) + '%';
            
            if (progress > 80) {
                storageProgress.className = 'progress-bar bg-danger';
            } else if (progress > 60) {
                storageProgress.className = 'progress-bar bg-warning';
            } else {
                storageProgress.className = 'progress-bar bg-success';
            }
        }
    },

    updateKPI(elementId, value) {
        const element = document.getElementById(elementId);
        if (element) {
            element.textContent = value;
        }
    },

    saveBackups() {
        return FileSystemManager.saveToFile('backup_index.json', this.backups);
    },

    loadBackups() {
        FileSystemManager.loadFromFile('backup_index.json').then(data => {
            if (data && Array.isArray(data)) {
                this.backups = data;
            }
        });
    },

    setupAutoBackup() {
        const autoBackup = localStorage.getItem('autoBackup');
        if (autoBackup === 'true') {
            setInterval(() => {
                this.createBackup(`Oto-Backup-${new Date().toLocaleString('tr-TR')}`, 'auto');
            }, 24 * 60 * 60 * 1000);
        }
    },

    // YENİ: Backup Yükleme Sistemi
    setupBackupLoader() {
        const btnLoadBackup = document.getElementById('btnLoadBackup');
        if (btnLoadBackup) {
            btnLoadBackup.addEventListener('click', async () => {
                await this.loadAndRestoreBackup();
            });
        }
    },

    async loadAndRestoreBackup() {
        try {
            const backupData = await BackupLoader.loadBackupFile();
            if (!backupData) return;

            const restoreMode = await BackupLoader.showBackupRestoreOptions(backupData);
            if (!restoreMode) return;

            const mergeMode = restoreMode === 'merge';
            const success = await BackupLoader.restoreFromBackup(backupData, mergeMode);
            
            if (success) {
                // Ayarları Veri Deposu'na kaydet
                await FileSystemManager.saveSettingsToDataFolder();
            }
        } catch (error) {
            console.error('Backup yükleme hatası:', error);
            alert('Backup yüklenirken hata oluştu: ' + error.message);
        }
    },

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};

/* ===== TAKVİM YÖNETİMİ ===== */
const CalendarManager = {
    todos: [],
    currentDate: new Date(),

    init() {
        this.loadTodos();
        this.renderCalendar();
        this.renderTodoList();
        this.setupEventListeners();
    },

    setupEventListeners() {
        document.getElementById('addTodoBtn')?.addEventListener('click', () => this.showAddTodoModal());
        document.getElementById('prevMonth')?.addEventListener('click', () => this.changeMonth(-1));
        document.getElementById('nextMonth')?.addEventListener('click', () => this.changeMonth(1));
        document.getElementById('currentMonth')?.addEventListener('click', () => this.currentDate = new Date());
    },

    changeMonth(direction) {
        this.currentDate.setMonth(this.currentDate.getMonth() + direction);
        this.renderCalendar();
    },

    renderCalendar() {
        const calendar = document.getElementById('calendarGrid');
        if (!calendar) return;

        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();
        
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const daysInMonth = lastDay.getDate();
        
        calendar.innerHTML = '';

        // Hafta numaraları ve gün başlıkları
        const headerRow = document.createElement('div');
        headerRow.className = 'calendar-row';
        headerRow.innerHTML = `
            <div class="calendar-cell week-header">Hafta</div>
            <div class="calendar-cell day-header">Paz</div>
            <div class="calendar-cell day-header">Pzt</div>
            <div class="calendar-cell day-header">Sal</div>
            <div class="calendar-cell day-header">Çar</div>
            <div class="calendar-cell day-header">Per</div>
            <div class="calendar-cell day-header">Cum</div>
            <div class="calendar-cell day-header">Cmt</div>
        `;
        calendar.appendChild(headerRow);

        let currentWeek = this.getWeekNumber(firstDay);
        let currentRow = document.createElement('div');
        currentRow.className = 'calendar-row';
        
        // Hafta numarası
        const weekCell = document.createElement('div');
        weekCell.className = 'calendar-cell week-number';
        weekCell.textContent = currentWeek;
        currentRow.appendChild(weekCell);

        // Boş günler
        for (let i = 0; i < firstDay.getDay(); i++) {
            const emptyCell = document.createElement('div');
            emptyCell.className = 'calendar-cell empty';
            currentRow.appendChild(emptyCell);
        }

        // Günler
        for (let day = 1; day <= daysInMonth; day++) {
            const date = new Date(year, month, day);
            if (date.getDay() === 0 && day > 1) {
                calendar.appendChild(currentRow);
                currentWeek = this.getWeekNumber(date);
                currentRow = document.createElement('div');
                currentRow.className = 'calendar-row';
                
                const weekCell = document.createElement('div');
                weekCell.className = 'calendar-cell week-number';
                weekCell.textContent = currentWeek;
                currentRow.appendChild(weekCell);
            }

            const dayCell = document.createElement('div');
            dayCell.className = 'calendar-cell day-cell';
            dayCell.innerHTML = `
                <div class="day-number">${day}</div>
                <div class="day-todos"></div>
            `;

            const dayTodos = this.todos.filter(todo => 
                todo.date === date.toISOString().split('T')[0]
            );
            
            if (dayTodos.length > 0) {
                dayCell.classList.add('has-todos');
                dayTodos.forEach(todo => {
                    const todoElement = document.createElement('div');
                    todoElement.className = `calendar-todo ${todo.priority}`;
                    todoElement.textContent = todo.title;
                    todoElement.title = todo.description;
                    dayCell.querySelector('.day-todos').appendChild(todoElement);
                });
            }

            currentRow.appendChild(dayCell);
        }

        calendar.appendChild(currentRow);
    },

    getWeekNumber(date) {
        const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
        const pastDaysOfYear = (date - firstDayOfYear) / 86400000;
        return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
    },

    showAddTodoModal() {
        const modal = `
            <div class="modal fade" id="addTodoModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Yapılacak Ekle</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="mb-3">
                                <label class="form-label">Başlık</label>
                                <input type="text" class="form-control" id="todoTitle">
                            </div>
                            <div class="mb-3">
                                <label class="form-label">Açıklama</label>
                                <textarea class="form-control" id="todoDescription" rows="3"></textarea>
                            </div>
                            <div class="mb-3">
                                <label class="form-label">Tarih</label>
                                <input type="date" class="form-control" id="todoDate">
                            </div>
                            <div class="mb-3">
                                <label class="form-label">Öncelik</label>
                                <select class="form-select" id="todoPriority">
                                    <option value="low">Düşük</option>
                                    <option value="medium" selected>Orta</option>
                                    <option value="high">Yüksek</option>
                                </select>
                            </div>
                            <div class="mb-3">
                                <label class="form-label">Proje</label>
                                <select class="form-select" id="todoProject">
                                    <option value="">Proje Seçin</option>
                                    ${window.state?.projects?.map(p => `<option value="${p.id}">${p.name}</option>`).join('') || ''}
                                </select>
                            </div>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">İptal</button>
                            <button type="button" class="btn btn-primary" onclick="CalendarManager.addTodo()">Kaydet</button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        if (!document.getElementById('addTodoModal')) {
            document.body.insertAdjacentHTML('beforeend', modal);
        }

        const todoModal = new bootstrap.Modal(document.getElementById('addTodoModal'));
        document.getElementById('todoDate').value = new Date().toISOString().split('T')[0];
        todoModal.show();
    },

    addTodo() {
        const title = document.getElementById('todoTitle').value.trim();
        const description = document.getElementById('todoDescription').value.trim();
        const date = document.getElementById('todoDate').value;
        const priority = document.getElementById('todoPriority').value;
        const projectId = document.getElementById('todoProject').value;

        if (!title) {
            alert('Lütfen başlık girin!');
            return;
        }

        const todo = {
            id: Date.now().toString(),
            title,
            description,
            date,
            priority,
            projectId,
            completed: false,
            createdAt: new Date().toISOString()
        };

        this.todos.push(todo);
        this.saveTodos();
        this.renderCalendar();
        this.renderTodoList();

        const modal = bootstrap.Modal.getInstance(document.getElementById('addTodoModal'));
        modal.hide();

        alert('Yapılacak başarıyla eklendi!');
    },

    renderTodoList() {
        const container = document.getElementById('todoList');
        if (!container) return;

        container.innerHTML = '';

        const today = new Date().toISOString().split('T')[0];
        const upcomingTodos = this.todos
            .filter(todo => !todo.completed && todo.date >= today)
            .sort((a, b) => new Date(a.date) - new Date(b.date))
            .slice(0, 10);

        if (upcomingTodos.length === 0) {
            container.innerHTML = '<div class="text-center text-muted p-3">Henüz yapılacak yok</div>';
            return;
        }

        upcomingTodos.forEach(todo => {
            const project = window.state?.projects?.find(p => p.id === todo.projectId);
            const todoElement = document.createElement('div');
            todoElement.className = `todo-item card p-3 mb-2 border-${todo.priority}`;
            todoElement.innerHTML = `
                <div class="d-flex justify-content-between align-items-start">
                    <div class="flex-grow-1">
                        <h6 class="mb-1">${this.escapeHtml(todo.title)}</h6>
                        <p class="text-muted small mb-1">${this.escapeHtml(todo.description)}</p>
                        <div class="d-flex gap-2">
                            <small class="text-muted">${new Date(todo.date).toLocaleDateString('tr-TR')}</small>
                            ${project ? `<small class="badge bg-primary">${this.escapeHtml(project.name)}</small>` : ''}
                            <small class="badge bg-${this.getPriorityColor(todo.priority)}">${this.getPriorityText(todo.priority)}</small>
                        </div>
                    </div>
                    <div class="btn-group">
                        <button class="btn btn-sm btn-outline-success" onclick="CalendarManager.toggleTodo('${todo.id}')" title="Tamamla">
                            <i class="bi bi-check"></i>
                        </button>
                        <button class="btn btn-sm btn-outline-danger" onclick="CalendarManager.deleteTodo('${todo.id}')" title="Sil">
                            <i class="bi bi-trash"></i>
                        </button>
                    </div>
                </div>
            `;
            container.appendChild(todoElement);
        });
    },

    getPriorityColor(priority) {
        const colors = { low: 'success', medium: 'warning', high: 'danger' };
        return colors[priority] || 'secondary';
    },

    getPriorityText(priority) {
        const texts = { low: 'Düşük', medium: 'Orta', high: 'Yüksek' };
        return texts[priority] || 'Belirsiz';
    },

    toggleTodo(todoId) {
        const todo = this.todos.find(t => t.id === todoId);
        if (todo) {
            todo.completed = !todo.completed;
            this.saveTodos();
            this.renderTodoList();
        }
    },

    deleteTodo(todoId) {
        if (confirm('Bu yapılacak öğesini silmek istediğinizden emin misiniz?')) {
            this.todos = this.todos.filter(t => t.id !== todoId);
            this.saveTodos();
            this.renderCalendar();
            this.renderTodoList();
        }
    },

    saveTodos() {
        return FileSystemManager.saveCalendarData(this.todos);
    },

    loadTodos() {
        FileSystemManager.loadCalendarData().then(data => {
            if (data && Array.isArray(data)) {
                this.todos = data;
            }
        });
    },

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};

/* ===== REHBER YÖNETİMİ ===== */
const ContactManager = {
    contacts: [],

    init() {
        this.loadContacts();
        this.renderContactList();
        this.setupEventListeners();
    },

    setupEventListeners() {
        document.getElementById('btnAddContact')?.addEventListener('click', () => this.showAddContactModal());
    },

    showAddContactModal() {
        const modal = `
            <div class="modal fade" id="addContactModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Yeni Kişi Ekle</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="row">
                                <div class="col-md-6">
                                    <div class="mb-3">
                                        <label class="form-label">Ad</label>
                                        <input type="text" class="form-control" id="contactFirstName">
                                    </div>
                                </div>
                                <div class="col-md-6">
                                    <div class="mb-3">
                                        <label class="form-label">Soyad</label>
                                        <input type="text" class="form-control" id="contactLastName">
                                    </div>
                                </div>
                            </div>
                            <div class="mb-3">
                                <label class="form-label">Telefon</label>
                                <input type="tel" class="form-control" id="contactPhone">
                            </div>
                            <div class="mb-3">
                                <label class="form-label">E-posta</label>
                                <input type="email" class="form-control" id="contactEmail">
                            </div>
                            <div class="mb-3">
                                <label class="form-label">Departman</label>
                                <input type="text" class="form-control" id="contactDepartment">
                            </div>
                            <div class="mb-3">
                                <label class="form-label">Pozisyon</label>
                                <input type="text" class="form-control" id="contactPosition">
                            </div>
                            <div class="mb-3">
                                <label class="form-label">Notlar</label>
                                <textarea class="form-control" id="contactNotes" rows="3"></textarea>
                            </div>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">İptal</button>
                            <button type="button" class="btn btn-primary" onclick="ContactManager.addContact()">Kaydet</button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        if (!document.getElementById('addContactModal')) {
            document.body.insertAdjacentHTML('beforeend', modal);
        }

        const contactModal = new bootstrap.Modal(document.getElementById('addContactModal'));
        
        // Formu temizle
        ['contactFirstName', 'contactLastName', 'contactPhone', 'contactEmail', 'contactDepartment', 'contactPosition', 'contactNotes']
            .forEach(id => { document.getElementById(id).value = ''; });
            
        contactModal.show();
    },

    addContact() {
        const firstName = document.getElementById('contactFirstName').value.trim();
        const lastName = document.getElementById('contactLastName').value.trim();
        const phone = document.getElementById('contactPhone').value.trim();
        const email = document.getElementById('contactEmail').value.trim();
        const department = document.getElementById('contactDepartment').value.trim();
        const position = document.getElementById('contactPosition').value.trim();
        const notes = document.getElementById('contactNotes').value.trim();

        if (!firstName || !lastName) {
            alert('Lütfen ad ve soyad girin!');
            return;
        }

        const contact = {
            id: Date.now().toString(),
            firstName,
            lastName,
            phone,
            email,
            department,
            position,
            notes,
            createdAt: new Date().toISOString(),
            createdBy: window.state?.currentUser?.username || 'Sistem'
        };

        this.contacts.push(contact);
        this.saveContacts();
        this.renderContactList();

        const modal = bootstrap.Modal.getInstance(document.getElementById('addContactModal'));
        modal.hide();

        alert('Kişi başarıyla eklendi!');
    },

    renderContactList() {
        const tbody = document.getElementById('contactList');
        if (!tbody) return;

        tbody.innerHTML = '';

        if (this.contacts.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center py-4 text-muted">Henüz kişi bulunmuyor</td></tr>';
            return;
        }

        this.contacts.forEach(contact => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>
                    <strong>${this.escapeHtml(contact.firstName)} ${this.escapeHtml(contact.lastName)}</strong>
                </td>
                <td>${this.escapeHtml(contact.phone)}</td>
                <td>${this.escapeHtml(contact.email)}</td>
                <td>${this.escapeHtml(contact.department)}</td>
                <td>${this.escapeHtml(contact.position)}</td>
                <td class="text-end">
                    <button class="btn btn-sm btn-outline-warning me-1" onclick="ContactManager.editContact('${contact.id}')">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="ContactManager.deleteContact('${contact.id}')">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    },

    editContact(contactId) {
        const contact = this.contacts.find(c => c.id === contactId);
        if (!contact) return;

        // Modal'ı göster ve değerleri doldur
        if (!document.getElementById('addContactModal')) {
            this.showAddContactModal();
        }

        document.getElementById('contactFirstName').value = contact.firstName;
        document.getElementById('contactLastName').value = contact.lastName;
        document.getElementById('contactPhone').value = contact.phone;
        document.getElementById('contactEmail').value = contact.email;
        document.getElementById('contactDepartment').value = contact.department;
        document.getElementById('contactPosition').value = contact.position;
        document.getElementById('contactNotes').value = contact.notes;

        const modal = new bootstrap.Modal(document.getElementById('addContactModal'));
        const saveBtn = document.getElementById('addContactModal').querySelector('.btn-primary');
        saveBtn.textContent = 'Güncelle';
        saveBtn.onclick = () => this.updateContact(contactId);

        modal.show();
    },

    updateContact(contactId) {
        const contactIndex = this.contacts.findIndex(c => c.id === contactId);
        if (contactIndex === -1) return;

        const updatedContact = {
            ...this.contacts[contactIndex],
            firstName: document.getElementById('contactFirstName').value.trim(),
            lastName: document.getElementById('contactLastName').value.trim(),
            phone: document.getElementById('contactPhone').value.trim(),
            email: document.getElementById('contactEmail').value.trim(),
            department: document.getElementById('contactDepartment').value.trim(),
            position: document.getElementById('contactPosition').value.trim(),
            notes: document.getElementById('contactNotes').value.trim(),
            updatedAt: new Date().toISOString()
        };

        this.contacts[contactIndex] = updatedContact;
        this.saveContacts();
        this.renderContactList();

        const modal = bootstrap.Modal.getInstance(document.getElementById('addContactModal'));
        modal.hide();

        alert('Kişi başarıyla güncellendi!');
    },

    deleteContact(contactId) {
        if (confirm('Bu kişiyi silmek istediğinizden emin misiniz?')) {
            this.contacts = this.contacts.filter(c => c.id !== contactId);
            this.saveContacts();
            this.renderContactList();
            alert('Kişi silindi!');
        }
    },

    saveContacts() {
        return FileSystemManager.saveContactsData(this.contacts);
    },

    loadContacts() {
        FileSystemManager.loadContactsData().then(data => {
            if (data && Array.isArray(data)) {
                this.contacts = data;
            }
        });
    },

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};

/* ===== UYGULAMA BAŞLATMA ===== */
document.addEventListener('DOMContentLoaded', function() {
    setTimeout(() => {
        I18N.init();
        
        // Önce otomatik veri yükleme
        DataImportExport.autoLoadDataOnStartup().then(success => {
            if (success) {
                console.log('Otomatik veri yükleme tamamlandı');
                // UI'ı güncelle
                if (window.loadDefinitionsToUI) window.loadDefinitionsToUI();
                if (window.renderProjectsTable) window.renderProjectsTable();
                if (ContactManager.renderContactList) ContactManager.renderContactList();
                if (RiskManagement.renderRisksTable) RiskManagement.renderRisksTable();
                if (CalendarManager.renderTodoList) CalendarManager.renderTodoList();
                if (CalendarManager.renderCalendar) CalendarManager.renderCalendar();
            }
        });

        FileSystemManager.loadSystemDefinitions().then(success => {
            if (success) {
                console.log('Sistem tanımlamaları yüklendi');
            }
        });

        // Ayarları Veri Deposu'ndan yükle
        FileSystemManager.loadSettingsFromDataFolder().then(success => {
            if (success) {
                console.log('Ayarlar Veri Deposu\'ndan yüklendi');
            }
        });
        
        RiskManagement.init();
        BackupManager.init();
        CalendarManager.init();
        ContactManager.init();
        
        syncThemeAndLanguageToggles();
        
    }, 1000);
});

/* ===== YARDIMCI FONKSİYONLAR ===== */
function syncThemeAndLanguageToggles() {
    const themeToggle = document.getElementById('themeToggle');
    const themeSelect = document.getElementById('themeSelect');
    
    if (themeToggle && themeSelect) {
        themeToggle.checked = themeSelect.value === 'dark';
        themeToggle.addEventListener('change', function() {
            themeSelect.value = this.checked ? 'dark' : 'light';
            if (window.state) {
                window.state.settings.theme = themeSelect.value;
                if (window.saveSettings) window.saveSettings();
                if (window.applySettings) window.applySettings();
            }
        });
    }
    
    const languageToggle = document.getElementById('languageToggle');
    if (languageToggle && window.state) {
        languageToggle.checked = window.state.settings.language === 'en';
    }
}

/* ===== GLOBAL FONKSİYONLAR ===== */
function createNewRisk() {
    const description = prompt('Risk açıklaması:');
    if (!description) return;
    
    let projectId = '';
    if (window.state && window.state.projects && window.state.projects.length > 0) {
        projectId = prompt('Proje ID (boş bırakırsanız genel risk olarak kaydedilir):');
    }
    
    const probability = parseInt(prompt('Olasılık (1-5):'));
    if (!probability || probability < 1 || probability > 5) {
        alert('Olasılık 1-5 arasında olmalıdır!');
        return;
    }
    
    const impact = parseInt(prompt('Etki (1-5):'));
    if (!impact || impact < 1 || impact > 5) {
        alert('Etki 1-5 arasında olmalıdır!');
        return;
    }
    
    RiskManagement.addRisk({
        description,
        projectId,
        probability,
        impact
    });
}

function createNewBackup() {
    const name = prompt('Backup adı (opsiyonel):');
    BackupManager.createBackup(name);
}

function exportToPDF() {
    alert('📄 PDF export özelliği yakında eklenecek');
}

function exportToExcel() {
    alert('📊 Excel export özelliği yakında eklenecek');
}

function exportRiskReport() {
    alert('📈 Risk raporu export özelliği yakında eklenecek');
}

function setupAutoBackup() {
    const enable = confirm('Otomatik backup özelliğini açmak istiyor musunuz?\n\nSistem her 24 saatte bir otomatik backup alacaktır.');
    if (enable) {
        localStorage.setItem('autoBackup', 'true');
        BackupManager.setupAutoBackup();
        alert('✅ Otomatik backup açıldı!');
    } else {
        localStorage.setItem('autoBackup', 'false');
        alert('✅ Otomatik backup kapatıldı!');
    }
}

// YENİ: Tüm verileri dışa aktar
function exportAllData() {
    DataImportExport.exportAllData();
}

// YENİ: Tüm verileri içe aktar
function importAllData() {
    DataImportExport.importAllData();
}

// YENİ: Mevcut verileri kontrol et
function checkExistingData() {
    DataImportExport.checkExistingData().then(result => {
        if (result && result.exists) {
            alert(`📊 Mevcut Veri Durumu:\n\n• ${result.counts.currencies} para birimi\n• ${result.counts.projects} proje\n• ${result.counts.contacts} kişi\n• ${result.counts.users} kullanıcı\n\nSon Güncelleme: ${new Date(result.metadata.exportedAt).toLocaleString('tr-TR')}`);
        } else {
            alert('❌ Kayıtlı veri bulunamadı.\n\nLütfen önce verilerinizi dışa aktarın.');
        }
    });
}

// CSS için stiller
const riskStyles = `
.risk-low { background-color: #d4edda; color: #155724; }
.risk-medium { background-color: #fff3cd; color: #856404; }
.risk-high { background-color: #f8d7da; color: #721c24; }
.risk-cell:hover { transform: scale(1.1); z-index: 1; }
.search-highlight { background-color: yellow; color: black; padding: 2px; border-radius: 2px; }

/* Takvim stilleri */
.calendar-container { display: grid; grid-template-columns: 1fr 300px; gap: 20px; }
.calendar-grid { display: flex; flex-direction: column; gap: 2px; }
.calendar-row { display: grid; grid-template-columns: 60px repeat(7, 1fr); gap: 2px; }
.calendar-cell { padding: 8px; border: 1px solid var(--border-color); border-radius: 4px; }
.week-header, .day-header { background: var(--primary-color); color: white; font-weight: bold; text-align: center; }
.week-number { background: var(--accent-color); color: white; font-weight: bold; text-align: center; }
.day-cell { min-height: 80px; background: var(--bg-card); cursor: pointer; }
.day-cell:hover { background: var(--primary-color); color: white; }
.day-number { font-weight: bold; margin-bottom: 4px; }
.day-todos { display: flex; flex-direction: column; gap: 2px; }
.calendar-todo { font-size: 0.7rem; padding: 2px 4px; border-radius: 2px; color: white; }
.calendar-todo.low { background: var(--success-color); }
.calendar-todo.medium { background: var(--warning-color); }
.calendar-todo.high { background: var(--danger-color); }
.has-todos { border: 2px solid var(--primary-color); }

/* Todo stilleri */
.todo-item { transition: all 0.3s ease; }
.todo-item:hover { transform: translateY(-2px); box-shadow: 0 4px 8px rgba(0,0,0,0.1); }
.border-low { border-left: 4px solid var(--success-color); }
.border-medium { border-left: 4px solid var(--warning-color); }
.border-high { border-left: 4px solid var(--danger-color); }
`;

// CSS'i ekle
const styleSheet = document.createElement('style');
styleSheet.textContent = riskStyles;
document.head.appendChild(styleSheet);