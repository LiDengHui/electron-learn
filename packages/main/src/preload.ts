import { contextBridge, ipcRenderer } from 'electron';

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

// Define the API exposed to the renderer process
const electronAPI = {
  // Send a request to main process and wait for response
  request: (method: string, params?: any): Promise<any> => {
    const message: IMessage = {
      id: `renderer-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      method,
      params,
      timestamp: Date.now()
    };
    
    return ipcRenderer.invoke('request', message);
  },

  // Send an event to main process (fire and forget)
  sendEvent: (method: string, params?: any): void => {
    const message: IMessage = {
      id: `renderer-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      method,
      params,
      timestamp: Date.now()
    };
    
    ipcRenderer.send('event', message);
  },

  // Listen for events from main process
  onEvent: (channel: string, callback: (data: any) => void): (() => void) => {
    const listener = (_event: Electron.IpcRendererEvent, message: IMessage) => {
      if (message.method === channel) {
        callback(message.params);
      }
    };
    
    ipcRenderer.on('event', listener);
    
    // Return a function to remove the listener
    return () => {
      ipcRenderer.removeListener('event', listener);
    };
  },

  // Listen for responses from main process
  onResponse: (callback: (response: IResponse) => void): (() => void) => {
    const listener = (_event: Electron.IpcRendererEvent, response: IResponse) => {
      callback(response);
    };
    
    ipcRenderer.on('response', listener);
    
    // Return a function to remove the listener
    return () => {
      ipcRenderer.removeListener('response', listener);
    };
  },

  // Remove specific event listener
  removeEvent: (channel: string, listener: any): void => {
    ipcRenderer.removeListener('event', listener);
  }
};

// Expose the API to the renderer process
contextBridge.exposeInMainWorld('electronAPI', electronAPI);