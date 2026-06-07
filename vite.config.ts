import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import electron from "vite-plugin-electron";
import fs from "fs";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  base: './',
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [
    react(),
    electron({
      entry: 'electron-main.cjs',
    }),
    {
      name: 'copy-cjs-files',
      apply: 'build',
      writeBundle() {
        // Copy .cjs files to dist-electron directory
        const cjsFiles = ['database.cjs', 'BackupManager.cjs', 'FactoryManager.cjs', 'SystemManager.cjs', 'LicenseManager.cjs'];
        const sourceDir = path.resolve(__dirname);
        const destDir = path.resolve(__dirname, 'dist-electron');
        
        // Ensure dist-electron directory exists
        if (!fs.existsSync(destDir)) {
          fs.mkdirSync(destDir, { recursive: true });
        }
        
        cjsFiles.forEach(file => {
          const srcPath = path.join(sourceDir, file);
          const destPath = path.join(destDir, file);
          
          if (fs.existsSync(srcPath)) {
            fs.copyFileSync(srcPath, destPath);
            console.log(`✓ Copied ${file} to dist-electron/`);
          }
        });
      }
    }
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime"],
  },
}));
