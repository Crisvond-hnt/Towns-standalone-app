# Messaging App using Towns Protocol

A messaging application built with the Towns Protocol SDK. Connect your wallet and start secure, decentralized messaging with friends and communities.

![Towns Messaging App](https://img.shields.io/badge/Towns-Protocol-blue?style=for-the-badge)
![React](https://img.shields.io/badge/React-19.1.0-61dafb?style=for-the-badge&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6?style=for-the-badge&logo=typescript)
![Vite](https://img.shields.io/badge/Vite-7.0-646cff?style=for-the-badge&logo=vite)

## ✨ Features

- 🔐 **Wallet Integration** - Connect with MetaMask for secure authentication
- 💬 **Real-time Messaging** - Send and receive messages instantly
- 🏠 **Space Management** - Create and join messaging spaces
- 🔒 **Decentralized** - Built on Towns Protocol for true decentralization

## 🚀 Quick Start

### Prerequisites

- **Node.js 18+** 
- **Yarn** (recommended) or npm
- **MetaMask** browser extension
- **Base Sepolia testnet** configured in MetaMask

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/Crisvond-hnt/Towns-standalone-app.git
   cd Towns-standalone-app
   ```

2. **Install dependencies**
   ```bash
   yarn install
   # or
   npm install
   ```

   **⚠️ Important:** The installation will automatically run `fix-all-imports.cjs` to fix Towns SDK import issues. This is normal and required for the app to work properly.

3. **Start the development server**
   ```bash
   yarn dev
   # or
   npm run dev
   ```

4. **Open your browser**
   - Navigate to `http://localhost:5173`
   - Connect your MetaMask wallet
   - Start messaging!

### 🔧 Troubleshooting Installation

If you encounter import or module resolution errors after installation:

```bash
# Run the import fix script manually
node fix-all-imports.cjs

# Then restart the dev server
yarn dev
```

This script fixes ES module compatibility issues in the Towns Protocol SDK packages.

## 🌐 MetaMask Setup

### Add Base Sepolia Network

If you don't have Base Sepolia configured in MetaMask:

1. **Network Details:**
   - **Network Name:** Base Sepolia
   - **RPC URL:** `https://sepolia.base.org`
   - **Chain ID:** `84532` (or `0x14a34` in hex)
   - **Currency Symbol:** ETH
   - **Block Explorer:** `https://sepolia.basescan.org`

2. **Get Test ETH:**
   - Visit [Base Bridge](https://bridge.base.org/deposit)
   - Switch to "Base Sepolia" 
   - Use faucet or bridge from Ethereum Sepolia

## 🎮 How to Use

1. **Connect Wallet**: Click "Connect MetaMask" and approve the connection
2. **Create Space**: Use the left sidebar to create a new messaging space
3. **Join Space**: Enter a space ID to join an existing community  
4. **Start Chatting**: Select a space from the right sidebar and start messaging
5. **Share Spaces**: Copy space IDs to invite others to your communities

## 🏗️ Project Structure

```
src/
├── App.tsx          # Main application component
├── App.css          # Global styles  
├── main.tsx         # Application entry point
└── vite-env.d.ts    # Vite type definitions

Configuration:
├── vite.config.ts   # Vite configuration (includes node polyfills)
├── tsconfig.json    # TypeScript configuration
├── fix-all-imports.cjs  # SDK import fixer (auto-runs on install)
└── package.json     # Dependencies and scripts
```

## ⚙️ Important Configuration

The app includes essential configuration for Towns Protocol compatibility:

### Vite Configuration (`vite.config.ts`)
- **Node Polyfills**: Required for Web3 libraries
- **WASM Support**: For cryptographic operations  
- **CORS Headers**: Required for secure context
- **SDK Optimization**: Excludes problematic packages from bundling

### PostInstall Script
- Automatically fixes ES module imports in Towns SDK
- Resolves TypeScript/JavaScript compatibility issues
- Creates necessary symbolic links for generated packages

## 🛠️ Build for Production

```bash
yarn build
# or  
npm run build
```

The built files will be in the `dist/` directory, ready for deployment to any static hosting service.

## 🌐 Deploy

### Vercel (Recommended)
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/Crisvond-hnt/Towns-standalone-app)

### Netlify
[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/Crisvond-hnt/Towns-standalone-app)

### Manual Deployment
1. Build the project: `yarn build`
2. Upload the `dist/` folder to your hosting service
3. Configure your hosting to serve `index.html` for all routes (SPA routing)

## 🔧 Development

### Available Scripts

- `yarn dev` - Start development server
- `yarn build` - Build for production  
- `yarn preview` - Preview production build
- `yarn lint` - Run ESLint

### SDK Integration

This app uses the [@towns-protocol/sdk](https://www.npmjs.com/package/@towns-protocol/sdk) with:

- **SyncAgent**: Manages connection to Towns Protocol network
- **Space Management**: Create and join decentralized spaces  
- **Real-time Messaging**: Send and receive messages with encryption
- **Wallet Integration**: Secure authentication with Ethereum wallets



## ❓ Common Issues

### 1. "MetaMask not found"
**Solution:** Install MetaMask browser extension from [metamask.io](https://metamask.io)

### 2. "Wrong Network" or connection issues
**Solution:** Make sure you're connected to Base Sepolia testnet in MetaMask

### 3. Import/Module errors after installation
**Solution:** Run `node fix-all-imports.cjs` manually and restart dev server

### 4. "Insufficient funds" when creating spaces
**Solution:** Get Base Sepolia ETH from the [Base faucet](https://bridge.base.org/deposit)

### 5. Messages not loading
**Solution:** Wait for space initialization (can take 10-30 seconds for new spaces)

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the project
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)  
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Towns Protocol](https://towns.com) for the decentralized messaging infrastructure
- [React](https://reactjs.org/) for the UI framework
- [Vite](https://vitejs.dev/) for the build tool
- [Ethers.js](https://ethers.org/) for Ethereum wallet integration


---

**Made with ❤️ by [Crisvond](https://github.com/Crisvond-hnt)**

*Powered by Towns Protocol - The future of decentralized communication*