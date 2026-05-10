package com.deepdarkness.deepemule.bluetooth;

public interface InputCallback {
    void onButtonPress(int buttonId, boolean pressed);
    void onAnalogMove(int stickId, int axis, float value);
    void onRawKeyEvent(int keyCode, int scanCode);
}
