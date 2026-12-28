# Lighthouse lab measurements • December 23, 2026

One Chromium navigation per configuration. Live baseline used the public domain. The candidate ran locally with a read-only directory snapshot, public test mode and no external auth or analytics. Device simulation, server load, compression and CDN differ. Do not attribute differences to this change. These are diagnostic samples. Field p75, INP, retention and conversions are unknown.

| Build | Page  | Preset        | Performance | Accessibility | SEO | LCP ms |    CLS | Blocking ms | Transfer KiB |
| ----- | ----- | ------------- | ----------: | ------------: | --: | -----: | -----: | ----------: | -----------: |
|       | live  | chapters      |     desktop |            95 | 100 |    100 |  497.0 |       0.134 |            0 | 728  |
|       | local | chapters      |     desktop |           100 | 100 |    100 |  687.0 |           0 |            0 | 725  |
|       | live  | chapters      |      mobile |           100 | 100 |    100 | 1553.0 |           0 |            6 | 481  |
|       | local | chapters      |      mobile |            99 | 100 |    100 | 2181.0 |           0 |         11.0 | 478  |
|       | live  | events        |     desktop |           100 | 100 |    100 |  451.0 |           0 |            0 | 499  |
|       | local | events        |     desktop |           100 | 100 |    100 |  651.0 |           0 |            0 | 498  |
|       | live  | events        |      mobile |           100 | 100 |    100 | 1747.0 |           0 |          0.0 | 496  |
|       | local | events        |      mobile |            94 | 100 |    100 | 3015.0 |           0 |          2.0 | 493  |
|       | local | explore       |     desktop |           100 | 100 |    100 |  485.0 |           0 |            0 | 405  |
|       | local | explore       |      mobile |            98 | 100 |    100 | 2406.0 |           0 |          6.0 | 405  |
|       | live  | home          |     desktop |            98 | 100 |    100 | 1087.0 |       0.001 |            0 | 1668 |
|       | local | home          |     desktop |            99 | 100 |    100 | 1005.0 |           0 |            0 | 1665 |
|       | live  | home          |      mobile |           100 | 100 |    100 | 1563.0 |           0 |            1 | 507  |
|       | local | home          |      mobile |            99 | 100 |    100 | 2031.0 |           0 |            4 | 503  |
|       | live  | opportunities |     desktop |           100 | 100 |    100 |  410.0 |           0 |            0 | 467  |
|       | local | opportunities |     desktop |           100 | 100 |    100 |  465.0 |           0 |            0 | 485  |
|       | live  | opportunities |      mobile |           100 | 100 |    100 | 1264.0 |           0 |          4.0 | 419  |
|       | local | opportunities |      mobile |            88 | 100 |    100 | 3830.0 |           0 |            0 | 432  |
|       | local | resources     |     desktop |           100 | 100 |    100 |  384.0 |           0 |            0 | 366  |
|       | local | resources     |      mobile |           100 | 100 |    100 | 1730.0 |           0 |          4.0 | 356  |
|       | live  | support       |     desktop |           100 | 100 |    100 |  512.0 |           0 |            0 | 774  |
|       | local | support       |     desktop |           100 | 100 |    100 |  625.0 |         0.0 |            0 | 773  |
|       | live  | support       |      mobile |            96 | 100 |    100 | 2736.0 |           0 |            5 | 702  |
|       | local | support       |      mobile |            94 | 100 |    100 | 3005.0 |         0.0 |          4.0 | 532  |

The live chapters desktop shift warranted earlier loading of the existing italic font. Phones up to 430px can use the smaller greenhouse asset. Recheck the directory, events and support mobile LCP on a comparable CDN. Inspect document TTFB, image priorities and font contention before expanding preloads. Use three or more alternating same-host runs per preset for a release decision. Monitor field [Web Vitals](https://web.dev/articles/vitals) by device over 28 days, aiming for LCP ≤2.5s, CLS ≤0.1 and INP ≤200ms at p75. Blocking time is a lab diagnostic only.
