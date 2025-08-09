// © ASICBOT Private Limited Inc
// Context handler for Vysor - handles @ functionality for file and folder context

import * as vscode from 'vscode';
import * as fs from 'fs/promises';
import * as path from 'path';

export interface ContextItem {
    name: string;
    path: string;
    type: 'file' | 'directory';
    content?: string;
}

export class ContextHandler {
    private workspacePath: string;

    constructor() {
        const workspace = vscode.workspace.workspaceFolders?.[0];
        this.workspacePath = workspace?.uri.fsPath || '';
    }

    async getContextSuggestions(searchTerm: string = '', limit: number = 10): Promise<ContextItem[]> {
        if (!this.workspacePath) {
            return [];
        }

        try {
            const allItems = await this.getAllWorkspaceItems();
            const filtered = this.filterItems(allItems, searchTerm);
            return filtered.slice(0, limit);
        } catch (error) {
            console.error('Error getting context suggestions:', error);
            return [];
        }
    }

    async getFileContent(filePath: string): Promise<string> {
        try {
            const fullPath = path.join(this.workspacePath, filePath);
            const stats = await fs.stat(fullPath);
            
            if (stats.isDirectory()) {
                return await this.getDirectoryListing(fullPath);
            } else {
                const content = await fs.readFile(fullPath, 'utf8');
                return `File: ${filePath}\n\`\`\`\n${content}\n\`\`\``;
            }
        } catch (error) {
            return `Error reading ${filePath}: ${error}`;
        }
    }

    private async getAllWorkspaceItems(): Promise<ContextItem[]> {
        const items: ContextItem[] = [];
        await this.traverseDirectory('', items);
        return items;
    }

    private async traverseDirectory(relativePath: string, items: ContextItem[], depth: number = 0): Promise<void> {
        if (depth > 3) return; // Limit depth to prevent infinite recursion

        const fullPath = path.join(this.workspacePath, relativePath);
        
        try {
            const entries = await fs.readdir(fullPath, { withFileTypes: true });
            
            for (const entry of entries) {
                // Skip hidden files and common ignore patterns
                if (entry.name.startsWith('.') || 
                    entry.name === 'node_modules' ||
                    entry.name === '__pycache__' ||
                    entry.name.endsWith('.pyc')) {
                    continue;
                }

                const entryPath = relativePath ? path.join(relativePath, entry.name) : entry.name;
                
                if (entry.isDirectory()) {
                    items.push({
                        name: entry.name,
                        path: entryPath,
                        type: 'directory'
                    });
                    
                    // Recursively traverse subdirectories
                    await this.traverseDirectory(entryPath, items, depth + 1);
                } else {
                    items.push({
                        name: entry.name,
                        path: entryPath,
                        type: 'file'
                    });
                }
            }
        } catch (error) {
            console.error(`Error traversing directory ${fullPath}:`, error);
        }
    }

    private filterItems(items: ContextItem[], searchTerm: string): ContextItem[] {
        if (!searchTerm.trim()) {
            return items;
        }

        const searchLower = searchTerm.toLowerCase();
        
        return items.filter(item => 
            item.name.toLowerCase().includes(searchLower) ||
            item.path.toLowerCase().includes(searchLower)
        ).sort((a, b) => {
            // Prioritize exact matches at the beginning of the name
            const aStartsWithSearch = a.name.toLowerCase().startsWith(searchLower);
            const bStartsWithSearch = b.name.toLowerCase().startsWith(searchLower);
            
            if (aStartsWithSearch && !bStartsWithSearch) return -1;
            if (!aStartsWithSearch && bStartsWithSearch) return 1;
            
            // Then prioritize files over directories
            if (a.type === 'file' && b.type === 'directory') return -1;
            if (a.type === 'directory' && b.type === 'file') return 1;
            
            // Finally sort alphabetically
            return a.name.localeCompare(b.name);
        });
    }

    private async getDirectoryListing(dirPath: string): Promise<string> {
        try {
            const entries = await fs.readdir(dirPath, { withFileTypes: true });
            const listing = entries.map(entry => 
                `${entry.isDirectory() ? '📁' : '📄'} ${entry.name}`
            ).join('\n');
            
            const relativePath = path.relative(this.workspacePath, dirPath);
            return `Directory: ${relativePath || '.'}\n${listing}`;
        } catch (error) {
            return `Error listing directory: ${error}`;
        }
    }

    async processContextItems(contextPaths: string[]): Promise<string> {
        const contextContents: string[] = [];
        
        for (const contextPath of contextPaths) {
            const content = await this.getFileContent(contextPath);
            contextContents.push(content);
        }
        
        return contextContents.join('\n\n---\n\n');
    }
}
