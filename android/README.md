# FSG TechBazaar Android app

A Trusted Web Activity (TWA): a small Android app that opens the live store full-screen in Chrome,
with no browser bar. Product, order and payment changes on the website show up in the app instantly,
so the APK only needs rebuilding when the app's name, icon or website address changes.

- Website address: `twaHost` in `gradle.properties`
- Package name: `com.fsgtechbazaar.app`
- The site proves it owns the app through `public/.well-known/assetlinks.json`, which lists the
  SHA-256 fingerprint of the release signing key. If the key or package changes, update that file.
- The **Android APK** GitHub Action builds an unsigned APK on every change in this folder.
  Sign it with the release keystore (kept outside the repo):

```
zipalign -p 4 app-release-unsigned.apk aligned.apk
apksigner sign --ks fsg-techbazaar-release.keystore --ks-key-alias fsgtechbazaar --out fsg-techbazaar.apk aligned.apk
```
