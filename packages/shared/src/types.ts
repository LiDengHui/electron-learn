// Define types for our communication system
export interface IMessage {
  id: string;
  method: string;
  params?: any;
  timestamp: number;
}

export interface IResponse {
  id: string;
  result?: any;
  error?: any;
  timestamp: number;
}

export interface ICommunicationAPI {
  // Send a request to the other process and wait for response
  request: (method: string, params?: any) => Promise<any>;
  
  // Send an event to the other process (fire and forget)
  sendEvent: (method: string, params?: any) => void;
  
  // Listen for events from the other process
  onEvent: (channel: string, callback: (data: any) => void) => () => void;
  
  // Listen for responses from the other process
  onResponse: (callback: (response: IResponse) => void) => () => void;
}