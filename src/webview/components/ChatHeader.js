// © ASICBOT Private Limited Inc
// Chat Header Component - Displays chat management and navigation

class ChatHeader {
    constructor(onNewChat, onShowHistory) {
        this.container = null;
        this.onNewChat = onNewChat;
        this.onShowHistory = onShowHistory;
        this.currentChatTitle = '';
        this.isHistoryOpen = false;
    }

    render() {
        this.container = document.getElementById('chatHeader');
        if (!this.container) return;

        this.container.innerHTML = `
            <div class="chat-header-wrapper">
                <div class="chat-navigation">
                    <button 
                        type="button" 
                        id="newChatBtn" 
                        class="nav-btn new-chat-btn"
                        aria-label="Start new conversation"
                    >
                        New chat
                    </button>
                    
                    <div class="chat-title-section">
                        <div id="currentChatTitle" class="current-chat-title">
                            <span class="chat-title-text">New Conversation</span>
                        </div>
                    </div>
                    
                    <div class="header-actions">
                        <button 
                            type="button" 
                            id="historyBtn" 
                            class="nav-btn history-btn"
                            aria-label="Show conversation history"
                            aria-expanded="false"
                        >
                            History
                        </button>
                        
                        <button 
                            type="button" 
                            id="menuBtn" 
                            class="nav-btn menu-btn"
                            aria-label="More options"
                        >
                            ...
                        </button>
                    </div>
                </div>
                
                <!-- History Panel (initially hidden) -->
                <div id="historyPanel" class="history-panel" style="display: none;">
                    <div class="history-header">
                        <h3>Conversation History</h3>
                        <button 
                            type="button" 
                            id="closeHistoryBtn" 
                            class="close-history-btn"
                            aria-label="Close history"
                        >
                            ×
                        </button>
                    </div>
                    <div class="history-list" id="historyList">
                        <div class="history-empty">
                            <div class="empty-icon">💬</div>
                            <div class="empty-message">No conversations yet</div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        this.bindEvents();
    }

    bindEvents() {
        const newChatBtn = this.container?.querySelector('#newChatBtn');
        const historyBtn = this.container?.querySelector('#historyBtn');
        const menuBtn = this.container?.querySelector('#menuBtn');
        const closeHistoryBtn = this.container?.querySelector('#closeHistoryBtn');

        newChatBtn?.addEventListener('click', () => {
            this.onNewChat?.();
            this.updateChatTitle('New Conversation');
        });

        historyBtn?.addEventListener('click', () => {
            this.toggleHistory();
        });

        closeHistoryBtn?.addEventListener('click', () => {
            this.hideHistory();
        });

        menuBtn?.addEventListener('click', () => {
            this.showContextMenu();
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey || e.metaKey) {
                switch(e.key) {
                    case 'n':
                        e.preventDefault();
                        newChatBtn?.click();
                        break;
                    case 'h':
                        e.preventDefault();
                        historyBtn?.click();
                        break;
                }
            }
        });
    }

    updateChatTitle(title) {
        this.currentChatTitle = title;
        const titleElement = this.container?.querySelector('.chat-title-text');
        if (titleElement) {
            titleElement.textContent = title;
        }
    }

    generateChatTitle(query) {
        // Extract first 3 words from query as per wireframe
        const words = query.trim().split(/\s+/).slice(0, 3);
        const title = words.join(' ');
        this.updateChatTitle(title || 'New Conversation');
        return title;
    }

    toggleHistory() {
        this.isHistoryOpen = !this.isHistoryOpen;
        const panel = this.container?.querySelector('#historyPanel');
        const btn = this.container?.querySelector('#historyBtn');
        
        if (panel && btn) {
            if (this.isHistoryOpen) {
                panel.style.display = 'block';
                btn.setAttribute('aria-expanded', 'true');
                btn.classList.add('active');
                this.loadConversationHistory();
            } else {
                panel.style.display = 'none';
                btn.setAttribute('aria-expanded', 'false');
                btn.classList.remove('active');
            }
        }
    }

    hideHistory() {
        this.isHistoryOpen = false;
        const panel = this.container?.querySelector('#historyPanel');
        const btn = this.container?.querySelector('#historyBtn');
        
        if (panel && btn) {
            panel.style.display = 'none';
            btn.setAttribute('aria-expanded', 'false');
            btn.classList.remove('active');
        }
    }

    loadConversationHistory() {
        // This would typically load from storage/backend
        const historyList = this.container?.querySelector('#historyList');
        if (!historyList) return;

        // Mock data for now - replace with actual history loading
        const conversations = this.getStoredConversations();
        
        if (conversations.length === 0) {
            historyList.innerHTML = `
                <div class="history-empty">
                    <div class="empty-icon">💬</div>
                    <div class="empty-message">No conversations yet</div>
                </div>
            `;
            return;
        }

        historyList.innerHTML = conversations.map(conv => `
            <div class="history-item" data-conversation-id="${conv.id}">
                <div class="history-item-title">${this.escapeHtml(conv.title)}</div>
                <div class="history-item-meta">
                    <span class="history-date">${this.formatDate(conv.date)}</span>
                    <span class="history-messages">${conv.messageCount} messages</span>
                </div>
            </div>
        `).join('');

        // Bind history item events
        this.bindHistoryEvents();
    }

    bindHistoryEvents() {
        const historyItems = this.container?.querySelectorAll('.history-item');
        historyItems?.forEach(item => {
            item.addEventListener('click', (e) => {
                this.loadConversation(item.dataset.conversationId);
            });
        });
    }

    showContextMenu() {
        // Show menu with options like settings, help, etc.
        const menu = document.createElement('div');
        menu.className = 'context-menu';
        menu.innerHTML = `
            <div class="context-menu-item" data-action="settings">
                <span>⚙️</span> Settings
            </div>
            <div class="context-menu-item" data-action="help">
                <span>❓</span> Help
            </div>
            <div class="context-menu-item" data-action="about">
                <span>ℹ️</span> About
            </div>
        `;

        // Position and show menu
        const menuBtn = this.container?.querySelector('#menuBtn');
        if (menuBtn) {
            const rect = menuBtn.getBoundingClientRect();
            menu.style.position = 'absolute';
            menu.style.top = `${rect.bottom + 4}px`;
            menu.style.right = '12px';
            menu.style.zIndex = '1000';
            
            document.body.appendChild(menu);

            // Close menu on click outside
            const closeMenu = (e) => {
                if (!menu.contains(e.target)) {
                    menu.remove();
                    document.removeEventListener('click', closeMenu);
                }
            };
            setTimeout(() => document.addEventListener('click', closeMenu), 0);

            // Handle menu actions
            menu.addEventListener('click', (e) => {
                const action = e.target.closest('.context-menu-item')?.dataset.action;
                if (action) {
                    this.handleMenuAction(action);
                    menu.remove();
                }
            });
        }
    }

    handleMenuAction(action) {
        switch(action) {
            case 'settings':
                this.showSettings();
                break;
            case 'help':
                this.showHelp();
                break;
            case 'about':
                this.showAbout();
                break;
        }
    }

    getStoredConversations() {
        // Mock data - replace with actual storage implementation
        try {
            return JSON.parse(localStorage.getItem('vysor-conversations') || '[]');
        } catch {
            return [];
        }
    }

    saveConversation(conversation) {
        const conversations = this.getStoredConversations();
        conversations.unshift(conversation);
        localStorage.setItem('vysor-conversations', JSON.stringify(conversations.slice(0, 50))); // Keep last 50
    }

    // deleteConversation method removed as delete functionality is no longer needed

    loadConversation(id) {
        // Implementation for loading a specific conversation
        this.onShowHistory?.(id);
        this.hideHistory();
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diffTime = Math.abs(now - date);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays === 1) return 'Today';
        if (diffDays === 2) return 'Yesterday';
        if (diffDays <= 7) return `${diffDays} days ago`;
        
        return date.toLocaleDateString();
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    showSettings() {
        // Implementation for settings modal
        console.log('Settings clicked');
    }

    showHelp() {
        // Implementation for help modal
        console.log('Help clicked');
    }

    showAbout() {
        // Implementation for about modal
        console.log('About clicked');
    }
}
