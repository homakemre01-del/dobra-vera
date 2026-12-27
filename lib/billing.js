import { Capacitor } from '@capacitor/core';
import { Purchases, LOG_LEVEL } from '@revenuecat/purchases-capacitor';

const REVENUECAT_GOOGLE_KEY = 'goog_HPqMfoqSKYzCJQHwOBDRfoxbOuh';
export const ENTITLEMENT_PRO = 'dobra_pro';
export const ENTITLEMENT_PLUS = 'dobra_plus';

export async function initBilling() {
  if (!Capacitor.isNativePlatform()) return;

  try {
    await Purchases.setLogLevel({ level: LOG_LEVEL.DEBUG });
    await Purchases.configure({
      apiKey: REVENUECAT_GOOGLE_KEY,
    });
  } catch (error) {
    console.error('Billing başlatma hatası:', error);
  }
}

export async function checkSubscriptionStatus() {
  if (!Capacitor.isNativePlatform()) return 'free';

  try {
    const { customerInfo } = await Purchases.getCustomerInfo();
    if (typeof customerInfo.entitlements.active[ENTITLEMENT_PRO] !== 'undefined') {
      localStorage.setItem('dobra_tier', 'pro');
      return 'pro';
    }
    if (typeof customerInfo.entitlements.active[ENTITLEMENT_PLUS] !== 'undefined') {
      localStorage.setItem('dobra_tier', 'plus');
      return 'plus';
    }
    localStorage.setItem('dobra_tier', 'free');
    return 'free';
  } catch (error) {
    console.error('Abonelik kontrol hatası:', error);
    const cached = localStorage.getItem('dobra_tier');
    if (cached === 'pro' || cached === 'plus') return cached;
    return 'free';
  }
}

export async function purchaseDobraPlan(packageIdentifier) {
  if (!Capacitor.isNativePlatform()) {
    return 'web';
  }

  try {
    const offerings = await Purchases.getOfferings();
    const currentOffering = offerings.current;

    if (!currentOffering || currentOffering.availablePackages.length === 0) {
      throw new Error('Aktif abonelik paketi bulunamadı.');
    }

    const packageToBuy =
      (packageIdentifier &&
        currentOffering.availablePackages.find(
          (p) => p.identifier === packageIdentifier || p.product.identifier === packageIdentifier
        )) ||
      currentOffering.availablePackages[0];

    const { customerInfo } = await Purchases.purchasePackage({
      aPackage: packageToBuy,
    });

    if (typeof customerInfo.entitlements.active[ENTITLEMENT_PRO] !== 'undefined') {
      localStorage.setItem('dobra_tier', 'pro');
      return 'pro';
    }
    if (typeof customerInfo.entitlements.active[ENTITLEMENT_PLUS] !== 'undefined') {
      localStorage.setItem('dobra_tier', 'plus');
      return 'plus';
    }
    return 'free';
  } catch (error) {
    if (!error?.userCancelled) {
      console.error('Satın alma hatası:', error);
    }
    return 'free';
  }
}

export async function restoreDobraPurchases() {
  if (!Capacitor.isNativePlatform()) return 'free';

  try {
    const { customerInfo } = await Purchases.restorePurchases();
    if (typeof customerInfo.entitlements.active[ENTITLEMENT_PRO] !== 'undefined') {
      localStorage.setItem('dobra_tier', 'pro');
      return 'pro';
    }
    if (typeof customerInfo.entitlements.active[ENTITLEMENT_PLUS] !== 'undefined') {
      localStorage.setItem('dobra_tier', 'plus');
      return 'plus';
    }
    localStorage.setItem('dobra_tier', 'free');
    return 'free';
  } catch (error) {
    console.error('Geri yükleme hatası:', error);
    return 'free';
  }
}