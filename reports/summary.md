# Lemma nets

Coverage counts the language's 10,000 most frequent subtitle words, names left out: by the
words themselves, and by how often they're said (tokens). Sources: w Wiktionary, d the Darija
Open Dataset (MIT version), a AI (checked; see the README).

| Language | Code | Lemmas | Forms | Names | Size (gzip) | Tokens covered | Words covered | Sources | Falls back on |
|---|---|---|---|---|---|---|---|---|---|
| English | `en` | 30,200 | 81,185 | 3308 | 648 KB | 99.9% | 99.3% | aw |  |
| Spanish | `es` | 17,022 | 339,267 | 3173 | 1568 KB | 99.7% | 97.9% | aw |  |
| French | `fr` | 18,309 | 135,817 | 3598 | 747 KB | 99.5% | 96.2% | aw |  |
| Portuguese | `pt` | 18,974 | 176,823 | 3618 | 969 KB | 99.6% | 96.7% | aw |  |
| Italian | `it` | 20,997 | 236,575 | 3341 | 1154 KB | 99% | 95.1% | aw |  |
| German | `de` | 21,633 | 126,182 | 3731 | 937 KB | 99.3% | 95.6% | aw |  |
| Dutch | `nl` | 21,351 | 57,969 | 4286 | 489 KB | 99.2% | 94.4% | aw |  |
| Swedish | `sv` | 17,956 | 109,744 | 3933 | 674 KB | 99.6% | 96.1% | aw |  |
| Danish | `da` | 13,979 | 70,712 | 3891 | 464 KB | 99% | 93% | aw |  |
| Norwegian | `nb` | 13,738 | 44,495 | 3936 | 327 KB | 99% | 93.7% | aw |  |
| Romanian | `ro` | 13,468 | 95,232 | 2914 | 570 KB | 98.4% | 96.8% | aw |  |
| Russian | `ru` | 14,227 | 157,883 | 2445 | 1027 KB | 99.5% | 97.9% | aw |  |
| Ukrainian | `uk` | 8,882 | 104,483 | 1204 | 602 KB | 96.2% | 88.6% | aw |  |
| Polish | `pl` | 13,515 | 222,697 | 1992 | 1153 KB | 97.7% | 97.6% | aw |  |
| Czech | `cs` | 13,267 | 132,015 | 2235 | 757 KB | 99% | 97.1% | aw |  |
| Greek | `el` | 10,594 | 107,132 | 1606 | 696 KB | 98.5% | 94.4% | aw |  |
| Arabic | `ar` | 11,957 | 142,284 | 1410 | 2576 KB | 93.3% | 96.9% | aw |  |
| Arabic (Moroccan) | `ary` | 7,403 | 63,993 | 397 | 413 KB | 98.9% | 98.5% | adw | ar × 0.92 |
| Chinese | `zh` | 26,618 | 15,321 | 0 | 1799 KB | 86.6% | 70.7% | c |  |
| Cantonese | `yue` | 56,068 | 32,759 | 0 | 2446 KB | 92.7% | 91.9% | ku |  |
| Japanese | `ja` | 22,643 | 234,716 | 0 | 4288 KB | 92.3% | 73.5% | ijw |  |
| Hebrew | `he` | 6,655 | 88,591 | 0 | 734 KB | 84.5% | 61.6% | aw |  |
| Persian | `fa` | 7,186 | 19,797 | 0 | 436 KB | 81.6% | 61.1% | aw |  |
| Urdu | `ur` | 5,043 | 12,340 | 0 | 355 KB | 68% | 42.6% | aw |  |
| Thai | `th` | 7,913 | 5,680 | 0 | 386 KB | 89.9% | 59% | aw |  |
