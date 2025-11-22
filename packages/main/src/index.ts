import { app, BrowserWindow, ipcMain, IpcMainInvokeEvent } from 'electron';
import * as path from 'path';

// Define types for our communication system
interface IMessage {
  id: string;
  method: string;
  params?: any;
  timestamp: number;
}

interface IResponse {
  id: string;
  result?: any;
  error?: any;
  timestamp: number;
}

// Communication system class similar to VSCode's
class ElectronCommunicationSystem {
  private messageQueue: Map<string, { resolve: (value: any) => void; reject: (reason: any) => void; timeout: NodeJS.Timeout }> = new Map();
  private listeners: Map<string, ((data: any) => void)[]> = new Map();
  private nextId = 1;

  constructor() {
    this.setupIpcHandlers();
  }

  private setupIpcHandlers() {
    // Handle requests from renderer
    ipcMain.handle('request', async (event: IpcMainInvokeEvent, message: IMessage) => {
      try {
        // Process the request based on method
        const result = await this.handleRequest(message, event);
        return {
          id: message.id,
          result,
          timestamp: Date.now()
        };
      } catch (error) {
        return {
          id: message.id,
          error: error instanceof Error ? error.message : String(error),
          timestamp: Date.now()
        };
      }
    });

    // Handle events from renderer
    ipcMain.on('event', (event, message: IMessage) => {
      this.handleEvent(message, event);
    });

    // Handle responses from renderer
    ipcMain.on('response', (event, response: IResponse) => {
      this.handleResponse(response);
    });
  }

  private async handleRequest(message: IMessage, event: IpcMainInvokeEvent): Promise<any> {
    console.log(`[Main] Handling request: ${message.method}`, message.params);
    
    switch (message.method) {
      case 'ping':
        return 'pong';
      case 'getSystemInfo':
        return {
          platform: process.platform,
          arch: process.arch,
          version: process.version,
          electronVersion: process.versions.electron
        };
      case 'showMessageBox':
        const { dialog } = require('electron');
        return await dialog.showMessageBox(BrowserWindow.getFocusedWindow()!, message.params.options);
      default:
        throw new Error(`Unknown method: ${message.method}`);
    }
  }

  private handleEvent(message: IMessage, event: Electron.IpcMainEvent) {
    console.log(`[Main] Handling event: ${message.method}`, message.params);
    
    const listeners = this.listeners.get(message.method) || [];
    listeners.forEach(listener => {
      try {
        listener(message.params);
      } catch (error) {
        console.error(`Error in event listener for ${message.method}:`, error);
      }
    });
  }

  private handleResponse(response: IResponse) {
    const pending = this.messageQueue.get(response.id);
    if (pending) {
      clearTimeout(pending.timeout);
      this.messageQueue.delete(response.id);
      
      if (response.error) {
        pending.reject(response.error);
      } else {
        pending.resolve(response.result);
      }
    }
  }

  // Method to send messages to renderer
  public sendToRenderer(window: BrowserWindow, method: string, params?: any): void {
    const message: IMessage = {
      id: `main-${this.nextId++}`,
      method,
      params,
      timestamp: Date.now()
    };
    
    window.webContents.send('event', message);
  }

  // Method to send requests to renderer and wait for response
  public async requestToRenderer(window: BrowserWindow, method: string, params?: any): Promise<any> {
    return new Promise((resolve, reject) => {
      const id = `main-${this.nextId++}`;
      const message: IMessage = {
        id,
        method,
        params,
        timestamp: Date.now()
      };

      // Set up timeout
      const timeout = setTimeout(() => {
        this.messageQueue.delete(id);
        reject(new Error(`Request timeout for method: ${method}`));
      }, 10000); // 10 second timeout

      // Store the promise handlers
      this.messageQueue.set(id, { resolve, reject, timeout });

      // Send the request
      window.webContents.send('request', message);
    });
  }

  // Method to register event listeners
  public on(method: string, callback: (data: any) => void): void {
    if (!this.listeners.has(method)) {
      this.listeners.set(method, []);
    }
    this.listeners.get(method)!.push(callback);
  }

  // Method to remove event listeners
  public off(method: string, callback: (data: any) => void): void {
    const listeners = this.listeners.get(method);
    if (listeners) {
      const index = listeners.indexOf(callback);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }
}

const communicationSystem = new ElectronCommunicationSystem();

let mainWindow: BrowserWindow | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
    resizable: true,
    icon: path.join(__dirname, '../../assets/icon.png'), // You can add an icon later
    width: 1200,
  });

  // Load the renderer
  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:3000');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  // Open dev tools in development
  if (process.env.NODE_ENV === 'development') {
    mainWindow.webContents.openDevTools();
  }

  // Handle window close
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Send a welcome message to the renderer
  communicationSystem.sendToRenderer(mainWindow, 'appReady', { 
    message: 'Application is ready!', 
    timestamp: Date.now() 
  });
}

// Handle app ready
app.whenReady().then(() => {
  createWindow();

  // Register some event listeners
  communicationSystem.on('rendererReady', (data) => {
    console.log('Renderer is ready:', data);
    communicationSystem.sendToRenderer(mainWindow!, 'greeting', { 
      message: 'Hello from main process!' 
    });
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// Handle app quit
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});