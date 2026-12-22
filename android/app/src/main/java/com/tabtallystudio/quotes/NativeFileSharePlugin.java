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

    private Uri writeBase64ToCache(String filename, String base64Data) throws IOException {
        String safeName = new File(filename).getName();
        File outFile = new File(getContext().getCacheDir(), safeName);
        byte[] decoded = Base64.decode(base64Data, Base64.DEFAULT);
        try (FileOutputStream fos = new FileOutputStream(outFile)) {
            fos.write(decoded);
            fos.flush();
        }
        String authority = getContext().getPackageName() + ".fileprovider";
        return FileProvider.getUriForFile(getContext(), authority, outFile);
    }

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

        try {
            Uri contentUri = writeBase64ToCache(filename, base64Data);
            Intent shareIntent = new Intent(Intent.ACTION_SEND);
            shareIntent.setType(mimeType);
            shareIntent.putExtra(Intent.EXTRA_STREAM, contentUri);
            shareIntent.putExtra(Intent.EXTRA_SUBJECT, title);
            shareIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

            Intent chooser = Intent.createChooser(shareIntent, "Save or Share " + new File(filename).getName());
            chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(chooser);

            call.resolve();
        } catch (IllegalArgumentException | IOException e) {
            call.reject("Failed to save or share file: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void emailFile(PluginCall call) {
        String to = call.getString("to", "");
        String subject = call.getString("subject", "Document from TabTally");
        String body = call.getString("body", "");
        String filename = call.getString("filename");
        String base64Data = call.getString("base64Data");
        String mimeType = call.getString("mimeType", "application/pdf");

        try {
            Intent emailIntent = new Intent(Intent.ACTION_SEND);
            emailIntent.setType(mimeType);
            if (to != null && !to.trim().isEmpty()) {
                emailIntent.putExtra(Intent.EXTRA_EMAIL, new String[]{to.trim()});
            }
            emailIntent.putExtra(Intent.EXTRA_SUBJECT, subject);
            emailIntent.putExtra(Intent.EXTRA_TEXT, body);

            if (filename != null && !filename.isEmpty() && base64Data != null && !base64Data.isEmpty()) {
                Uri contentUri = writeBase64ToCache(filename, base64Data);
                emailIntent.putExtra(Intent.EXTRA_STREAM, contentUri);
                emailIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            }

            Intent chooser = Intent.createChooser(emailIntent, "Send Email With…");
            chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(chooser);

            call.resolve();
        } catch (IllegalArgumentException | IOException e) {
            call.reject("Failed to open email app: " + e.getMessage(), e);
        }
    }
}
