package com.tabtallystudio.quotes;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryProductDetailsResult;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.Collections;
import java.util.List;

@CapacitorPlugin(name = "GooglePlayBilling")
public class GooglePlayBillingPlugin extends Plugin implements PurchasesUpdatedListener {

    private static final String DEFAULT_SUBSCRIPTION_ID = "tabtally_quotes_pro_monthly";

    private BillingClient billingClient;
    private PluginCall pendingPurchaseCall = null;
    private String pendingProductId = DEFAULT_SUBSCRIPTION_ID;

    @Override
    public void load() {
        super.load();
        initBillingClient();
    }

    @Override
    protected void handleOnDestroy() {
        if (billingClient != null) {
            try {
                billingClient.endConnection();
            } catch (Exception ignored) {
                // Ignore teardown errors
            }
            billingClient = null;
        }
        super.handleOnDestroy();
    }

    private synchronized void initBillingClient() {
        if (billingClient != null) return;
        Activity activity = getActivity();
        if (activity == null) return;

        PendingPurchasesParams pendingParams = PendingPurchasesParams.newBuilder()
            .enableOneTimeProducts()
            .build();

        billingClient = BillingClient.newBuilder(activity.getApplicationContext())
            .setListener(this)
            .enablePendingPurchases(pendingParams)
            .enableAutoServiceReconnection()
            .build();
    }

    private interface ReadyCallback {
        void onReady();
        void onFailed(String reason);
    }

