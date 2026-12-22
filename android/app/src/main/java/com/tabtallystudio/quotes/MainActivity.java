package com.tabtallystudio.quotes;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(NativeFileSharePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
