// © ASICBOT Private Limited Inc
// Main extension file for Vysor - AI coding assistant for hardware industry

import * as vscode from 'vscode';
import { ChatViewProvider } from './chatViewProvider';
import { Orchestrator } from './orchestrator';

export function activate(context: vscode.ExtensionContext) {
	console.log('Vysor extension is now active!');

	// Initialize orchestrator with configuration
	const orchestrator = new Orchestrator({
		plannerBaseUrl: 'http://127.0.0.1:8000',
		maxIterations: 10
	});

	// Create and register chat view provider
	const chatViewProvider = new ChatViewProvider(context.extensionUri, orchestrator);
	context.subscriptions.push(
		vscode.window.registerWebviewViewProvider(ChatViewProvider.viewType, chatViewProvider)
	);

	// Register commands
	const openChatCommand = vscode.commands.registerCommand('vysor.openChat', async () => {
		// Move sidebar to the right side if not already there
		await vscode.commands.executeCommand('workbench.action.moveSideBarRight');
		// Focus the Vysor view
		await vscode.commands.executeCommand('vysor.chatView.focus');
	});

	const stopGenerationCommand = vscode.commands.registerCommand('vysor.stopGeneration', () => {
		orchestrator.stopGeneration();
		vscode.window.showInformationMessage('Generation stopped');
	});

	context.subscriptions.push(openChatCommand, stopGenerationCommand);

	// Show welcome message
	vscode.window.showInformationMessage('Vysor AI Assistant is ready! Open the chat panel to get started.');
}

export function deactivate() {
	console.log('Vysor extension deactivated');
}
