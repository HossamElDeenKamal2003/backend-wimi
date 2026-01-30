try {
  // نحاول تشغيل السيرفر بنظام ESM (import/export)
  import('./server.js').catch(async (err) => {
    console.log('⚠️ Running in CommonJS fallback mode');
    const { spawn } = await import('child_process');
    spawn('node', ['server-common.js'], { stdio: 'inherit' });
  });
} catch (error) {
  console.log('⚠️ Running in CommonJS fallback mode');
  const { spawn } = require('child_process');
  spawn('node', ['server-common.js'], { stdio: 'inherit' });
}
