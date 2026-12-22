package com.tabtallystudio.quotes;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.media.ExifInterface;
import android.net.Uri;
import android.provider.MediaStore;
import android.util.Base64;

import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;

@CapacitorPlugin(
    name = "NativeFileShare",
    permissions = {
        @Permission(
            alias = "camera",
            strings = { Manifest.permission.CAMERA }
        )
    }
)
public class NativeFileSharePlugin extends Plugin {

    private File pendingPhotoFile = null;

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
    public void capturePhoto(PluginCall call) {
        if (getPermissionState("camera") != PermissionState.GRANTED) {
            requestPermissionForAlias("camera", call, "cameraPermissionCallback");
            return;
        }
        launchCamera(call);
    }

    @PermissionCallback
    private void cameraPermissionCallback(PluginCall call) {
        if (getPermissionState("camera") == PermissionState.GRANTED) {
            launchCamera(call);
        } else {
            call.reject("Camera permission is required to take job-site photos.");
        }
    }

    private void launchCamera(PluginCall call) {
        try {
            File photoFile = File.createTempFile("tabtally_cam_", ".jpg", getContext().getCacheDir());
            pendingPhotoFile = photoFile;

            String authority = getContext().getPackageName() + ".fileprovider";
            Uri photoUri = FileProvider.getUriForFile(getContext(), authority, photoFile);

            Intent cameraIntent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            cameraIntent.putExtra(MediaStore.EXTRA_OUTPUT, photoUri);
            cameraIntent.setClipData(android.content.ClipData.newRawUri("photo", photoUri));
            cameraIntent.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);

            startActivityForResult(call, cameraIntent, "cameraResultCallback");
        } catch (Exception e) {
            call.reject("Could not open camera: " + e.getMessage(), e);
        }
    }

    @ActivityCallback
    private void cameraResultCallback(PluginCall call, ActivityResult result) {
        if (call == null) return;

        File photoFile = pendingPhotoFile;
        pendingPhotoFile = null;

        if (result.getResultCode() != Activity.RESULT_OK) {
            if (photoFile != null && photoFile.exists()) {
                //noinspection ResultOfMethodCallIgnored
                photoFile.delete();
            }
            JSObject cancelled = new JSObject();
            cancelled.put("cancelled", true);
            call.resolve(cancelled);
            return;
        }

        if (photoFile == null || !photoFile.exists() || photoFile.length() == 0) {
            call.reject("Camera did not save a photo.");
            return;
        }

        try {
            int maxDimension = call.getInt("maxDimension", 900);

            // Step 1: Read original bounds without loading full 12MP bitmap into memory
            BitmapFactory.Options bounds = new BitmapFactory.Options();
            bounds.inJustDecodeBounds = true;
            BitmapFactory.decodeFile(photoFile.getAbsolutePath(), bounds);

            int sampleSize = 1;
            int largestOrig = Math.max(bounds.outWidth, bounds.outHeight);
            while (largestOrig / (sampleSize * 2) >= maxDimension) {
                sampleSize *= 2;
            }

            BitmapFactory.Options decodeOpts = new BitmapFactory.Options();
            decodeOpts.inSampleSize = sampleSize;
            Bitmap bitmap = BitmapFactory.decodeFile(photoFile.getAbsolutePath(), decodeOpts);
            if (bitmap == null) {
                call.reject("Failed to decode captured photo.");
                return;
            }

            // Step 2: Apply EXIF rotation so portrait phone photos appear upright
            int rotationDegrees = 0;
            try {
                ExifInterface exif = new ExifInterface(photoFile.getAbsolutePath());
                int orientation = exif.getAttributeInt(
                    ExifInterface.TAG_ORIENTATION,
                    ExifInterface.ORIENTATION_NORMAL
                );
                if (orientation == ExifInterface.ORIENTATION_ROTATE_90) rotationDegrees = 90;
                else if (orientation == ExifInterface.ORIENTATION_ROTATE_180) rotationDegrees = 180;
                else if (orientation == ExifInterface.ORIENTATION_ROTATE_270) rotationDegrees = 270;
            } catch (IOException ignored) {
                // Use 0 degrees if EXIF unavailable
            }

            if (rotationDegrees != 0) {
                Matrix matrix = new Matrix();
                matrix.postRotate(rotationDegrees);
                Bitmap rotated = Bitmap.createBitmap(
                    bitmap, 0, 0, bitmap.getWidth(), bitmap.getHeight(), matrix, true
                );
                if (rotated != bitmap) {
                    bitmap.recycle();
                    bitmap = rotated;
                }
            }

            // Step 3: Scale smoothly down to maxDimension
            int w = bitmap.getWidth();
            int h = bitmap.getHeight();
            int largest = Math.max(w, h);
            if (largest > maxDimension) {
                float scale = (float) maxDimension / (float) largest;
                int targetW = Math.max(1, Math.round(w * scale));
                int targetH = Math.max(1, Math.round(h * scale));
                Bitmap scaled = Bitmap.createScaledBitmap(bitmap, targetW, targetH, true);
                if (scaled != bitmap) {
                    bitmap.recycle();
                    bitmap = scaled;
                }
            }

            int finalW = bitmap.getWidth();
            int finalH = bitmap.getHeight();

            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            bitmap.compress(Bitmap.CompressFormat.JPEG, 78, baos);
            bitmap.recycle();

            byte[] jpegBytes = baos.toByteArray();
            String base64 = "data:image/jpeg;base64," + Base64.encodeToString(jpegBytes, Base64.NO_WRAP);
            int sizeKb = Math.max(1, Math.round(jpegBytes.length / 1024f));

            JSObject ret = new JSObject();
            ret.put("cancelled", false);
            ret.put("base64", base64);
            ret.put("width", finalW);
            ret.put("height", finalH);
            ret.put("sizeKb", sizeKb);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Could not process captured photo: " + e.getMessage(), e);
        } finally {
            if (photoFile.exists()) {
                //noinspection ResultOfMethodCallIgnored
                photoFile.delete();
            }
        }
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

    @PluginMethod
    public void shareText(PluginCall call) {
        String text = call.getString("text", "");
        String title = call.getString("title", "Share via…");

        if (text == null || text.trim().isEmpty()) {
            call.reject("Missing text to share.");
            return;
        }

        try {
            Intent sendIntent = new Intent(Intent.ACTION_SEND);
            sendIntent.setType("text/plain");
            sendIntent.putExtra(Intent.EXTRA_SUBJECT, title);
            sendIntent.putExtra(Intent.EXTRA_TEXT, text);

            Intent chooser = Intent.createChooser(sendIntent, title);
            chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(chooser);
            call.resolve();
        } catch (Exception e) {
            call.reject("Failed to share text: " + e.getMessage(), e);
        }
    }
}
