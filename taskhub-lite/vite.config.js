import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        // Initialize shared Firebase modules before the Firestore and RTDB chunks use them.
        strictExecutionOrder: true,
        codeSplitting: {
          groups: [
            {
              name: 'firestore',
              test: /node_modules[\\/](?:@firebase[\\/](?:firestore|webchannel-wrapper)|re2js)[\\/]/,
              includeDependenciesRecursively: false,
            },
            {
              name: 'realtime-database',
              test: /node_modules[\\/]@firebase[\\/]database[\\/]/,
              includeDependenciesRecursively: false,
            },
          ],
        },
      },
    },
  },
})
