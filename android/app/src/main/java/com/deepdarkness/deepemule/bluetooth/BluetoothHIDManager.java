/**
 * Deep Emule 2026 - Gerenciador de Controles Bluetooth (HID)
 * @package com.deepdarkness.deepemule.bluetooth
 * @description Suporte a controles Bluetooth: PS4, PS5, Xbox, Switch Pro, 8BitDo
 * @version 3.0.0
 */

package com.deepdarkness.deepemule.bluetooth;

import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.Build;
import android.util.Log;
import android.view.KeyEvent;
import android.view.MotionEvent;

import com.deepdarkness.deepemule.controls.LibretroButton;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Gerenciador principal de controles Bluetooth
 */
public class BluetoothHIDManager {
    private static final String TAG = "BluetoothHIDManager";

    private static BluetoothHIDManager instance;
    private Context context;
    private InputCallback callback;
    private BluetoothAdapter bluetoothAdapter;
    private List<BluetoothDevice> connectedDevices = new ArrayList<>();
    private Map<String, Integer> devicePlayerMap = new HashMap<>();
    private boolean isScanning = false;
    private boolean isCaptureMode = false;

    // Perfis persistentes por endereço MAC
    private Map<String, String> deviceProfiles = new HashMap<>();

    // Mapeamento de controles conectados
    private Map<Integer, GameController> activeControllers = new HashMap<>();
    private int nextControllerId = 0;

    private BluetoothHIDManager(Context context) {
        this.context = context.getApplicationContext();
        this.bluetoothAdapter = BluetoothAdapter.getDefaultAdapter();
        registerReceivers();
    }

    public static synchronized BluetoothHIDManager getInstance(Context context) {
        if (instance == null) {
            instance = new BluetoothHIDManager(context);
        }
        return instance;
    }

    private void registerReceivers() {
        IntentFilter filter = new IntentFilter();
        filter.addAction(BluetoothDevice.ACTION_ACL_CONNECTED);
        filter.addAction(BluetoothDevice.ACTION_ACL_DISCONNECTED);
        filter.addAction(BluetoothAdapter.ACTION_STATE_CHANGED);

        context.registerReceiver(bluetoothReceiver, filter);
    }

    private final BroadcastReceiver bluetoothReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            String action = intent.getAction();
            BluetoothDevice device = intent.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE);

            if (device == null) return;

            switch (action) {
                case BluetoothDevice.ACTION_ACL_CONNECTED:
                    Log.i(TAG, "Controle conectado: " + device.getName());
                    onDeviceConnected(device);
                    break;

                case BluetoothDevice.ACTION_ACL_DISCONNECTED:
                    Log.i(TAG, "Controle desconectado: " + device.getName());
                    onDeviceDisconnected(device);
                    break;

                case BluetoothAdapter.ACTION_STATE_CHANGED:
                    int state = intent.getIntExtra(BluetoothAdapter.EXTRA_STATE, -1);
                    handleBluetoothStateChange(state);
                    break;
            }
        }
    };

    public void startScan() {
        if (bluetoothAdapter == null || !bluetoothAdapter.isEnabled() || isScanning) return;
        isScanning = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            bluetoothAdapter.startDiscovery();
        }
        Log.i(TAG, "Scan por controles iniciado");
    }

    public void stopScan() {
        if (bluetoothAdapter != null && isScanning) {
            bluetoothAdapter.cancelDiscovery();
            isScanning = false;
            Log.i(TAG, "Scan finalizado");
        }
    }

    private void onDeviceConnected(BluetoothDevice device) {
        connectedDevices.add(device);
        int playerId = nextControllerId++;
        devicePlayerMap.put(device.getAddress(), playerId);
        Log.i(TAG, String.format("Controle %s conectado como Player %d", device.getName(), playerId + 1));
    }

    private void onDeviceDisconnected(BluetoothDevice device) {
        connectedDevices.remove(device);
        Integer playerId = devicePlayerMap.remove(device.getAddress());
        if (playerId != null && activeControllers.containsKey(playerId)) {
            activeControllers.remove(playerId);
        }
        Log.i(TAG, "Controle desconectado: " + device.getName());
    }

    private void handleBluetoothStateChange(int state) {
        if (state == BluetoothAdapter.STATE_ON) {
            startScan();
        } else if (state == BluetoothAdapter.STATE_OFF) {
            connectedDevices.clear();
            devicePlayerMap.clear();
            activeControllers.clear();
        }
    }

    public void setCaptureMode(boolean enabled) {
        this.isCaptureMode = enabled;
    }

    public boolean processKeyEvent(KeyEvent event, int playerId) {
        if (callback == null) return false;
        int action = event.getAction();
        boolean pressed = (action == KeyEvent.ACTION_DOWN);

        if (isCaptureMode && pressed) {
            callback.onRawKeyEvent(event.getKeyCode(), event.getScanCode());
            return true;
        }

        com.deepdarkness.deepemule.bluetooth.ButtonResult result = BluetoothHIDMapper.mapKeyEvent(event);

        if (result != null) {
            callback.onButtonPress(result.getButton().getId(), pressed);
            return true;
        }
        return false;
    }

    public boolean processMotionEvent(MotionEvent event, int playerId) {
        if (callback == null) return false;
        List<com.deepdarkness.deepemule.bluetooth.AnalogResult> results = BluetoothHIDMapper.mapMotionEvent(event);
        for (com.deepdarkness.deepemule.bluetooth.AnalogResult result : results) {
            callback.onAnalogMove(result.getStick(), result.getAxis(), result.getValue());
        }
        return true;
    }

    public void setInputCallback(InputCallback callback) {
        this.callback = callback;
    }

    public void dispose() {
        stopScan();
        try {
            context.unregisterReceiver(bluetoothReceiver);
        } catch (Exception e) {}
        instance = null;
    }

    public static class GameController {
        public final int playerId;
        public final BluetoothDevice device;
        public GameController(int playerId, BluetoothDevice device) {
            this.playerId = playerId;
            this.device = device;
        }
    }
}
