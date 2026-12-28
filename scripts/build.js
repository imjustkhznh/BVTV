'use strict';

const fs = require('fs');
const path = require('path');
const { generateAllAssets } = require('./generate-packshots');
const { generateMysqlSeedSql } = require('./generate-mysql-seed');

const ROOT = path.resolve(__dirname, '..');

function runBuild() {
  // 1. Ensure local Lucide vendor bundle exists
  const lucideSrc = path.join(ROOT, 'node_modules', 'lucide', 'dist', 'umd', 'lucide.min.js');
  const lucideDest = path.join(ROOT, 'public', 'vendor', 'lucide.min.js');
  if (fs.existsSync(lucideSrc)) {
    fs.mkdirSync(path.dirname(lucideDest), { recursive: true });
    fs.copyFileSync(lucideSrc, lucideDest);
    console.log('Vendored lucide.min.js -> public/vendor/lucide.min.js');
  }

  // 2. Generate studio product SVGs & article cover SVGs
  generateAllAssets();

  // 3. Generate standalone MySQL seed SQL file
  generateMysqlSeedSql();

  console.log('Build completed successfully.');
}

runBuild();
