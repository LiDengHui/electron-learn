# VSCode IChannel Architecture Example

This Electron application demonstrates the VSCode IChannel communication pattern between the main and renderer processes.

## Architecture Overview

The IChannel pattern provides a structured way to communicate between processes in VSCode-style applications:

- **Client**: Runs in the renderer process and sends requests to the main process
- **Server**: Runs in the main process and handles requests from renderer processes
- **Channels**: Specific communication endpoints that handle different types of requests

## Key Components

- `src/channel/common.ts`: Defines the core IChannel interfaces
- `src/channel/server.ts`: Implements the server-side channel handling
- `src/channel/client.ts`: Implements the client-side channel proxy
- `src/main.ts`: Main process code with server initialization
- `src/preload.ts`: Preload script that exposes the API to the renderer
- `src/renderer.ts`: Renderer process code demonstrating channel usage

## Features

- Bidirectional communication between main and renderer processes
- Channel-based API organization
- Type-safe communication (via TypeScript)
- Context isolation via contextBridge

## Usage

1. Install dependencies: `npm install`
2. Compile TypeScript: `npm run compile`
3. Start the application: `npm start`

## How It Works

1. The main process creates a `Server` instance and registers channels
2. The renderer process accesses the API through the `electronAPI` object
3. Communication happens via IPC, but abstracted through the IChannel interface
4. Each channel handles specific commands, keeping the API organized

This architecture is similar to how VSCode handles communication between its main process and various extension host processes.