    private void ensureConnected(ReadyCallback callback) {
        initBillingClient();
        if (billingClient == null) {
            callback.onFailed("Google Play Billing is not available on this device.");
            return;
        }
        if (billingClient.isReady()) {
            callback.onReady();
            return;
        }
        billingClient.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(@NonNull BillingResult billingResult) {
                if (billingResult.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                    callback.onReady();
                } else {
                    String msg = billingResult.getDebugMessage();
                    callback.onFailed(
                        msg != null && !msg.isEmpty()
                            ? msg
                            : "Could not connect to Google Play Billing (code " + billingResult.getResponseCode() + ")."
                    );
                }
            }

            @Override
            public void onBillingServiceDisconnected() {
                // enableAutoServiceReconnection handles reconnect on subsequent API calls
            }
        });
    }

    @PluginMethod
    public void querySubscriptionStatus(PluginCall call) {
        String productId = call.getString("productId", DEFAULT_SUBSCRIPTION_ID);
        if (productId == null || productId.trim().isEmpty()) {
            productId = DEFAULT_SUBSCRIPTION_ID;
        }
        final String targetProductId = productId.trim();

        ensureConnected(new ReadyCallback() {
            @Override
            public void onReady() {
                QueryPurchasesParams purchasesParams = QueryPurchasesParams.newBuilder()
                    .setProductType(BillingClient.ProductType.SUBS)
                    .build();

                billingClient.queryPurchasesAsync(purchasesParams, (billingResult, purchasesList) -> {
                    boolean isSubscribed = false;
                    boolean autoRenewing = false;
                    long purchaseTime = 0L;
                    String activeProductId = null;

                    if (
                        billingResult.getResponseCode() == BillingClient.BillingResponseCode.OK &&
                        purchasesList != null
                    ) {
                        for (Purchase purchase : purchasesList) {
                            if (purchase.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                                List<String> products = purchase.getProducts();
                                if (products != null && (products.contains(targetProductId) || !products.isEmpty())) {
                                    isSubscribed = true;
                                    autoRenewing = purchase.isAutoRenewing();
                                    purchaseTime = purchase.getPurchaseTime();
                                    activeProductId = products.contains(targetProductId)
                                        ? targetProductId
                                        : products.get(0);
                                    acknowledgeIfNeeded(purchase);
                                    break;
                                }
                            }
                        }
                    }

                    final boolean finalSubscribed = isSubscribed;
                    final boolean finalAutoRenewing = autoRenewing;
                    final long finalPurchaseTime = purchaseTime;
                    final String finalActiveProductId = activeProductId;

                    // Also fetch localized display price from Google Play (best effort)
                    queryProductDetails(targetProductId, (productDetails, formattedPrice) -> {
                        JSObject ret = new JSObject();
                        ret.put("available", true);
                        ret.put("isSubscribed", finalSubscribed);
                        ret.put("autoRenewing", finalAutoRenewing);
                        ret.put("purchaseTime", finalPurchaseTime);
                        if (finalActiveProductId != null) {
                            ret.put("productId", finalActiveProductId);
                        }
                        if (formattedPrice != null && !formattedPrice.isEmpty()) {
                            ret.put("formattedPrice", formattedPrice);
                        }
                        ret.put("productConfigured", productDetails != null);
                        call.resolve(ret);
                    });
                });
            }

            @Override
            public void onFailed(String reason) {
                JSObject ret = new JSObject();
                ret.put("available", false);
                ret.put("isSubscribed", false);
                ret.put("error", reason);
                call.resolve(ret);
            }
        });
    }

    @PluginMethod
    public void purchaseSubscription(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Android activity is not available.");
            return;
        }

        String productId = call.getString("productId", DEFAULT_SUBSCRIPTION_ID);
        if (productId == null || productId.trim().isEmpty()) {
            productId = DEFAULT_SUBSCRIPTION_ID;
        }
        final String targetProductId = productId.trim();

        ensureConnected(new ReadyCallback() {
            @Override
            public void onReady() {
                queryProductDetails(targetProductId, (productDetails, formattedPrice) -> {
                    if (productDetails == null) {
                        call.reject(
                            "Subscription \"" + targetProductId + "\" is not active in Google Play yet. " +
                            "Create this subscription in Google Play Console and install from a Play test or production track."
                        );
                        return;
                    }

                    List<ProductDetails.SubscriptionOfferDetails> offers =
                        productDetails.getSubscriptionOfferDetails();
                    if (offers == null || offers.isEmpty()) {
                        call.reject("No active base plan or offer was found for this subscription in Google Play.");
                        return;
                    }

                    String offerToken = offers.get(0).getOfferToken();
                    BillingFlowParams.ProductDetailsParams productParams =
                        BillingFlowParams.ProductDetailsParams.newBuilder()
                            .setProductDetails(productDetails)
                            .setOfferToken(offerToken)
                            .build();

                    BillingFlowParams flowParams = BillingFlowParams.newBuilder()
                        .setProductDetailsParamsList(Collections.singletonList(productParams))
                        .build();

                    if (pendingPurchaseCall != null) {
                        pendingPurchaseCall.reject("Superseded by a new subscription request.");
                    }
                    pendingPurchaseCall = call;
                    pendingProductId = targetProductId;

                    activity.runOnUiThread(() -> {
                        BillingResult launchResult = billingClient.launchBillingFlow(activity, flowParams);
                        if (launchResult.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                            PluginCall activeCall = pendingPurchaseCall;
                            pendingPurchaseCall = null;
                            if (activeCall != null) {
                                if (launchResult.getResponseCode() == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) {
                                    JSObject ret = new JSObject();
                                    ret.put("purchased", true);
                                    ret.put("alreadyOwned", true);
                                    ret.put("productId", targetProductId);
                                    activeCall.resolve(ret);
                                } else {
                                    activeCall.reject(
                                        "Could not open Google Play checkout (code " +
                                        launchResult.getResponseCode() + "): " + launchResult.getDebugMessage()
                                    );
                                }
                            }
                        }
                    });
                });
            }

            @Override
            public void onFailed(String reason) {
                call.reject(reason);
            }
        });
    }

    @PluginMethod
    public void openManageSubscriptions(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Android activity is not available.");
            return;
        }
        String productId = call.getString("productId", DEFAULT_SUBSCRIPTION_ID);
        String pkg = activity.getPackageName();
        String url = "https://play.google.com/store/account/subscriptions?sku=" +
            Uri.encode(productId != null ? productId : DEFAULT_SUBSCRIPTION_ID) +
            "&package=" + Uri.encode(pkg);
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            activity.startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("Could not open Google Play subscriptions: " + e.getMessage(), e);
        }
    }

    @Override
    public void onPurchasesUpdated(
        @NonNull BillingResult billingResult,
        @Nullable List<Purchase> purchases
    ) {
        PluginCall call = pendingPurchaseCall;
        pendingPurchaseCall = null;

        int code = billingResult.getResponseCode();
        if (code == BillingClient.BillingResponseCode.OK && purchases != null && !purchases.isEmpty()) {
            Purchase matched = null;
            for (Purchase p : purchases) {
                if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                    matched = p;
                    acknowledgeIfNeeded(p);
                    break;
                }
            }
            if (call != null) {
                if (matched != null) {
                    JSObject ret = new JSObject();
                    ret.put("purchased", true);
                    ret.put("autoRenewing", matched.isAutoRenewing());
                    ret.put("purchaseTime", matched.getPurchaseTime());
                    ret.put("productId", pendingProductId);
                    call.resolve(ret);
                } else {
                    JSObject ret = new JSObject();
                    ret.put("purchased", false);
                    ret.put("pending", true);
                    call.resolve(ret);
                }
            }
            return;
        }

        if (call == null) return;

        if (code == BillingClient.BillingResponseCode.USER_CANCELED) {
            JSObject ret = new JSObject();
            ret.put("purchased", false);
            ret.put("cancelled", true);
            call.resolve(ret);
        } else if (code == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) {
            JSObject ret = new JSObject();
            ret.put("purchased", true);
            ret.put("alreadyOwned", true);
            ret.put("productId", pendingProductId);
            call.resolve(ret);
        } else {
            String msg = billingResult.getDebugMessage();
            call.reject(
                msg != null && !msg.isEmpty()
                    ? msg
                    : "Google Play purchase failed (code " + code + ")."
            );
        }
    }

    private void acknowledgeIfNeeded(Purchase purchase) {
        if (billingClient == null || purchase.isAcknowledged()) return;
        AcknowledgePurchaseParams params = AcknowledgePurchaseParams.newBuilder()
            .setPurchaseToken(purchase.getPurchaseToken())
            .build();
        billingClient.acknowledgePurchase(params, billingResult -> {
            // Acknowledged so Google Play does not auto-refund after 3 days
        });
    }

    private interface ProductDetailsCallback {
        void onResult(@Nullable ProductDetails details, @Nullable String formattedPrice);
    }

    private void queryProductDetails(String productId, ProductDetailsCallback callback) {
        QueryProductDetailsParams.Product product = QueryProductDetailsParams.Product.newBuilder()
            .setProductId(productId)
            .setProductType(BillingClient.ProductType.SUBS)
            .build();

        QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
            .setProductList(Collections.singletonList(product))
            .build();

        billingClient.queryProductDetailsAsync(params, (BillingResult billingResult, QueryProductDetailsResult result) -> {
            if (
                billingResult.getResponseCode() != BillingClient.BillingResponseCode.OK ||
                result == null
            ) {
                callback.onResult(null, null);
                return;
            }
            List<ProductDetails> list = result.getProductDetailsList();
            if (list == null || list.isEmpty()) {
                callback.onResult(null, null);
                return;
            }
            ProductDetails details = list.get(0);
            String price = extractFormattedMonthlyPrice(details);
            callback.onResult(details, price);
        });
    }

    @Nullable
    private String extractFormattedMonthlyPrice(ProductDetails details) {
        List<ProductDetails.SubscriptionOfferDetails> offers = details.getSubscriptionOfferDetails();
        if (offers == null || offers.isEmpty()) return null;
        for (ProductDetails.SubscriptionOfferDetails offer : offers) {
            ProductDetails.PricingPhases phases = offer.getPricingPhases();
            if (phases == null) continue;
            List<ProductDetails.PricingPhase> phaseList = phases.getPricingPhaseList();
            if (phaseList == null || phaseList.isEmpty()) continue;
            // Prefer the last recurring paid phase so intro/free phases don't hide the monthly price
            for (int i = phaseList.size() - 1; i >= 0; i--) {
                ProductDetails.PricingPhase phase = phaseList.get(i);
                if (phase.getPriceAmountMicros() > 0 && phase.getFormattedPrice() != null) {
                    return phase.getFormattedPrice();
                }
            }
            if (phaseList.get(0).getFormattedPrice() != null) {
                return phaseList.get(0).getFormattedPrice();
            }
        }
        return null;
    }
}
