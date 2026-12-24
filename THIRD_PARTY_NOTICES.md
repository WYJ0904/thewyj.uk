# Third-party notices

## qrcode-generator 2.0.4

- Project: https://github.com/kazuhikoarase/qrcode-generator
- File: `vendor/qrcode.js`
- Copyright: Kazuhiko Arase
- License: MIT
- SHA-256: `79EC86F82856005B1C887905CFCCFCFBEC3821CA61C7FD5A952FAA5F778F791C`

The original license notice is preserved at the top of the vendored file.

## OpenCC 1.4.1 character dictionaries

- Project: https://github.com/BYVoid/OpenCC
- Files: `vendor/opencc-st-characters.txt`, `vendor/opencc-ts-characters.txt`
- License: Apache License 2.0
- License copy: `vendor/opencc-LICENSE.txt`
- ST SHA-256: `81C27E6364FD164181276197B9215CF95F7F12A050AA207375248A5BADF8D6FC`
- TS SHA-256: `737C21C66F55A419DD6956CB3089476CDEFC5A36877452631617696DF1E5D925`
- License SHA-256: `FB531487F666909D487239DA6130E2256D8C86F26EC2674CE6AA5763BC7F8C56`

The dictionaries are loaded as local static assets. User text is converted in the browser and is not sent to OpenCC or another service.

## OpenPGP.js 6.3.3

The browser module `js/tools/openpgp-6.3.3.js` retains LGPL-3.0-or-later.
See [the upstream revision, build and replacement information](vendor/openpgp-NOTICE.txt),
[LGPL](vendor/openpgp-LICENSE.txt) and [GPL](vendor/openpgp-GPL.txt).
Keep these files and the original copyright notices with the module.

## Other components

- [package-lock.json](package-lock.json) records npm dependencies, including eckey-utils (ISC). Preserve the licenses of the components actually shipped.
- The Android Gradle wrapper and launchers retain their upstream terms (Apache-2.0, copyright the original authors). See [Gradle](https://github.com/gradle/gradle) and the headers in `android/gradlew` and `android/gradlew.bat`. Android libraries are independently licensed. See [the version catalog](android/gradle/libs.versions.toml) and the notices in each distributed artifact.
- The accessibility test fixture `qa/p07-f/vendor/axe.min.js` is axe 4.9.1, Copyright (c) 2015–2024 Deque Systems, Inc., [MPL-2.0](https://www.mozilla.org/MPL/2.0/). Its notice remains in the file.

The [Aeris code grant](https://github.com/WYJ0904/thewyj.uk/blob/main/NOTICE) does not replace these licenses or extend to separately licensed content.
