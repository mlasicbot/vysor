// © ASICBOT Private Limited Inc
// Context Tags Component - Displays selected context items

class ContextTags {
    constructor(onRemove) {
        this.onRemove = onRemove;
        this.container = null;
    }

    render(contextPaths = []) {
        this.container = document.getElementById('contextTags');
        if (!this.container) return;

        if (contextPaths.length === 0) {
            this.container.innerHTML = '';
            this.container.style.display = 'none';
            return;
        }

        this.container.style.display = 'block';
        this.container.innerHTML = `
            <div class="context-tags-wrapper" role="group" aria-label="Selected context items">
                <div class="context-tags-header">
                    <span class="context-tags-label">Selected Context:</span>
                    <button type="button" class="clear-all-btn" aria-label="Clear all context">
                        Clear All
                    </button>
                </div>
                <div class="context-tags-list" id="contextTagsList"></div>
            </div>
        `;

        const tagsList = this.container.querySelector('#contextTagsList');
        
        contextPaths.forEach((path, index) => {
            const tag = this.createTag(path, index);
            tagsList.appendChild(tag);
        });

        // Bind clear all button
        const clearAllBtn = this.container.querySelector('.clear-all-btn');
        clearAllBtn?.addEventListener('click', () => {
            this.clearAll();
        });
    }

    createTag(path, index) {
        const tag = document.createElement('div');
        tag.className = 'context-tag';
        tag.setAttribute('data-path', path);
        
        const fileName = path.split('/').pop() || path;
        const isDirectory = !fileName.includes('.');
        const icon = isDirectory ? '📁' : this.getFileIcon(fileName);

        tag.innerHTML = `
            <span class="context-tag-icon" aria-hidden="true">${icon}</span>
            <span class="context-tag-text" title="${this.escapeHtml(path)}">
                ${this.escapeHtml(fileName)}
            </span>
            <button 
                type="button" 
                class="context-tag-remove" 
                aria-label="Remove ${this.escapeHtml(fileName)} from context"
                data-path="${this.escapeHtml(path)}"
            >
                <span aria-hidden="true">×</span>
            </button>
        `;

        // Add remove handler
        const removeBtn = tag.querySelector('.context-tag-remove');
        removeBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.removeTag(path, tag);
        });

        // Add keyboard support
        removeBtn.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                this.removeTag(path, tag);
            }
        });

        // Add hover effects for accessibility
        tag.addEventListener('mouseenter', () => {
            tag.classList.add('hovered');
        });

        tag.addEventListener('mouseleave', () => {
            tag.classList.remove('hovered');
        });

        return tag;
    }

    removeTag(path, tagElement) {
        // Add removal animation
        tagElement.classList.add('removing');
        
        // Announce to screen readers
        this.announceToScreenReader(`Removed ${path.split('/').pop()} from context`);
        
        setTimeout(() => {
            this.onRemove(path);
        }, 200);
    }

    clearAll() {
        const tags = this.container?.querySelectorAll('.context-tag');
        if (!tags || tags.length === 0) return;

        // Animate all tags out
        tags.forEach((tag, index) => {
            setTimeout(() => {
                tag.classList.add('removing');
            }, index * 50);
        });

        // Announce to screen readers
        this.announceToScreenReader('All context items cleared');

        // Clear after animation
        setTimeout(() => {
            // Get all paths to remove
            const paths = Array.from(tags).map(tag => tag.getAttribute('data-path'));
            paths.forEach(path => this.onRemove(path));
        }, tags.length * 50 + 200);
    }

    getFileIcon(fileName) {
        const ext = fileName.split('.').pop()?.toLowerCase();
        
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
            'v': '⚡',
            'sv': '⚡',
            'vhd': '⚡',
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
