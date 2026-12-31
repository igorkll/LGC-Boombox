const { app, BrowserWindow, ipcMain, session } = require('electron');
const { exec, spawn, execSync } = require('child_process');
const net = require('net');
const path = require('path');
const mm = require('music-metadata');
const os = require('os');
const fs = require('fs');

const A2DP_EXE = path.join(__dirname, '../../A2DPSink/A2DPSink.exe');
const AUDIO_CAPTURE_EXE = path.join(__dirname, '../../AudioCapture/AudioCapture.exe');
const BT_SWITCH_EXE = path.join(__dirname, '../../BtSwitch/BtSwitch.exe');
const PSEXEC64 = 'PsExec64.exe';

let quitting = false;
let audioCaptureChild = null;

function handleShutdown(webContents) {
    return new Promise(resolve => {
        ipcMain.once('on-shutdown-done', () => resolve());
        webContents.send('on-shutdown');
    });
}

app.whenReady().then(() => {
    const win = new BrowserWindow({
        show: false,
        backgroundColor: '#000000',
        fullscreen: true,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false,
            webviewTag: true,
            devTools: process.defaultApp
        }
    });

    win.setMenu(null);

    win.once('ready-to-show', () => {
        win.webContents.setZoomFactor(1);
        win.show();
    });

    app.on('before-quit', async (event) => {
        event.preventDefault();
        quitting = true;

        // Аккуратно гасим AudioCapture (он не detached)
        if (audioCaptureChild) {
            audioCaptureChild.kill();
            audioCaptureChild = null;
        }

        await handleShutdown(win.webContents);
        app.exit(0);
    });

    win.on('close', async (e) => {
        e.preventDefault();
        app.quit();
    });

    win.loadFile('main.html');

    if (process.defaultApp) {
        win.webContents.openDevTools();
    }

    // ------------------------- permission
    session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
        callback(true);
    });

    // ------------------------- AudioCapture

    // На старте убиваем «осиротевший» AudioCapture от прошлого запуска/краша.
    // Он detached:false, но если Electron был убит через Task Manager,
    // дочерний процесс на Windows всё равно может остаться. Страховка:
    try {
        execSync('taskkill /IM AudioCapture.exe /F', { stdio: 'ignore' });
    } catch (_) { /* не запущен — ок */ }

    // AudioCapture — привязан к pipe, живёт только пока жив Electron
    function startAudioCapture() {
        if (quitting) return;

        audioCaptureChild = spawn(AUDIO_CAPTURE_EXE, [], {
            detached: false,        // умрёт вместе с Electron (в идеале)
            stdio: 'ignore',        // не буферизовать вывод в память
            windowsHide: true,      // не мелькать консолью в kiosk
        });

        audioCaptureChild.on('exit', (code, signal) => {
            console.log(`AudioCapture exited: code=${code}, signal=${signal}`);
            audioCaptureChild = null;

            if (!quitting) {
                // Перезапуск через 2 секунды, чтобы не молотить в цикле
                setTimeout(startAudioCapture, 2000);
            }
        });

        audioCaptureChild.on('error', (err) => {
            console.error('AudioCapture spawn error:', err.message);
        });
    }

    // ------------------------- Pipe

    const server = net.createServer((client) => {
        client.on('data', (data) => {
            const messages = data.toString().split('\n').filter(Boolean);
            messages.forEach(msg => {
                try {
                    const obj = JSON.parse(msg);
                    win.webContents.send('waves', obj);
                } catch (err) {
                    // игнорируем неполные/битые чанки
                }
            });
        });
    });

    server.listen('\\\\.\\pipe\\LGCBoombox_AudioCapture', () => {
        console.log('pipe created: LGCBoombox_AudioCapture');
        startAudioCapture();   // запускаем ТОЛЬКО когда pipe готов
    });

    // -------------------------- a2dp sink
    
    const a2dpChild = spawn(PSEXEC64, [
        '-s',
        '-i',
        '-d',
        '-accepteula',
        A2DP_EXE
    ], {
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
    });

    a2dpChild.unref();

    a2dpChild.on('error', (err) => {
        console.error('PsExec spawn error:', err.message);
    });

    a2dpChild.on('exit', (code, signal) => {
        if (code !== 0) {
            console.error(`PsExec exited: code=${code}, signal=${signal}`);
        }
    });
});

ipcMain.on('quit-app', () => {
    app.quit();
});

ipcMain.handle('get-track-cover', async (event, filePath) => {
    try {
        const metadata = await mm.parseFile(filePath, { native: true });
        const picture = metadata.common.picture?.[0];
        if (!picture) return null;

        fs.mkdir(path.join(os.tmpdir(), 'LGCBoombox'), { recursive: true }, () => {});

        const ext = picture.format.split('/')[1];
        const tempFilePath = path.join(os.tmpdir(), 'LGCBoombox', `track_cover_${Date.now()}.${ext}`);
        fs.writeFileSync(tempFilePath, picture.data);
        return tempFilePath;
    } catch (err) {
        console.error('Error reading metadata:', err.message);
        return null;
    }
});

ipcMain.handle('bt-switch', async (event, newstate) => {
    const btChild = spawn(PSEXEC64, [
        '-s',
        '-i',
        '-d',
        '-accepteula',
        BT_SWITCH_EXE,
        '--enable', newstate ? 'true' : 'false'
    ], {
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
    });

    btChild.unref();

    btChild.on('error', (err) => {
        console.error('PsExec spawn error:', err.message);
    });

    btChild.on('exit', (code, signal) => {
        if (code !== 0) {
            console.error(`PsExec exited: code=${code}, signal=${signal}`);
        }
    });
});
