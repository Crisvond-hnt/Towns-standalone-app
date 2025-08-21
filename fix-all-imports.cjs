const fs = require('fs')
const path = require('path')

function fixImportsInFile(filePath) {
    const content = fs.readFileSync(filePath, 'utf8')
    
    // Fix relative imports/exports missing .js extension
    let fixed = content
        .replace(/from '\.\/([^']+)'/g, (match, p1) => {
            if (p1.endsWith('.js')) return match
            return `from './${p1}.js'`
        })
        .replace(/export \* from '\.\/([^']+)'/g, (match, p1) => {
            if (p1.endsWith('.js')) return match
            return `export * from './${p1}.js'`
        })
        .replace(/from '\.\.\/([^']+)'/g, (match, p1) => {
            if (p1.endsWith('.js')) return match
            return `from '../${p1}.js'`
        })
        .replace(/export \* from '\.\.\/([^']+)'/g, (match, p1) => {
            if (p1.endsWith('.js')) return match
            return `export * from '../${p1}.js'`
        })
        // Remove double .js.js extensions that might have been created
        .replace(/\.js\.js/g, '.js')
        // Fix incorrectly modified external imports (remove .js from package names)
        .replace(/from '(@[^/]+\/[^']+)\.js'/g, (match, p1) => {
            return `from '${p1}'`
        })
        .replace(/export \* from '(@[^/]+\/[^']+)\.js'/g, (match, p1) => {
            return `export * from '${p1}'`
        })

    // Special fixes for @towns-protocol/web3 package imports
    if (filePath.includes('@towns-protocol/web3/dist')) {
        // Fix missing @towns-protocol/ prefix in generated imports
        fixed = fixed
            .replace(/from ["']\.\.\/\.\.\/\.\.\/generated\//g, `from "@towns-protocol/generated/`)
            .replace(/from ["']\.\.\/\.\.\/generated\//g, `from "@towns-protocol/generated/`)
            .replace(/from ["']\.\.\/generated\//g, `from "@towns-protocol/generated/`)
            .replace(/from ["']generated\//g, `from "@towns-protocol/generated/`)
            // Fix .ts to .js for generated package imports (ES modules should reference .js even for .ts sources)
            .replace(/from ["'](@towns-protocol\/generated\/[^"']+)\.ts["']/g, (match, p1) => {
                return `from "${p1}.js"`
            })
            // Add .js extension to TypeScript factory imports from generated package
            .replace(/from ["'](@towns-protocol\/generated\/[^"']+)["']/g, (match, p1) => {
                if (p1.endsWith('.js') || p1.endsWith('.json')) return match
                return `from "${p1}.js"`
            })
            // Fix ethers imports to include .js extension
            .replace(/from ["'](ethers\/[^"']+)["']/g, (match, p1) => {
                if (p1.endsWith('.js') || p1.endsWith('.json')) return match
                return `from "${p1}.js"`
            })
    }

    // Fix TypeScript imports in generated package to use .js extensions for ES module compatibility
    if (filePath.includes('@towns-protocol/generated/')) {
        fixed = fixed
            .replace(/from ["']\.\/([^"']+)["']/g, (match, p1) => {
                if (p1.endsWith('.js') || p1.endsWith('.json')) return match
                return `from "./${p1}.js"`
            })
            .replace(/from ["']\.\.\/([^"']+)["']/g, (match, p1) => {
                if (p1.endsWith('.js') || p1.endsWith('.json')) return match
                return `from "../${p1}.js"`
            })
    }
    
    if (content !== fixed) {
        fs.writeFileSync(filePath, fixed)
        console.log(`Fixed: ${filePath}`)
        return true
    }
    return false
}

function createSymbolicLinks() {
    console.log('\n🔗 Creating symbolic links for TypeScript files in generated package...')
    
    try {
        const { execSync } = require('child_process')
        execSync('find node_modules/@towns-protocol/generated/dev -name "*.ts" -exec sh -c \'ln -sf "$(basename "$1")" "${1%.ts}.js"\' _ {} \\;', 
                { stdio: 'pipe' })
        console.log('✅ Symbolic links created successfully!')
    } catch (error) {
        console.log('⚠️ Symbolic links creation failed (might already exist):', error.message)
    }
}

function fixAllImports(dir) {
    let fixedCount = 0
    const files = fs.readdirSync(dir)
    for (const file of files) {
        const filePath = path.join(dir, file)
        const stat = fs.statSync(filePath)
        
        if (stat.isDirectory()) {
            fixedCount += fixAllImports(filePath)
        } else if (file.endsWith('.js') || file.endsWith('.ts')) {
            if (fixImportsInFile(filePath)) {
                fixedCount++
            }
        }
    }
    return fixedCount
}

// Apply fix to all Towns Protocol packages
const townsPackages = [
    'node_modules/@towns-protocol/sdk/dist',
    'node_modules/@towns-protocol/proto/dist',
    'node_modules/@towns-protocol/rpc-connector/dist',
    'node_modules/@towns-protocol/encryption/dist',
    'node_modules/@towns-protocol/web3/dist',
    'node_modules/@towns-protocol/generated/dev',
    'node_modules/@towns-protocol/sdk-crypto/dist',
    'node_modules/@towns-protocol/dlog/dist',
    'node_modules/@towns-protocol/react-sdk/dist'
]

let totalFixed = 0
for (const packagePath of townsPackages) {
    if (fs.existsSync(packagePath)) {
        console.log(`\nFixing package: ${packagePath}`)
        const fixed = fixAllImports(packagePath)
        totalFixed += fixed
        console.log(`Fixed ${fixed} files in ${packagePath}`)
    } else {
        console.log(`\nSkipping (not found): ${packagePath}`)
    }
}

// Create symbolic links for TypeScript files
createSymbolicLinks()

console.log(`\n✅ All Towns Protocol packages fixed! Total files: ${totalFixed}`)
console.log(`\n📝 Note: All imports use .js extensions for ES module compatibility, and symbolic links created for TypeScript files.`) 