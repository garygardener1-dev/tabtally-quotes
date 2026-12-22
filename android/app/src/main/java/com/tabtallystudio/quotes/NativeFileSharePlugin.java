package com.tabtallystudio.quotes;

import android.content.Intent;
import android.net.Uri;
import android.util.Base64;

import androidx.core.content.FileProvider;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;

@CapacitorPlugin(name = "NativeFileShare")
public class NativeFileSharePlugin extends Plugin {

    @PluginMethod
    public void shareFile(PluginCall call) {
        String filename = call.getString("filename");
        String base64Data = call.getString("base64Data");
        String mimeType = call.getString("mimeType", "application/pdf");
        String title = call.getString("title", filename != null ? filename : "TabTally Document");

        if (filename == null || filename.isEmpty() || base64Data == null || base64Data.isEmpty()) {
            call.reject("Missing filename or file data.");
            return;
        }

        // Sanitize filename to prevent path traversal
        String safeName = new File(filename).getName();
        File outFile = new File(getContext().getCacheDir(), safeName);

        try {
            byte[] decoded = Base64.decode(base64Data, Base64.DEFAULT);
            try (FileOutputStream fos = new FileOutputStream(outFile)) {
                fos.write(decoded);
                fos.flush();
            }

            String authority = getContext().getPackageName() + ".fileprovider";
            Uri contentUri = FileProvider.getUriForFile(getContext(), authority, outFile);

            Intent shareIntent = new Intent(Intent.ACTION_SEND);
            shareIntent.setType(mimeType);
            shareIntent.putExtra(Intent.EXTRA_STREAM, contentUri);
            shareIntent.putExtra(Intent.EXTRA_SUBJECT, title);
            shareIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

            Intent chooser = Intent.createChooser(shareIntent, "Save or Share " + safeName);
            chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(chooser);

            call.resolve();
        } catch (IllegalArgumentException | IOException e) {
            call.reject("Failed to save or share file: " + e.getMessage(), e);
        }
    }
}
