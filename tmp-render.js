const sharp = require('sharp');
const fs = require('fs');
(async () => {
  for (const [name, file] of [['otp', 'public/avatars/otp-verify.svg'], ['pay', 'public/avatars/pay-verify.svg']]) {
    const svg = fs.readFileSync(file);
    // 16px is how the app usually draws it; 64px shows the shape.
    await sharp(svg, { density: 600 }).resize(16, 16).png().toFile(`tmp-${name}-16.png`);
    await sharp(svg, { density: 600 }).resize(64, 64).png().toFile(`tmp-${name}-64.png`);
  }
  console.log('rendered');
})().catch(e => { console.error(e.message); process.exit(1); });
