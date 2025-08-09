// © ASICBOT Private Limited Inc
// Context Popup Component - Displays file/folder suggestions

class ContextPopup {
    constructor(onItemSelect) {
        this.onItemSelect = onItemSelect;
        this.container = null;
        this.isVisible = false;
    }

    render() {
        this.container = document.getElementById('contextPopup');
        if (!this.container) return;

        this.container.innerHTML = `
            <div 
                class="context-popup" 
                role="listbox" 
                aria-label="Context suggestions"
                style="display: none;"
            ></div>
        `;
    }

    displaySuggestions(suggestions) {
        console.log('ContextPopup: Received suggestions:', suggestions);
        
        if (!this.container) {
            console.log('ContextPopup: No container found');
            return;
        }
        
        if (suggestions.length === 0) {
            console.log('ContextPopup: No suggestions, hiding popup');
            this.hide();
            return;
        }

        const popup = this.container.querySelector('.context-popup');
        if (!popup) {
            console.log('ContextPopup: No popup element found');
            return;
        }
        
        popup.innerHTML = '';

        // Group suggestions by category as shown in wireframes
        const categorized = this.categorizeItems(suggestions);

        // Render categories
        Object.entries(categorized).forEach(([category, items]) => {
            if (items.length === 0) return;

            // Category header
            const categoryHeader = document.createElement('div');
            categoryHeader.className = 'context-category-header';
            categoryHeader.innerHTML = `
                <div class="context-category-title">${category}</div>
            `;
            popup.appendChild(categoryHeader);

            // Category items
            items.forEach((item, index) => {
                const div = document.createElement('div');
                div.className = 'context-item';
                div.id = `context-item-${category}-${index}`;
                div.role = 'option';
                div.tabIndex = -1;
                div.setAttribute('aria-selected', 'false');
                div.setAttribute('data-category', category);

                const icon = this.getFileIcon(item.type, item.name);
                div.innerHTML = `
                    <span class="context-item-icon" aria-hidden="true">${icon}</span>
                    <div class="context-item-content">
                        <div class="context-item-name">${this.escapeHtml(item.name)}</div>
                        <div class="context-item-path">${this.escapeHtml(item.path)}</div>
                    </div>
                    <div class="context-item-meta">
                        <span class="context-item-type">${item.type}</span>
                    </div>
                `;

                // Add click handler
                div.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    this.selectItem(item, div);
                });

                // Add hover handler for accessibility
                div.addEventListener('mouseenter', () => {
                    this.highlightItem(div);
                });

                popup.appendChild(div);
            });
        });

        this.show();
    }

    categorizeItems(suggestions) {
        const categories = {
            'Files and Folders': [],
            'Terminal': [],
            'Other': []
        };

        suggestions.forEach(item => {
            // Categorize based on item properties
            if (item.category) {
                // If item already has a category
                categories[item.category] = categories[item.category] || [];
                categories[item.category].push(item);
            } else if (item.type === 'terminal' || item.name.includes('terminal') || item.path.includes('terminal')) {
                categories['Terminal'].push(item);
            } else if (item.type === 'directory' || item.type === 'file') {
                categories['Files and Folders'].push(item);
            } else {
                categories['Other'].push(item);
            }
        });

        // Remove empty categories
        Object.keys(categories).forEach(key => {
            if (categories[key].length === 0) {
                delete categories[key];
            }
        });

        return categories;
    }

    selectItem(item, element) {
        // Visual feedback
        element.classList.add('selected');
        setTimeout(() => {
            this.onItemSelect(item);
            this.hide();
        }, 100);
    }

    highlightItem(element) {
        // Remove previous highlighting
        const popup = this.container.querySelector('.context-popup');
        const highlighted = popup?.querySelector('.context-item.highlighted');
        if (highlighted) {
            highlighted.classList.remove('highlighted');
            highlighted.setAttribute('aria-selected', 'false');
        }

        // Add highlighting to new item
        element.classList.add('highlighted');
        element.setAttribute('aria-selected', 'true');

        // Update aria-activedescendant on the input
        const input = document.getElementById('queryInput');
        if (input) {
            input.setAttribute('aria-activedescendant', element.id);
        }
    }

    show() {
        const popup = this.container?.querySelector('.context-popup');
        if (!popup) return;

        // Position popup relative to input
        const input = document.getElementById('queryInput');
        if (input) {
            const inputRect = input.getBoundingClientRect();
            const containerRect = input.closest('.chat-container').getBoundingClientRect();
            
            popup.style.top = `${inputRect.bottom - containerRect.top + 4}px`;
            popup.style.left = `${inputRect.left - containerRect.left}px`;
            popup.style.width = `${Math.max(inputRect.width, 300)}px`;
        }

        popup.style.display = 'block';
        this.isVisible = true;

        // Announce to screen readers
        this.announceToScreenReader(`${popup.children.length} suggestions available`);
    }

    hide() {
        const popup = this.container?.querySelector('.context-popup');
        if (popup) {
            popup.style.display = 'none';
        }
        this.isVisible = false;

        // Clear aria-activedescendant
        const input = document.getElementById('queryInput');
        if (input) {
            input.removeAttribute('aria-activedescendant');
        }
    }

    getFileIcon(type, name) {
        if (type === 'directory') return '📁';
        
        // Get file extension
        const ext = name.split('.').pop()?.toLowerCase();
        
        const iconMap = {
            'js': '📄',
            'ts': '📘',
            'jsx': '⚛️',
            'tsx': '⚛️',
            'html': '🌐',
            'css': '🎨',
            'scss': '🎨',
            'json': '📋',
            'md': '📝',
            'txt': '📄',
            'py': '🐍',
            'java': '☕',
            'cpp': '⚙️',
            'c': '⚙️',
            'h': '📎',
            'v': '⚡', // Verilog
            'sv': '⚡', // SystemVerilog
            'vhd': '⚡', // VHDL
            'vhdl': '⚡'
        };

        return iconMap[ext] || '📄';
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    announceToScreenReader(message) {
        // Create or update live region for screen reader announcements
        let liveRegion = document.getElementById('sr-live-region');
        if (!liveRegion) {
            liveRegion = document.createElement('div');
            liveRegion.id = 'sr-live-region';
            liveRegion.setAttribute('aria-live', 'polite');
            liveRegion.setAttribute('aria-atomic', 'true');
            liveRegion.className = 'sr-only';
            document.body.appendChild(liveRegion);
        }
        
        liveRegion.textContent = message;
    }
}
