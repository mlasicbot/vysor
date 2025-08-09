// © ASICBOT Private Limited Inc
// Orchestrator service for Vysor - handles communication between UI and planner

import axios from 'axios';
import * as vscode from 'vscode';
import * as fs from 'fs/promises';
import * as path from 'path';

export interface OrchestratorConfig {
    plannerBaseUrl: string;
    maxIterations: number;
}

export interface QueryRequest {
    query: string;
    context?: string;
    maxIterations?: number;
}

export interface PlannerResponse {
    output: string;
}

export interface FileOperation {
    type: 'create' | 'read' | 'write' | 'delete' | 'rename' | 'list';
    path: string;
    content?: string;
    newPath?: string;
}

export class Orchestrator {
    private config: OrchestratorConfig;
    private isGenerating: boolean = false;
    private abortController: AbortController | null = null;

    constructor(config: OrchestratorConfig) {
        this.config = config;
    }

    async processQuery(
        request: QueryRequest, 
        onProgress?: (response: string, isComplete: boolean) => void
    ): Promise<string> {
        this.isGenerating = true;
        this.abortController = new AbortController();
        
        try {
            let currentQuery = request.context ? `${request.context}\n\n${request.query}` : request.query;
            const maxIterations = request.maxIterations || this.config.maxIterations;
            let finalResponse = '';

            for (let iteration = 0; iteration < maxIterations; iteration++) {
                if (this.abortController.signal.aborted) {
                    break;
                }

                // Step 1: Think endpoint
                const thinkResponse = await this.callPlannerEndpoint('/think', {
                    trajectory: currentQuery
                });

                if (this.abortController.signal.aborted) {
                    break;
                }

                // Update query with think response
                currentQuery = `${currentQuery}\n\nThought: ${thinkResponse.output}`;
                
                // Step 2: Tool selection endpoint
                const toolSelectionResponse = await this.callPlannerEndpoint('/toolselection', {
                    trajectory: currentQuery
                });

                if (this.abortController.signal.aborted) {
                    break;
                }

                const selectedTool = toolSelectionResponse.output;
                currentQuery = `${currentQuery}\n\nSelected Tool: ${selectedTool}`;

                // Step 3: Tool formatting endpoint
                const toolFormattingResponse = await this.callPlannerEndpoint('/toolformatter', {
                    tool_name: selectedTool,
                    trajectory: currentQuery
                });

                if (this.abortController.signal.aborted) {
                    break;
                }

                const toolOutput = toolFormattingResponse.output;
                
                // Execute file operation if it's a supported tool
                const executionResult = await this.executeFileOperation(selectedTool, toolOutput);
                
                currentQuery = `${currentQuery}\n\nTool Output: ${JSON.stringify(toolOutput)}\n\nExecution Result: ${executionResult}`;
                
                // Check if this is the final response
                if (this.isFinalResponse(selectedTool, toolOutput)) {
                    finalResponse = executionResult;
                    if (onProgress) {
                        onProgress(finalResponse, true);
                    }
                    break;
                }

                // For intermediate steps, send a more user-friendly progress update
                if (onProgress) {
                    const progressMessage = this.formatProgressMessage(selectedTool, executionResult, iteration + 1);
                    onProgress(progressMessage, false);
                }
            }

            return finalResponse || 'Maximum iterations reached without final response.';
        } catch (error) {
            const errorMessage = `Error in orchestrator: ${error}`;
            if (onProgress) {
                onProgress(errorMessage, true);
            }
            throw new Error(errorMessage);
        } finally {
            this.isGenerating = false;
            this.abortController = null;
        }
    }

    private async callPlannerEndpoint(endpoint: string, data: any): Promise<PlannerResponse> {
        try {
            const response = await axios.post(`${this.config.plannerBaseUrl}${endpoint}`, data, {
                signal: this.abortController?.signal,
                timeout: 30000
            });
            return response.data;
        } catch (error) {
            if (axios.isCancel(error)) {
                throw new Error('Request cancelled');
            }
            throw new Error(`Failed to call ${endpoint}: ${error}`);
        }
    }

    private async executeFileOperation(toolName: string, toolOutput: any): Promise<string> {
        try {
            const workspace = vscode.workspace.workspaceFolders?.[0];
            if (!workspace) {
                return 'No workspace folder found';
            }

            const workspacePath = workspace.uri.fsPath;

            switch (toolName.toLowerCase()) {
                case 'simple_query':
                    // For simple queries, return the answer directly
                    return toolOutput.answer || JSON.stringify(toolOutput);
                case 'create_file':
                    return await this.createFile(workspacePath, toolOutput);
                case 'read_file':
                    return await this.readFile(workspacePath, toolOutput);
                case 'write_file':
                    return await this.writeFile(workspacePath, toolOutput);
                case 'open_file':
                    return await this.readFile(workspacePath, toolOutput); // Same as read for now
                case 'append_file':
                    return await this.appendFile(workspacePath, toolOutput);
                case 'check_file_exists':
                    return await this.checkFileExists(workspacePath, toolOutput);
                case 'delete_file':
                    return await this.deleteFile(workspacePath, toolOutput);
                case 'rename_file':
                    return await this.renameFile(workspacePath, toolOutput);
                case 'list_files':
                    return await this.listFiles(workspacePath, toolOutput);
                case 'rename_directory':
                    return await this.renameDirectory(workspacePath, toolOutput);
                case 'delete_directory':
                    return await this.deleteDirectory(workspacePath, toolOutput);
                default:
                    // For unknown tools, try to extract meaningful content
                    if (typeof toolOutput === 'object' && toolOutput.answer) {
                        return toolOutput.answer;
                    }
                    return `Operation completed: ${JSON.stringify(toolOutput)}`;
            }
        } catch (error) {
            return `Error executing ${toolName}: ${error}`;
        }
    }

