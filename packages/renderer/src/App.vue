<template>
  <div id="app">
    <h1>Electron + Vue + Vite + TS Communication System</h1>
    
    <div class="communication-panel">
      <h2>Communication System</h2>
      
      <div class="panel-section">
        <h3>Send Request to Main Process</h3>
        <div class="button-group">
          <button @click="sendPing">Ping Main Process</button>
          <button @click="getSystemInfo">Get System Info</button>
          <button @click="showMessageBox">Show Message Box</button>
        </div>
        <div v-if="requestResult" class="result">
          <h4>Response:</h4>
          <pre>{{ JSON.stringify(requestResult, null, 2) }}</pre>
        </div>
      </div>
      
      <div class="panel-section">
        <h3>Send Event to Main Process</h3>
        <div class="button-group">
          <button @click="sendEvent">Send Event to Main</button>
        </div>
      </div>
      
      <div class="panel-section">
        <h3>Listen for Events from Main</h3>
        <div v-if="eventsReceived.length > 0">
          <h4>Received Events:</h4>
          <div 
            v-for="(event, index) in eventsReceived" 
            :key="index" 
            class="event-item"
          >
            <strong>{{ event.method }}:</strong> {{ JSON.stringify(event.params) }}
          </div>
        </div>
        <div v-else>
          <p>No events received yet. Wait for messages from main process...</p>
        </div>
      </div>
    </div>
    
    <div class="status-panel">
      <h2>Status</h2>
      <p>Electron API available: {{ electronApiAvailable ? 'Yes' : 'No' }}</p>
      <p>Connection status: {{ connectionStatus }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';

// State
const requestResult = ref<any>(null);
const eventsReceived = ref<{ method: string; params: any; timestamp: number }[]>([]);
const electronApiAvailable = ref(false);
const connectionStatus = ref('disconnected');

// Check if Electron API is available
onMounted(() => {
  electronApiAvailable.value = !!(window as any).electronAPI;
  
  if (electronApiAvailable.value) {
    connectionStatus.value = 'connected';
    
    // Send a ready event to main process
    (window as any).electronAPI.sendEvent('rendererReady', { 
      message: 'Renderer is ready!', 
      timestamp: Date.now() 
    });
    
    // Listen for events from main process
    const eventUnsubscribe = (window as any).electronAPI.onEvent('*', (data: any) => {
      eventsReceived.value.push({
        method: data.method || 'unknown',
        params: data.params || data,
        timestamp: Date.now()
      });
      
      // Keep only the last 10 events
      if (eventsReceived.value.length > 10) {
        eventsReceived.value.shift();
      }
    });
    
    // Listen for specific events
    const greetingUnsubscribe = (window as any).electronAPI.onEvent('greeting', (data: any) => {
      console.log('Received greeting:', data);
      eventsReceived.value.push({
        method: 'greeting',
        params: data,
        timestamp: Date.now()
      });
    });
    
    // Listen for appReady event
    const appReadyUnsubscribe = (window as any).electronAPI.onEvent('appReady', (data: any) => {
      console.log('App is ready:', data);
      eventsReceived.value.push({
        method: 'appReady',
        params: data,
        timestamp: Date.now()
      });
    });
    
    // Store unsubscribe functions to clean up later
    onUnmounted(() => {
      eventUnsubscribe();
      greetingUnsubscribe();
      appReadyUnsubscribe();
    });
  }
});

// Methods to interact with main process
const sendPing = async () => {
  if (electronApiAvailable.value) {
    try {
      const result = await (window as any).electronAPI.request('ping');
      requestResult.value = result;
    } catch (error) {
      requestResult.value = { error: (error as Error).message };
    }
  }
};

const getSystemInfo = async () => {
  if (electronApiAvailable.value) {
    try {
      const result = await (window as any).electronAPI.request('getSystemInfo');
      requestResult.value = result;
    } catch (error) {
      requestResult.value = { error: (error as Error).message };
    }
  }
};

const showMessageBox = async () => {
  if (electronApiAvailable.value) {
    try {
      const result = await (window as any).electronAPI.request('showMessageBox', {
        options: {
          type: 'info',
          title: 'Test Message',
          message: 'Hello from renderer!',
          buttons: ['OK', 'Cancel']
        }
      });
      requestResult.value = result;
    } catch (error) {
      requestResult.value = { error: (error as Error).message };
    }
  }
};

const sendEvent = () => {
  if (electronApiAvailable.value) {
    (window as any).electronAPI.sendEvent('userAction', {
      action: 'buttonClicked',
      timestamp: Date.now(),
      component: 'App.vue'
    });
  }
};
</script>

<style>
#app {
  font-family: Avenir, Helvetica, Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  color: #2c3e50;
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

h1 {
  text-align: center;
  color: #42b983;
}

.communication-panel {
  margin-bottom: 30px;
}

.panel-section {
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: 15px;
  margin-bottom: 20px;
  background-color: #f9f9f9;
}

.button-group {
  margin: 15px 0;
}

button {
  background-color: #42b983;
  color: white;
  border: none;
  padding: 10px 15px;
  margin: 5px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
}

button:hover {
  background-color: #359c6d;
}

.result {
  margin-top: 15px;
  padding: 10px;
  background-color: #eef7f3;
  border-radius: 4px;
  border-left: 4px solid #42b983;
}

.event-item {
  padding: 8px;
  margin: 5px 0;
  background-color: #f0f8ff;
  border-radius: 4px;
  border-left: 3px solid #2196f3;
}

pre {
  background-color: #f5f5f5;
  padding: 10px;
  border-radius: 4px;
  overflow-x: auto;
  font-size: 12px;
}
</style>