    private async createFile(workspacePath: string, toolOutput: any): Promise<string> {
        const filePath = path.join(workspacePath, toolOutput.path);
        const content = toolOutput.content || '';
        
        await fs.mkdir(path.dirname(filePath), { recursive: true });
        await fs.writeFile(filePath, content, 'utf8');
        
        return `✅ File created successfully: ${toolOutput.path}`;
    }

    private async readFile(workspacePath: string, toolOutput: any): Promise<string> {
        const filePath = path.join(workspacePath, toolOutput.path);
        const content = await fs.readFile(filePath, 'utf8');
        return `📄 **File: ${toolOutput.path}**\n\n\`\`\`\n${content}\n\`\`\``;
    }

    private async writeFile(workspacePath: string, toolOutput: any): Promise<string> {
        const filePath = path.join(workspacePath, toolOutput.path);
        const content = toolOutput.content || '';
        
        await fs.writeFile(filePath, content, 'utf8');
        return `✅ File updated successfully: ${toolOutput.path}`;
    }

    private async deleteFile(workspacePath: string, toolOutput: any): Promise<string> {
        const filePath = path.join(workspacePath, toolOutput.path);
        await fs.unlink(filePath);
        return `🗑️ File deleted successfully: ${toolOutput.path}`;
    }

    private async renameFile(workspacePath: string, toolOutput: any): Promise<string> {
        const oldPath = path.join(workspacePath, toolOutput.old_path);
        const newPath = path.join(workspacePath, toolOutput.new_path);
        
        await fs.rename(oldPath, newPath);
        return `📝 File renamed successfully: ${toolOutput.old_path} → ${toolOutput.new_path}`;
    }

    private async listFiles(workspacePath: string, toolOutput: any): Promise<string> {
        const dirPath = path.join(workspacePath, toolOutput.path || '.');
        const files = await fs.readdir(dirPath, { withFileTypes: true });
        
        if (files.length === 0) {
            return `📂 Directory is empty: ${toolOutput.path || '.'}`;
        }
        
        const fileList = files
            .sort((a, b) => {
                // Directories first, then files
                if (a.isDirectory() && !b.isDirectory()) return -1;
                if (!a.isDirectory() && b.isDirectory()) return 1;
                return a.name.localeCompare(b.name);
            })
            .map(file => 
                `${file.isDirectory() ? '📁' : '📄'} ${file.name}`
            ).join('\n');
        
        return `📂 **Files in ${toolOutput.path || '.'}:**\n\n${fileList}`;
    }

    private async renameDirectory(workspacePath: string, toolOutput: any): Promise<string> {
        const oldPath = path.join(workspacePath, toolOutput.old_path);
        const newPath = path.join(workspacePath, toolOutput.new_path);
        
        await fs.rename(oldPath, newPath);
        return `📁 Directory renamed successfully: ${toolOutput.old_path} → ${toolOutput.new_path}`;
    }

    private async deleteDirectory(workspacePath: string, toolOutput: any): Promise<string> {
        const dirPath = path.join(workspacePath, toolOutput.path);
        await fs.rm(dirPath, { recursive: true, force: true });
        return `🗑️ Directory deleted successfully: ${toolOutput.path}`;
    }

    private async appendFile(workspacePath: string, toolOutput: any): Promise<string> {
        const filePath = path.join(workspacePath, toolOutput.path);
        const content = toolOutput.content || '';
        
        await fs.appendFile(filePath, content, 'utf8');
        return `📝 Content appended to file: ${toolOutput.path}`;
    }

    private async checkFileExists(workspacePath: string, toolOutput: any): Promise<string> {
        const filePath = path.join(workspacePath, toolOutput.path);
        try {
            await fs.access(filePath);
            return `✅ File exists: ${toolOutput.path}`;
        } catch {
            return `❌ File does not exist: ${toolOutput.path}`;
        }
    }

    private isFinalResponse(toolName: string, toolOutput: any): boolean {
        // Check if this is a final response based on tool name or output content
        const finalTools = ['simple_query', 'respond', 'final_response', 'complete'];
        
        // simple_query is always a final response (direct answer to user)
        if (toolName.toLowerCase() === 'simple_query') {
            return true;
        }
        
        return finalTools.includes(toolName.toLowerCase()) || 
               (toolOutput.final === true) ||
               (typeof toolOutput === 'string' && toolOutput.includes('Final response:'));
    }

    private formatProgressMessage(toolName: string, result: string, step: number): string {
        const toolEmojis: { [key: string]: string } = {
            'create_file': '📝',
            'open_file': '📂',
            'read_file': '📖',
            'write_file': '✏️',
            'append_file': '📝',
            'delete_file': '🗑️',
            'rename_file': '🔄',
            'list_files': '📋',
            'check_file_exists': '🔍',
            'simple_query': '💭'
        };

        const emoji = toolEmojis[toolName.toLowerCase()] || '⚙️';
        const toolDisplayName = toolName.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
        
        return `${emoji} **Step ${step}: ${toolDisplayName}**\n\n${result}`;
    }

    stopGeneration(): void {
        if (this.isGenerating && this.abortController) {
            this.abortController.abort();
        }
    }

    isCurrentlyGenerating(): boolean {
        return this.isGenerating;
    }
}
